// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Permission Engine Factory
 *
 * Creates vendor-specific permission engine instances.
 * This is the main entry point for code that needs to use the permission system
 * with a specific vendor.
 *
 * Usage:
 *   // For Seren (Anthropic)
 *   const engine = createPermissionEngine({ vendor: 'seren-code' })
 *
 *   // For a custom vendor with adapters
 *   const engine = createPermissionEngine({
 *     vendor: 'custom',
 *     toolAdapter: myToolAdapter,
 *     classifierAdapter: myClassifierAdapter,
 *   })
 *
 *   const result = await engine.hasPermission(tool, input, context)
 */

import type { Tool, ToolUseContext } from '../../Tool.js'
import type { PermissionDecision } from '../../types/permissions.js'
import type {
  ClassifierAdapter,
  SandboxedPermissionEngine,
  ToolAdapter,
} from './interfaces/index.js'
import { defaultSandboxAdapter } from './interfaces/permissions/SandboxAdapter.js'
import { defaultToolAdapter } from './interfaces/permissions/ToolAdapter.js'

export { defaultToolAdapter, defaultSandboxAdapter }
export type { ToolAdapter, ClassifierAdapter }

/**
 * Configuration for creating a permission engine.
 */
export interface PermissionEngineConfig {
  /** Vendor identifier */
  vendor?: 'seren-code' | 'custom'
  /** Tool name adapter (maps vendor tool names to canonical names) */
  toolAdapter?: ToolAdapter
  /** Classifier adapter (for auto-mode classification) */
  classifierAdapter?: ClassifierAdapter
  /** Sandbox adapter (for sandboxing decisions) */
  sandboxAdapter?: ReturnType<typeof defaultSandboxAdapter>
  /** Additional preapproved hosts for WebFetch */
  additionalPreapprovedHosts?: string[]
}

/**
 * A configured permission engine that can check tool permissions.
 */
export interface PermissionEngine {
  /**
   * Check if a tool use is permitted.
   * This is the main entry point for permission checks.
   */
  hasPermission(
    tool: Tool,
    input: Record<string, unknown>,
    context: ToolUseContext,
  ): Promise<PermissionDecision>

  /**
   * Get the tool adapter used by this engine.
   */
  getToolAdapter(): ToolAdapter

  /**
   * Get the classifier adapter used by this engine.
   */
  getClassifierAdapter(): ClassifierAdapter
}

// Lazy imports to avoid circular deps and to allow tree-shaking
// The actual implementation is in permissions.ts which imports the tool modules

let _engineInstance: PermissionEngine | null = null
let _engineConfig: PermissionEngineConfig | null = null

/**
 * Get or create the singleton permission engine instance.
 * Re-initializes if config changes.
 */
export function getPermissionEngine(
  config: PermissionEngineConfig = {},
): PermissionEngine {
  if (
    !_engineInstance ||
    _engineConfig?.vendor !== config.vendor ||
    _engineConfig?.toolAdapter !== config.toolAdapter ||
    _engineConfig?.classifierAdapter !== config.classifierAdapter ||
    _engineConfig?.sandboxAdapter !== config.sandboxAdapter
  ) {
    _engineInstance = createPermissionEngine(config)
    _engineConfig = config
  }
  return _engineInstance
}

/**
 * Create a new permission engine instance.
 */
function createPermissionEngine(
  config: PermissionEngineConfig,
): PermissionEngine {
  const {
    vendor = 'seren-code',
    toolAdapter = defaultToolAdapter,
    classifierAdapter,
    sandboxAdapter = defaultSandboxAdapter,
  } = config

  // Dynamically import the appropriate implementation
  // Seren uses the full permissions.ts with all tool integrations
  // For custom vendors, we use a simplified wrapper
  if (vendor === 'seren-code') {
    return createSerenCodeEngine(toolAdapter, sandboxAdapter)
  }

  // Custom vendor engine
  return createCustomEngine(toolAdapter, classifierAdapter, sandboxAdapter)
}

/**
 * Seren engine — wraps the existing permissions.ts implementation
 * with the Seren tool adapter.
 */
function createSerenCodeEngine(
  toolAdapter: ToolAdapter,
  sandboxAdapter: ReturnType<typeof defaultSandboxAdapter>,
): PermissionEngine {
  // Dynamically import to avoid bundling the full permissions system
  // when using a custom vendor engine
  let _permissionsModule: typeof import('./permissions.js') | null = null

  async function getPermissionsModule() {
    if (!_permissionsModule) {
      _permissionsModule = await import('./permissions.js')
    }
    return _permissionsModule
  }

  return {
    async hasPermission(
      tool: Tool,
      input: Record<string, unknown>,
      context: ToolUseContext,
    ): Promise<PermissionDecision> {
      const mod = await getPermissionsModule()
      // The Seren engine uses the full hasPermissionsToUseTool
      // We pass adapters through the context in a follow-up refactor
      // For now, this returns the standard PermissionDecision
      return mod.hasPermissionsToUseTool(
        tool,
        input,
        context,
        // @ts-expect-error - assistantMessage not yet adapter-aware
        undefined,
        // @ts-expect-error - toolUseID not yet adapter-aware
        undefined,
      )
    },

    getToolAdapter() {
      return toolAdapter
    },

    getClassifierAdapter() {
      // Seren's classifier is internal, return null
      return null as unknown as ClassifierAdapter
    },
  }
}

/**
 * Custom vendor engine — for non-Seren-Code vendors.
 * Uses a simplified permission flow without Seren's
 * tool-specific integrations (BashTool AST analysis, etc.).
 */
function createCustomEngine(
  toolAdapter: ToolAdapter,
  classifierAdapter: ClassifierAdapter | undefined,
  sandboxAdapter: ReturnType<typeof defaultSandboxAdapter>,
): PermissionEngine {
  return {
    async hasPermission(
      tool: Tool,
      input: Record<string, unknown>,
      context: ToolUseContext,
    ): Promise<PermissionDecision> {
      // Custom vendor implementation
      // This is a simplified version that custom adapters can use
      throw new Error(
        'Custom vendor permission engine not yet implemented. ' +
          'Use vendor: "seren-code" or implement a custom engine.',
      )
    },

    getToolAdapter() {
      return toolAdapter
    },

    getClassifierAdapter() {
      if (!classifierAdapter) {
        throw new Error(
          'Classifier adapter required for custom vendor engines',
        )
      }
      return classifierAdapter
    },
  }
}

/**
 * Sandboxed permission engine interface (for future use).
 * Exposes internal steps for testing and debugging.
 */
export interface SandboxedPermissionEngine extends PermissionEngine {
  /**
   * Check tool-level rules only (step 1a-1b of hasPermissionsToUseToolInner).
   */
  checkToolRules(
    tool: Tool,
    context: ToolUseContext,
  ): Promise<PermissionDecision | null>

  /**
   * Check content-level rules only (step 1c of hasPermissionsToUseToolInner).
   */
  checkContentRules(
    tool: Tool,
    input: Record<string, unknown>,
    context: ToolUseContext,
  ): Promise<PermissionDecision | null>
}
