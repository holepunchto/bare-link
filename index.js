const path = require('path')
const addonName = require('./lib/addon-name')
const addons = require('./lib/addons')
const ordered = require('./lib/ordered')
const resolveOptions = require('./lib/options')

module.exports = exports = async function* link(entry, opts = {}) {
  opts = resolveOptions(opts)

  const entries = Array.isArray(entry) ? entry : [entry]

  yield* linkAll(
    addons(
      entries.map((entry) => path.resolve(entry)),
      opts.hosts,
      opts
    ),
    opts
  )
}

exports.packages = async function* packages(dir, opts = {}) {
  opts = resolveOptions(opts)

  const dirs = Array.isArray(dir) ? dir : [dir]

  yield* linkAll(addons.packages(dirs, opts.hosts, opts), opts)
}

async function* linkAll(bases, opts) {
  const linking = []

  for await (const base of bases) {
    linking.push(typed(linkAddon(base, require(path.join(base, 'package.json')), opts)))
  }

  yield* ordered(linking)
}

async function* linkAddon(base, pkg, opts) {
  if (pkg.addon !== true) return

  const name = addonName(pkg.name)

  for (const [platform, hosts] of opts.groups) {
    yield* platform(base, pkg, name, pkg.version, { ...opts, hosts })
  }
}

// What the platforms write along the way is yielded as plain paths, and what
// they link as typed resources.
async function* typed(resources) {
  for await (const resource of resources) {
    yield typeof resource === 'string' ? { type: 'file', path: resource } : resource
  }
}
