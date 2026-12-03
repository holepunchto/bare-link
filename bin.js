#!/usr/bin/env node
const process = require('process')
const { command, arg, flag, summary } = require('paparam')
const pkg = require('./package')
const link = require('.')
const { overridable, platforms } = require('./lib/platform-options')

const options = [
  ['hosts', flag('--host <host>', 'The host to target (default: the current host)').multiple()],
  ['out', flag('--out|-o <dir>', 'The output directory')],
  ['xcframework', flag('--xcframework', 'Link Apple hosts into one XCFramework')],
  ['defer', flag('--defer <specifier>', 'A module specifier to defer resolution of').multiple()],
  ['deferUnresolved', flag('--defer-unresolved', 'Skip imports that cannot be resolved')],
  ...overridable.map(([option, spec, description]) => [option, flag(spec, description)])
]

const platformOptions = Object.entries(platforms).map(([platform, list]) => [
  platform,
  list.map(([option, spec, description]) => [
    option,
    flag(spec.replace('--', `--${platform}-`), description)
  ])
])

const cmd = command(
  pkg.name,
  summary(pkg.description),
  arg('<entry>', 'The entry point of the module graph to link the addons of'),
  flag('--version|-v', 'Print the current version'),
  ...options.map(([, f]) => f),
  ...platformOptions.flatMap(([, list]) => list.map(([, f]) => f)),
  async (cmd) => {
    const { entry } = cmd.args

    if (cmd.flags.version) return console.log(`v${pkg.version}`)

    const opts = given(cmd, options)

    for (const [platform, list] of platformOptions) {
      const flags = given(cmd, list)

      if (Object.keys(flags).length > 0) opts[platform] = flags
    }

    try {
      for await (const _ of link(entry, opts)) {
        //
      }
    } catch (err) {
      if (err) console.error(err)
      process.exitCode = 1
    }
  }
)

// Only the flags that were passed, so that the rest keep their defaults.
function given(cmd, list) {
  const result = {}

  for (const [option, f] of list) {
    if (f.name in cmd.indices.flags) result[option] = cmd.flags[f.name]
  }

  return result
}

cmd.parse()
