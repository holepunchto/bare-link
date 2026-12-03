const path = require('path')
const { ELF } = require('bare-lief')
const fs = require('../fs')
const dependencies = require('../dependencies')

module.exports = exports = async function* linux(base, pkg, name, version, opts = {}) {
  const {
    hosts: [host],
    out = '.'
  } = opts

  const prebuild = path.resolve(base, 'prebuilds', host, `${name}.bare`)

  if (!(await fs.exists(prebuild))) return

  const replacements = new Map()

  for await (const { addon, name, version, library } of dependencies(base, pkg)) {
    if (addon) replacements.set(library, `lib${name}.${version}.so`)
  }

  const dir = path.resolve(out, 'lib')
  await fs.makeDir(dir)

  try {
    for await (const file of await fs.openDir(path.resolve(prebuild, '..', name))) {
      if (/\.so(\.([0-9]+(\.[0-9]+)*))?$/.test(file.name)) {
        const so = path.join(dir, file.name)
        await fs.copyFile(path.join(file.parentPath, file.name), so)
        yield so
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }

  const binary = ELF.Binary.parse(await fs.readFile(prebuild))

  const soname = binary.getDynamicEntry(ELF.DynamicEntry.TAG.SONAME)

  if (soname) {
    soname.name = `lib${name}.${version}.so`
  } else {
    binary.addDynamicEntry(new ELF.DynamicEntry.SharedObject(`lib${name}.${version}.so`))
  }

  const runpath = binary.getDynamicEntry(ELF.DynamicEntry.TAG.RUNPATH)

  if (runpath) runpath.runpath = '$ORIGIN'

  const rpath = binary.getDynamicEntry(ELF.DynamicEntry.TAG.RPATH)

  if (rpath) rpath.rpath = '$ORIGIN'

  for (const [from, to] of replacements) {
    const library = binary.getLibrary(from)

    if (library) library.name = to
  }

  const so = path.join(dir, `lib${name}.${version}.so`)
  binary.toDisk(so)
  yield { type: 'library', path: so }
}

exports.validate = function validate(opts) {
  if (opts.hosts.length > 1) {
    throw new Error(`Only one Linux host can be linked at a time, got ${opts.hosts.join(', ')}`)
  }
}
