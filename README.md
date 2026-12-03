# bare-link

Native addon linker for Bare. The addons to link are the ones the module graph of an entry point loads on the given hosts, found with <https://github.com/holepunchto/bare-module-traverse>.

```
npm i [-g] bare-link
```

## Usage

```js
const link = require('bare-link')

for await (const resource of link('/path/to/app.js', {
  hosts: ['darwin-arm64', 'ios-arm64'],
  xcframework: true
})) {
  console.log(resource)
}
```

```console
bare-link --host darwin-arm64 --host ios-arm64 --xcframework app.js
```

Each resource is an object with a `type` and a `path`. A file written along the way has the type `file`, and what an addon is linked into has the type `framework` or `xcframework` for Apple hosts, and `library` for the others.

| Platform | Layout                                                                                                      |
| :------- | :---------------------------------------------------------------------------------------------------------- |
| Apple    | A `framework` per operating system, or with `xcframework: true`, one XCFramework for all of them            |
| Android  | A directory per ABI, such as `arm64-v8a`, with the `.dex` and `.jar` files that all ABIs share next to them |
| Linux    | The `lib` directory. Only one Linux host can be linked at a time                                            |
| Windows  | The output directory itself. Only one Windows host can be linked at a time                                  |

`hosts` defaults to the current host. Signing and the minimum OS version are set per platform, in `darwin`, `ios`, `watchos` and `win32`:

```js
options = {
  hosts: [host],
  out: '.',
  xcframework: false,
  sign: false,
  darwin: { minimumVersion: '13.0', identity: 'Apple Development', keychain },
  ios: { minimumVersion: '15.0', identity: 'Apple Development', keychain },
  watchos: { minimumVersion: '10.0', identity: 'Apple Development', keychain },
  win32: { subjectName, thumbprint }
}
```

The options of the module graph traversal, such as `builtins`, `imports` and `defer`, are passed along to it. The options of a platform can also set `sign`, which takes the place of the top-level `sign` for the hosts of that platform. An XCFramework has one signature, so the platforms in it must agree on `sign`, `identity` and `keychain`.

Linking fails if an import of the module graph can't be resolved, such as an addon without a prebuild for one of the hosts. Pass `deferUnresolved: true` to skip such imports instead. A skipped addon is not linked for the hosts it is missing for.

To link the addons of packages that are already known, such as those a bundle loads, pass their directories to `link.packages()` instead. The addons that their prebuilds load are linked too.

```js
for await (const resource of link.packages(['/path/to/node_modules/addon'], {
  hosts: ['ios-arm64']
})) {
  console.log(resource)
}
```

## CLI

#### `bare-link [flags] <entry>`

The options of a platform have flags that start with the name of the platform, such as `--darwin-identity` for `darwin.identity`. A flag such as `--darwin-sign` takes precedence over `--sign` for the hosts of that platform.

Flags include:

```console
--version|-v                          Print the current version
--host <host>                         The host to target (default: the current host)
--out|-o <dir>                        The output directory
--xcframework                         Link Apple hosts into one XCFramework
--defer <specifier>                   A module specifier to defer resolution of
--defer-unresolved                    Skip imports that cannot be resolved
--sign                                Sign the libraries
--darwin-sign                         Sign the libraries
--darwin-minimum-version <version>    The minimum supported OS version
--darwin-identity <id>                The signing identity
--darwin-keychain <name>              The signing keychain
--ios-sign                            Sign the libraries
--ios-minimum-version <version>       The minimum supported OS version
--ios-identity <id>                   The signing identity
--ios-keychain <name>                 The signing keychain
--watchos-sign                        Sign the libraries
--watchos-minimum-version <version>   The minimum supported OS version
--watchos-identity <id>               The signing identity
--watchos-keychain <name>             The signing keychain
--win32-sign                          Sign the libraries
--win32-subject-name <name>           The signing subject friendly name
--win32-thumbprint <sha1>             The signing subject thumbprint
--help|-h                             Show help
```

## License

Apache-2.0
