const fs = require('../fs')
const platformOptions = require('../platform-options')
const createFramework = require('./apple/create-framework')
const createXCFramework = require('./apple/create-xcframework')
const sign = require('./apple/sign')
const toOS = require('./apple/to-os')

module.exports = exports = async function* apple(base, pkg, name, version, opts = {}) {
  const { hosts = [], out = '.', xcframework = false } = opts

  const groups = new Map()

  for (const host of hosts) {
    const os = toOS(host)

    let group = groups.get(os)

    if (group === undefined) {
      group = []
      groups.set(os, group)
    }

    group.push(host)
  }

  if (!xcframework) {
    for (const [os, hosts] of groups) {
      const framework = yield* createFramework(
        base,
        pkg,
        name,
        version,
        hosts,
        out,
        resolveOptions(opts, os)
      )

      if (framework) yield { type: 'framework', path: framework }
    }

    return
  }

  const temp = []
  const frameworks = []

  try {
    for (const [os, hosts] of groups) {
      const out = await fs.tempDir()

      temp.push(out)

      // The framework is copied into the XCFramework, so what is written for
      // it along the way is not where it ends up.
      const framework = await drain(
        createFramework(base, pkg, name, version, hosts, out, resolveOptions(opts, os))
      )

      if (framework) frameworks.push({ hosts, framework })
    }

    if (frameworks.length === 0) return

    // The platforms agree on how to sign, so the options of any of them do.
    const [os] = groups.keys()

    const xcframework = yield* createXCFramework(
      name,
      version,
      frameworks,
      out,
      resolveOptions(opts, os)
    )

    yield { type: 'xcframework', path: xcframework }
  } finally {
    for (const dir of temp) await fs.rm(dir)
  }
}

function toPlatform(os) {
  return os === 'macos' ? 'darwin' : os.replace('-simulator', '')
}

function resolveOptions(opts, os) {
  return platformOptions.resolve(opts, toPlatform(os))
}

exports.validate = function validate(opts) {
  const { hosts, xcframework = false } = opts

  if (!xcframework) {
    if (new Set(hosts.map(toOS)).size > 1) {
      throw new Error(
        `Hosts ${hosts.join(', ')} span more than one operating system; pass \`xcframework: true\``
      )
    }

    return
  }

  const platforms = [...new Set(hosts.map((host) => toPlatform(toOS(host))))]

  const resolved = platforms.map((platform) => {
    const {
      sign: signed = false,
      identity = sign.defaultIdentity,
      keychain
    } = platformOptions.resolve(opts, platform)

    return { sign: signed, identity, keychain }
  })

  // An XCFramework has one signature, so its platforms must agree on how to sign.
  if (!resolved.some((opts) => opts.sign)) return

  for (const option of ['sign', 'identity', 'keychain']) {
    const values = new Set(resolved.map((opts) => opts[option]))

    if (values.size > 1) {
      throw new Error(
        `Option \`${option}\` must be the same for ${platforms.join(', ')} to sign an XCFramework`
      )
    }
  }
}

async function drain(generator) {
  let next = await generator.next()

  while (next.done !== true) next = await generator.next()

  return next.value
}
