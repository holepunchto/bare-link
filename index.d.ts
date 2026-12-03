import { TraverseOptions } from 'bare-module-traverse'

/**
 * The top-level options whose values can genuinely differ between platforms, which the options of
 * a platform can set over them.
 */
interface PlatformOptions {
  /** Whether to sign the linked libraries of the platform. */
  sign?: boolean
}

/** Options for the hosts of one Apple platform. */
interface AppleOptions extends PlatformOptions {
  /**
   * The minimum supported OS version. Defaults to `13.0` for macOS, `15.0` for iOS and `10.0` for
   * watchOS, or `26.0` for `watchos-arm64` as 64-bit code only runs on watchOS 26 and later.
   */
  minimumVersion?: string
  /** The signing identity. Defaults to `Apple Development`. */
  identity?: string
  /** The keychain to find the signing identity in. */
  keychain?: string
}

interface Win32Options extends PlatformOptions {
  /** The friendly name of the signing subject. */
  subjectName?: string
  /** The SHA-1 thumbprint of the signing subject. */
  thumbprint?: string
}

/**
 * The options of linking, along with the options of the traversal of the module graph, such as
 * `builtins`, `imports` and `defer`, as when packing the graph with `bare-pack`.
 */
interface LinkOptions extends TraverseOptions {
  /**
   * The hosts to link for, such as `darwin-arm64`, `ios-arm64` or `android-arm64`. At most one Linux
   * host and one Windows host can be linked at a time. Defaults to the current host.
   */
  hosts?: string[]
  /**
   * Whether to skip an import that can't be resolved rather than fail, such as an addon without a
   * prebuild for one of `hosts`. A skipped addon is not linked for the hosts it is missing for.
   * Defaults to `false`.
   */
  deferUnresolved?: boolean
  /** The directory to write the linked resources to. Defaults to the current directory. */
  out?: string
  /**
   * Whether to link Apple hosts into one XCFramework rather than a framework per operating system.
   * Defaults to `false`.
   */
  xcframework?: boolean
  /**
   * Whether to sign the linked libraries. On macOS, unsigned libraries are still signed ad hoc so
   * that they can be loaded.
   */
  sign?: boolean

  darwin?: AppleOptions
  ios?: AppleOptions
  watchos?: AppleOptions
  win32?: Win32Options

  /**
   * Read the source of the module at `url`, or `null` if there is none, such as to link the addons
   * of modules that aren't written to disk. Defaults to reading the file.
   */
  readModule?: (url: URL) => Promise<Uint8Array | string | null>
  /** List the files under the prefix `url`. Defaults to listing the directory. */
  listPrefix?: (url: URL) => AsyncIterable<URL>
  /** Resolve the module at `url`. Defaults to its real path, following symbolic links. */
  resolveModule?: (url: URL) => Promise<URL>
}

/** Something linking has written. */
interface Resource {
  /**
   * `file` for a file written along the way, and `framework`, `xcframework` or `library` for what
   * an addon is linked into.
   */
  type: 'file' | 'framework' | 'xcframework' | 'library'
  path: string
}

/**
 * Link the addons that the module graph of the file `entry` loads on any of `hosts`, yielding each
 * resource as it is written. `entry` may also be an array of files, in which case each
 * addon is linked once.
 *
 * For Apple hosts, each addon is linked into a framework per operating system, or into one
 * XCFramework if `xcframework` is set. For Android hosts, each addon is linked into a
 * directory per ABI. For Linux hosts, each addon is linked into `lib`, and for Windows hosts, into
 * the output directory itself.
 */
declare function link(entry: string | string[], opts?: LinkOptions): AsyncGenerator<Resource>

declare namespace link {
  /**
   * Link the addons of the packages in the directories `dir`, along with the addons that their
   * prebuilds load on any of `hosts`, yielding each resource as it is written. Use it
   * when the addons are already known, such as from a bundle, rather than found by traversing a
   * module graph. A package that isn't an addon links nothing, and each addon is linked once.
   */
  export function packages(dir: string | string[], opts?: LinkOptions): AsyncGenerator<Resource>

  export { AppleOptions, LinkOptions, PlatformOptions, Resource, Win32Options }
}

export = link
