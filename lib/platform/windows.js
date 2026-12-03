const path = require('path')
const fs = require('../fs')
const platformOptions = require('../platform-options')
const sign = require('./windows/sign')

module.exports = exports = async function* windows(base, pkg, name, version, opts = {}) {
  const {
    hosts: [host],
    out = '.'
  } = opts

  opts = platformOptions.resolve(opts, 'win32')

  const prebuild = path.resolve(base, 'prebuilds', host, `${name}.bare`)

  if (!(await fs.exists(prebuild))) return

  const dir = path.resolve(out)
  await fs.makeDir(dir)

  try {
    for await (const file of await fs.openDir(path.resolve(prebuild, '..', name))) {
      if (/\.dll$/.test(file.name)) {
        const dll = path.join(dir, file.name)
        await fs.copyFile(path.join(file.parentPath, file.name), dll)
        await sign(dll, opts)
        yield dll
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }

  const dll = path.join(dir, `${name}-${version}.dll`)
  await fs.copyFile(prebuild, dll)
  await sign(dll, opts)
  yield { type: 'library', path: dll }
}

exports.validate = function validate(opts) {
  if (opts.hosts.length > 1) {
    throw new Error(`Only one Windows host can be linked at a time, got ${opts.hosts.join(', ')}`)
  }
}
