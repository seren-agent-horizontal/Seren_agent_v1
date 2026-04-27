// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Tool Adapter Interface
 *
 * Abstracts tool name normalization and tool metadata so the permission
 * system does not depend on any specific vendor's tool implementation.
 *
 * Vendors implementing this interface:
 * - SerenCodeToolAdapter: maps Anthropic tool names (Bash, Write, etc.)
 */

import type {
  PermissionBehavior,
  PermissionRule,
  ToolPermissionContext,
} from '../../types/permissions.js'

/**
 * Normalized tool identifier. This is the canonical name used in
 * permission rules and permission decisions.
 */
export type NormalizedToolName = string

/**
 * Vendor-specific tool identifier before normalization.
 * Different vendors may use different naming conventions.
 */
export type VendorToolName = string

/**
 * Represents a dangerous tool (one that can execute arbitrary code
 * or access sensitive resources without additional controls).
 */
export interface DangerousToolInfo {
  toolName: NormalizedToolName
  reason: string
  recommendedBehavior?: PermissionBehavior
}

/**
 * Core tool adapter interface.
 * Implement this to plug in a new vendor's tool naming scheme.
 */
export interface ToolAdapter {
  /**
   * Normalize a vendor-specific tool name to the canonical permission name.
   * e.g. "Bash" (Anthropic) -> "Bash"
   */
  normalizeToolName(vendorName: VendorToolName): NormalizedToolName

  /**
   * Get all known legacy aliases for a canonical tool name.
   * Used for backwards compatibility with old permission rules.
   */
  getLegacyAliases(canonicalName: NormalizedToolName): VendorToolName[]

  /**
   * Check if a tool is considered dangerous and requires additional scrutiny.
   * Dangerous tools typically include: shell interpreters, file editors,
   * network access tools.
   */
  isDangerousTool(toolName: NormalizedToolName): boolean

  /**
   * Get information about why a tool is marked as dangerous.
   * Returns undefined if the tool is not dangerous.
   */
  getDangerousToolInfo?(toolName: NormalizedToolName): DangerousToolInfo | undefined

  /**
   * Check if a tool supports content-scoped rules (e.g. "Bash(python:*)").
   * Returns the separator character if supported, otherwise undefined.
   */
  getContentSeparator?(toolName: NormalizedToolName): string | undefined

  /**
   * Validate that a tool input conforms to expected schema.
   * Returns true if valid, false otherwise.
   */
  validateInput?(
    toolName: NormalizedToolName,
    input: Record<string, unknown>,
  ): boolean

  /**
   * Extract the content portion from a rule value string.
   * e.g. "Bash(python:*)" -> "python:*" for Bash tool.
   * Returns undefined if the rule doesn't apply to this tool.
   */
  extractRuleContent?(
    ruleValue: string,
    toolName: NormalizedToolName,
  ): string | undefined

  /**
   * Get the canonical tool name from the adapter's known tools.
   * Returns undefined if the tool is not recognized.
   */
  getCanonicalToolName?(toolName: VendorToolName): NormalizedToolName | undefined

  /**
   * List all canonical tool names known by this adapter.
   */
  getKnownTools(): NormalizedToolName[]
}

/**
 * Default null adapter used when no vendor-specific adapter is needed.
 * Pass-through normalization with no alias support.
 */
export const defaultToolAdapter: ToolAdapter = {
  normalizeToolName: (name) => name,
  getLegacyAliases: () => [],
  isDangerousTool: () => false,
  getKnownTools: () => [],
}
