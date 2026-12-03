const test = require('brittle')
const fs = require('fs')
const path = require('path')
const { fileURLToPath, pathToFileURL } = require('url')
const tmp = require('test-tmp')
const { MachO, ELF } = require('bare-lief')
const link = require('..')
const { paths, tryLoadAddon } = require('./helpers')
const { listPrefix: fsListPrefix } = require('../lib/fs')

const fixtures = path.resolve(__dirname, 'fixtures')

test('addon, darwin-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/Versions/A/addon.1.2.3',
      'addon.1.2.3.framework/Versions/A/Resources/Info.plist',
      'addon.1.2.3.framework'
    ])
  )

  const addon = tryLoadAddon(path.join(out, 'addon.1.2.3.framework/Versions/A/addon.1.2.3'), [
    'darwin-arm64'
  ])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, darwin-arm64 + darwin-x64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64', 'darwin-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/Versions/A/addon.1.2.3',
      'addon.1.2.3.framework/Versions/A/Resources/Info.plist',
      'addon.1.2.3.framework'
    ])
  )

  const addon = tryLoadAddon(path.join(out, 'addon.1.2.3.framework/Versions/A/addon.1.2.3'), [
    'darwin-arm64',
    'darwin-x64'
  ])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/addon.1.2.3',
      'addon.1.2.3.framework/Info.plist',
      'addon.1.2.3.framework'
    ])
  )
})

test('addon, ios-arm64-simulator', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['ios-arm64-simulator']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/addon.1.2.3',
      'addon.1.2.3.framework/Info.plist',
      'addon.1.2.3.framework'
    ])
  )
})

test('addon, ios-arm64-simulator + ios-x64-simulator', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['ios-arm64-simulator', 'ios-x64-simulator']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/addon.1.2.3',
      'addon.1.2.3.framework/Info.plist',
      'addon.1.2.3.framework'
    ])
  )
})

test('addon, ios-arm64, xcframework', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['ios-arm64'],
    xcframework: true
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result.slice(-2),
    paths(['addon.1.2.3.xcframework/Info.plist', 'addon.1.2.3.xcframework'])
  )
})

test('addon, darwin-arm64, entry read through readModule', async (t) => {
  const out = await t.tmp()
  const result = []

  const entry = path.join(fixtures, 'virtual', 'index.js')
  const imported = path.join(fixtures, 'virtual', 'imported.js')

  const sources = new Map([
    [entry, "require('./imported.js')"],
    [imported, "require('../addon')"]
  ])

  for await (const resource of await link(entry, {
    out,
    hosts: ['darwin-arm64'],
    async readModule(url) {
      const source = sources.get(fileURLToPath(url))

      if (source !== undefined) return source

      try {
        return await fs.promises.readFile(fileURLToPath(url))
      } catch {
        return null
      }
    }
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.is(result[result.length - 1], 'addon.1.2.3.framework')
})

test('addon, darwin-arm64, resolved through resolveModule and listPrefix', async (t) => {
  const out = await t.tmp()
  const resolved = []
  const listed = []

  for await (const _ of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64'],
    async resolveModule(url) {
      resolved.push(url.href)

      return url
    },
    async *listPrefix(url) {
      listed.push(url.href)

      yield* fsListPrefix(url)
    }
  })) {
    //
  }

  t.ok(resolved.length > 0, 'resolutions go through resolveModule')
  t.ok(listed.length > 0, 'prefixes are listed through listPrefix')
})

test('addon, darwin-arm64, imported through the imports option', async (t) => {
  const out = await t.tmp()
  const result = []

  const entry = path.join(fixtures, 'virtual', 'index.js')

  for await (const resource of await link(entry, {
    out,
    hosts: ['darwin-arm64'],
    imports: { 'the-addon': pathToFileURL(path.join(fixtures, 'addon', 'index.js')).href },
    async readModule(url) {
      if (fileURLToPath(url) === entry) return "require('the-addon')"

      try {
        return await fs.promises.readFile(fileURLToPath(url))
      } catch {
        return null
      }
    }
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.is(result[result.length - 1], 'addon.1.2.3.framework')
})

test('addon, darwin-arm64, reached through a symbolic link', async (t) => {
  const dir = await t.tmp()
  const out = await t.tmp()
  const result = []

  await fs.promises.mkdir(path.join(dir, 'node_modules'))
  await fs.promises.symlink(path.join(fixtures, 'addon'), path.join(dir, 'node_modules', 'addon'))
  await fs.promises.writeFile(path.join(dir, 'index.js'), "require('addon')")

  for await (const resource of await link(path.join(dir, 'index.js'), {
    out,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.is(result[result.length - 1], 'addon.1.2.3.framework')
})

test('addon, ios-arm64 + ios-arm64-simulator + ios-x64-simulator', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['ios-arm64', 'ios-arm64-simulator', 'ios-x64-simulator'],
    xcframework: true
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result.slice(-2),
    paths(['addon.1.2.3.xcframework/Info.plist', 'addon.1.2.3.xcframework'])
  )
})

test('addon, android-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['android-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['arm64-v8a/libaddon.1.2.3.so']))
})

test('addon, android-arm64 + android-x64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['android-arm64', 'android-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['arm64-v8a/libaddon.1.2.3.so', 'x86_64/libaddon.1.2.3.so']))
})

test('addon, linux-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['lib/libaddon.1.2.3.so']))

  const addon = tryLoadAddon(path.join(out, 'lib/libaddon.1.2.3.so'), ['linux-arm64'])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, linux-x64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['linux-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['lib/libaddon.1.2.3.so']))

  const addon = tryLoadAddon(path.join(out, 'lib/libaddon.1.2.3.so'), ['linux-x64'])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, linux-x64, search paths', async (t) => {
  const dir = await t.tmp()

  await fs.promises.cp(path.join(fixtures, 'addon'), dir, { recursive: true })

  const prebuild = path.join(dir, 'prebuilds/linux-x64/addon.bare')

  const binary = ELF.Binary.parse(await fs.promises.readFile(prebuild))
  binary.addDynamicEntry(new ELF.DynamicEntry.RunPath('/usr/local/lib'))
  binary.addDynamicEntry(new ELF.DynamicEntry.RPath('/usr/local/lib'))
  binary.toDisk(prebuild)

  const out = await t.tmp()

  for await (const _ of link.packages(dir, { out, hosts: ['linux-x64'] })) {
    //
  }

  const linked = ELF.Binary.parse(
    await fs.promises.readFile(path.join(out, 'lib/libaddon.1.2.3.so'))
  )

  t.is(linked.getDynamicEntry(ELF.DynamicEntry.TAG.RUNPATH).runpath, '$ORIGIN')
  t.is(linked.getDynamicEntry(ELF.DynamicEntry.TAG.RPATH).rpath, '$ORIGIN')
})

test('addon, linux-arm64 + linux-x64', async (t) => {
  const resources = link(path.join(fixtures, 'addon', 'index.js'), {
    out: await t.tmp(),
    hosts: ['linux-arm64', 'linux-x64']
  })

  await t.exception(resources.next(), /Only one Linux host can be linked at a time/)
})

test('addon, win32-arm64', async (t) => {
  const out = await tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['addon-1.2.3.dll']))

  const addon = tryLoadAddon(path.join(out, 'addon-1.2.3.dll'), ['win32-arm64'])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, win32-x64', async (t) => {
  const out = await tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['win32-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['addon-1.2.3.dll']))

  const addon = tryLoadAddon(path.join(out, 'addon-1.2.3.dll'), ['win32-x64'])

  if (addon) t.is(addon.exports, 'Hello from addon')
})

test('addon, win32-arm64 + win32-x64', async (t) => {
  const resources = link(path.join(fixtures, 'addon', 'index.js'), {
    out: await t.tmp(),
    hosts: ['win32-arm64', 'win32-x64']
  })

  await t.exception(resources.next(), /Only one Windows host can be linked at a time/)
})

test('addon, darwin-arm64 + ios-arm64, without xcframework', async (t) => {
  const resources = link(path.join(fixtures, 'addon', 'index.js'), {
    out: await t.tmp(),
    hosts: ['darwin-arm64', 'ios-arm64']
  })

  await t.exception(
    resources.next(),
    /span more than one operating system; pass `xcframework: true`/
  )
})

test('addon, darwin-arm64 + ios-arm64, xcframework signed with different identities', async (t) => {
  const out = await t.tmp()

  const resources = link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64', 'ios-arm64'],
    xcframework: true,
    sign: true,
    ios: { identity: 'Apple Distribution' }
  })

  await t.exception(
    resources.next(),
    /Option `identity` must be the same for darwin, ios to sign an XCFramework/
  )

  t.alike(fs.readdirSync(out), [])
})

test('addon, darwin-arm64 + ios-arm64, xcframework signed for only one platform', async (t) => {
  const out = await t.tmp()

  const resources = link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64', 'ios-arm64'],
    xcframework: true,
    darwin: { sign: true }
  })

  await t.exception(
    resources.next(),
    /Option `sign` must be the same for darwin, ios to sign an XCFramework/
  )

  t.alike(fs.readdirSync(out), [])
})

test('addon, darwin-arm64, options a platform cannot override', async (t) => {
  const out = await t.tmp()
  const elsewhere = await t.tmp()

  for await (const _ of link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64'],
    darwin: { out: elsewhere }
  })) {
    //
  }

  t.alike(fs.readdirSync(out), ['addon.1.2.3.framework'])
  t.alike(fs.readdirSync(elsewhere), [])
})

test('addon, darwin-arm64, minimum version', async (t) => {
  const out = await t.tmp()

  for await (const _ of link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['darwin-arm64', 'ios-arm64'],
    xcframework: true,
    darwin: { minimumVersion: '14.0' }
  })) {
    //
  }

  const read = (identifier, plist) =>
    fs.readFileSync(path.join(out, 'addon.1.2.3.xcframework', identifier, plist), 'utf8')

  t.ok(
    read('macos-arm64', 'addon.1.2.3.framework/Versions/A/Resources/Info.plist').includes(
      '<key>LSMinimumSystemVersion</key>\n  <string>14.0</string>'
    )
  )
  t.ok(
    read('ios-arm64', 'addon.1.2.3.framework/Info.plist').includes(
      '<key>MinimumOSVersion</key>\n  <string>15.0</string>'
    )
  )
})

test('addon, what it is linked into', async (t) => {
  const types = async (hosts, xcframework) => {
    const result = []

    for await (const resource of link(path.join(fixtures, 'addon', 'index.js'), {
      out: await t.tmp(),
      hosts,
      xcframework
    })) {
      if (resource.type !== 'file') result.push(resource.type)
    }

    return result
  }

  t.alike(await types(['darwin-arm64', 'ios-arm64'], true), ['xcframework'])
  t.alike(await types(['darwin-arm64']), ['framework'])
  t.alike(await types(['android-arm64', 'android-x64']), ['library', 'library'])
  t.alike(await types(['linux-x64']), ['library'])
})

test('unknown host, without addons', async (t) => {
  const dir = await t.tmp()

  const entry = path.join(dir, 'entry.js')

  fs.writeFileSync(entry, '')

  await t.exception(link(entry, { hosts: ['darwin-foo'] }).next(), /Unknown host 'darwin-foo'/)
})

test('addon, watchos-arm64 + watchos-arm64-32 + watchos-arm64-simulator + watchos-x64-simulator', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: [
      'watchos-arm64',
      'watchos-arm64-32',
      'watchos-arm64-simulator',
      'watchos-x64-simulator'
    ],
    xcframework: true
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result.slice(-2),
    paths(['addon.1.2.3.xcframework/Info.plist', 'addon.1.2.3.xcframework'])
  )

  const xcframework = path.join(out, 'addon.1.2.3.xcframework')

  const info = await fs.promises.readFile(path.join(xcframework, 'Info.plist'), 'utf8')

  t.ok(info.includes('<string>watchos-arm64_arm64_32</string>'))
  t.ok(info.includes('<string>watchos-arm64_x86_64-simulator</string>'))

  const framework = path.join(xcframework, 'watchos-arm64_arm64_32', 'addon.1.2.3.framework')

  const fat = MachO.FatBinary.parse(await fs.promises.readFile(path.join(framework, 'addon.1.2.3')))

  t.is(fat.size, 2)

  const frameworkInfo = await fs.promises.readFile(path.join(framework, 'Info.plist'), 'utf8')

  t.ok(frameworkInfo.includes('<key>MinimumOSVersion</key>\n  <string>10.0</string>'))
})

test('addon, watchos-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'addon', 'index.js'), {
    out,
    hosts: ['watchos-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'addon.1.2.3.framework/addon.1.2.3',
      'addon.1.2.3.framework/Info.plist',
      'addon.1.2.3.framework'
    ])
  )

  const info = await fs.promises.readFile(
    path.join(out, 'addon.1.2.3.framework', 'Info.plist'),
    'utf8'
  )

  t.ok(info.includes('<key>MinimumOSVersion</key>\n  <string>26.0</string>'))
})
