// The options that the dictionary of each platform takes, along with their
// flags. The overridable ones also exist at the top level, as their values can
// genuinely differ between platforms.
const overridable = [['sign', '--sign', 'Sign the libraries']]

const apple = [
  ...overridable,
  ['minimumVersion', '--minimum-version <version>', 'The minimum supported OS version'],
  ['identity', '--identity <id>', 'The signing identity'],
  ['keychain', '--keychain <name>', 'The signing keychain']
]

const platforms = {
  darwin: apple,
  ios: apple,
  watchos: apple,
  win32: [
    ...overridable,
    ['subjectName', '--subject-name <name>', 'The signing subject friendly name'],
    ['thumbprint', '--thumbprint <sha1>', 'The signing subject thumbprint']
  ]
}

exports.overridable = overridable
exports.platforms = platforms

// The options that apply to `platform`: the top-level ones, with those that
// the platform takes applied over them.
exports.resolve = function resolve(opts, platform) {
  const result = { ...opts }
  const overrides = opts[platform] || {}

  for (const [option] of platforms[platform]) {
    if (overrides[option] !== undefined) result[option] = overrides[option]
  }

  return result
}
