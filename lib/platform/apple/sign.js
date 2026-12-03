const os = require('os')
const run = require('../../run')

module.exports = exports = async function sign(resource, opts = {}) {
  const { sign = false, identity = exports.defaultIdentity, keychain } = opts

  if (sign) {
    const args = ['--timestamp', '--force', '--sign', identity]

    if (keychain) args.push('--keychain', keychain)

    args.push(resource)

    await run('codesign', args)
  } else if (os.platform() === 'darwin') {
    await run('codesign', ['--timestamp=none', '--force', '--sign', '-', resource])
  }
}

exports.defaultIdentity = 'Apple Development'
