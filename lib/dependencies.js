const { fileURLToPath, pathToFileURL } = require('url')
const { lookupPackageRoot } = require('bare-module-resolve')
const addonName = require('./addon-name')
const fs = require('./fs')

module.exports = async function* dependencies(base, pkg) {
  const dependencies = {
    ...pkg.dependencies,
    ...pkg.optionalDependencies,
    ...pkg.peerDependencies,
    ...pkg.bundleDependencies
  }

  for (const dependency in dependencies) {
    for (const packageURL of lookupPackageRoot(dependency, pathToFileURL(base + '/'))) {
      const pkg = await readPackage(packageURL)

      if (typeof pkg !== 'object' || pkg === null) continue

      if (typeof pkg.name !== 'string' || pkg.name === '') break

      const version = pkg.version
      if (typeof version !== 'string' || version === '') break

      const name = addonName(pkg.name)
      const major = version.substring(0, version.indexOf('.'))

      yield {
        url: new URL('.', packageURL),
        pkg,
        addon: pkg.addon === true,
        name,
        version,
        // What the prebuilds of a dependent addon link against.
        library: `${name}@${major}.bare`
      }

      break
    }
  }
}

async function readPackage(url) {
  try {
    return JSON.parse(await fs.readFile(fileURLToPath(url)))
  } catch {
    return null
  }
}
