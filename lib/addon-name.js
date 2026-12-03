// The name of the addon of a package, which its prebuilds are named after.
module.exports = function addonName(packageName) {
  return packageName.replace(/\//g, '__').replace(/^@/, '')
}
