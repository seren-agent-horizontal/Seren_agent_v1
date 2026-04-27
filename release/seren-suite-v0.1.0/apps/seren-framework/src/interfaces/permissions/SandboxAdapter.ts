// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Sandbox Adapter Interface
 *
 * Abstracts sandbox/isolation strategy so the permission system
 * does not depend on any specific sandbox implementation
 * (sandbox runtime, native containers, etc.).
 */

/**
 * Sandbox configuration for a specific tool execution.
 */
export interface SandboxConfig {
  /** Enable sandbox isolation */
  enabled: boolean
  /** Sandbox type identifier */
  type: SandboxType
  /** Additional constraints on sandbox (e.g. network, filesystem) */
  constraints?: SandboxConstraints
  /** Whether to bypass sandbox even if enabled (dangerous) */
  dangerouslyBypass?: boolean
}

/**
 * Supported sandbox types.
 */
export type SandboxType =
  | 'none'           // No sandbox, run directly
  | 'sbox'           // sbox sandbox runtime
  | 'sysbox'         // Sysbox container
  | 'docker'         // Docker container
  | 'bwrap'          // bubblewrap on Linux
  | 'waci'           // Windows AC
  | 'custom'         // Vendor-specific sandbox

/**
 * Constraints applied to a sandboxed execution.
 */
export interface SandboxConstraints {
  /** Allowed network targets (hostnames or IP ranges) */
  allowedHosts?: string[]
  /** Blocked network targets */
  blockedHosts?: string[]
  /** Allowed directory paths (null means all allowed) */
  allowedPaths?: string[] | null
  /** Blocked directory paths */
  blockedPaths?: string[]
  /** Maximum CPU time in milliseconds */
  cpuTimeLimitMs?: number
  /** Maximum memory in bytes */
  memoryLimitBytes?: number
  /** Whether network access is allowed */
  networkAccess?: boolean
  /** Whether subprocess spawning is allowed */
  allowSubprocess?: boolean
  /** Environment variables to pass through (null = none) */
  envWhitelist?: string[] | null
}

/**
 * Core sandbox adapter interface.
 * Implement this to plug in a different sandbox backend.
 */
export interface SandboxAdapter {
  /**
   * Determine whether a tool execution should be sandboxed.
   *
   * @param toolName - Canonical tool name
   * @param input - Tool input parameters
   * @returns Sandbox configuration to use
   */
  getSandboxConfig(
    toolName: string,
    input: Record<string, unknown>,
  ): SandboxConfig

  /**
   * Check if sandboxing is available on this platform.
   * Returns false if sandboxing cannot be used at all.
   */
  isAvailable(): boolean

  /**
   * Get the default sandbox constraints for a tool.
   * Vendors can override this per-tool.
   */
  getDefaultConstraints?(toolName: string): SandboxConstraints

  /**
   * Check if a specific tool should bypass sandbox even when sandbox is enabled.
   * Used for trusted internal operations.
   */
  shouldBypass?(toolName: string, input: Record<string, unknown>): boolean

  /**
   * Validate that a sandbox configuration is coherent.
   * Returns an error message if invalid, undefined if valid.
   */
  validateConfig?(config: SandboxConfig): string | undefined
}

/**
 * Default sandbox adapter that always returns no sandbox.
 * Use this as the base when implementing a real sandbox adapter.
 */
export const defaultSandboxAdapter: SandboxAdapter = {
  getSandboxConfig: () => ({
    enabled: false,
    type: 'none',
  }),
  isAvailable: () => false,
}
