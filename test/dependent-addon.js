const test = require('brittle')
const path = require('path')
const tmp = require('test-tmp')
const { spawnSync } = require('child_process')
const link = require('..')
const { paths, tryLoadAddon } = require('./helpers')

const fixtures = path.resolve(__dirname, 'fixtures')

test.hook('dependent addon, setup', () => {
  spawnSync('npm', ['install'], { cwd: path.join(fixtures, 'dependent-addon/b'), shell: true })
})

test('dependent addon, darwin-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'a.1.2.3.framework/Versions/A/a.1.2.3',
      'a.1.2.3.framework/Versions/A/Resources/Info.plist',
      'a.1.2.3.framework',
      'b.1.2.3.framework/Versions/A/b.1.2.3',
      'b.1.2.3.framework/Versions/A/Resources/Info.plist',
      'b.1.2.3.framework'
    ])
  )

  const a = tryLoadAddon(path.join(out, 'a.1.2.3.framework/Versions/A/a.1.2.3'), ['darwin-arm64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'b.1.2.3.framework/Versions/A/b.1.2.3'), ['darwin-arm64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})

test('dependent addon, darwin-x64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['darwin-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'a.1.2.3.framework/Versions/A/a.1.2.3',
      'a.1.2.3.framework/Versions/A/Resources/Info.plist',
      'a.1.2.3.framework',
      'b.1.2.3.framework/Versions/A/b.1.2.3',
      'b.1.2.3.framework/Versions/A/Resources/Info.plist',
      'b.1.2.3.framework'
    ])
  )

  const a = tryLoadAddon(path.join(out, 'a.1.2.3.framework/Versions/A/a.1.2.3'), ['darwin-x64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'b.1.2.3.framework/Versions/A/b.1.2.3'), ['darwin-x64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})

test('dependent addon, ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'a.1.2.3.framework/a.1.2.3',
      'a.1.2.3.framework/Info.plist',
      'a.1.2.3.framework',
      'b.1.2.3.framework/b.1.2.3',
      'b.1.2.3.framework/Info.plist',
      'b.1.2.3.framework'
    ])
  )
})

test('dependent addon, darwin-arm64 + ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['darwin-arm64', 'ios-arm64'],
    xcframework: true
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(
    result,
    paths([
      'a.1.2.3.xcframework/Info.plist',
      'a.1.2.3.xcframework',
      'b.1.2.3.xcframework/Info.plist',
      'b.1.2.3.xcframework'
    ])
  )
})

test('dependent addon, android-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['android-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['arm64-v8a/liba.1.2.3.so', 'arm64-v8a/libb.1.2.3.so']))
})

test('dependent addon, linux-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['lib/liba.1.2.3.so', 'lib/libb.1.2.3.so']))

  const a = tryLoadAddon(path.join(out, 'lib/liba.1.2.3.so'), ['linux-arm64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'lib/libb.1.2.3.so'), ['linux-arm64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})

test('dependent addon, linux-x64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['linux-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['lib/liba.1.2.3.so', 'lib/libb.1.2.3.so']))

  const a = tryLoadAddon(path.join(out, 'lib/liba.1.2.3.so'), ['linux-x64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'lib/libb.1.2.3.so'), ['linux-x64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})

test('dependent addon, win32-arm64', async (t) => {
  const out = await tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['a-1.2.3.dll', 'b-1.2.3.dll']))

  const a = tryLoadAddon(path.join(out, 'a-1.2.3.dll'), ['win32-arm64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'b-1.2.3.dll'), ['win32-arm64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})

test('dependent addon, win32-x64', async (t) => {
  const out = await tmp()
  const result = []

  for await (const resource of await link(path.join(fixtures, 'dependent-addon/b', 'index.js'), {
    out,
    hosts: ['win32-x64']
  })) {
    result.push(path.relative(out, resource.path))
  }

  t.alike(result, paths(['a-1.2.3.dll', 'b-1.2.3.dll']))

  const a = tryLoadAddon(path.join(out, 'a-1.2.3.dll'), ['win32-x64'])

  if (a) {
    const b = tryLoadAddon(path.join(out, 'b-1.2.3.dll'), ['win32-x64'])

    t.is(a.exports, 42)
    t.is(b.exports, a.exports)
  }
})
