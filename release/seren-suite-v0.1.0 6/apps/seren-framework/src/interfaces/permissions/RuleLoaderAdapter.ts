// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Rule Loader Adapter Interface
 *
 * Abstracts the permission rule loading mechanism so rules can come from
 * different sources (local files, remote APIs, SDK config, etc.).
 *
 * Different vendors may load rules from different sources (disk, API, env).
 */

import type {
  PermissionRule,
  PermissionRuleSource,
  PermissionRuleValue,
  PermissionUpdate,
  PermissionUpdateDestination,
} from '../../types/permissions.js'

/**
 * Loading options for permission rules.
 */
export interface RuleLoaderOptions {
  /** Only load rules from managed settings (admin-enforced). When enabled,
   *  only policySettings source is respected. */
  managedOnly?: boolean
  /** Include rules from CLI arguments */
  includeCliArgs?: boolean
  /** Include session-scoped rules */
  includeSession?: boolean
}

/**
 * Result of loading permission rules from a source.
 */
export interface LoadedRules {
  rules: PermissionRule[]
  source: PermissionRuleSource
}

/**
 * Core rule loader adapter interface.
 * Implement this to plug in a different rule storage backend.
 */
export interface RuleLoaderAdapter {
  /**
   * Load all permission rules from all available sources.
   *
   * @param options - Loading options (filtering, scope)
   * @returns Array of loaded rules grouped by source
   */
  loadAllRules(options?: RuleLoaderOptions): Promise<LoadedRules[]>

  /**
   * Load rules from a specific source only.
   */
  loadRulesFromSource(
    source: PermissionRuleSource,
    options?: RuleLoaderOptions,
  ): Promise<LoadedRules>

  /**
   * Persist a permission update (add/replace/remove rules).
   *
   * @param update - The update to persist
   * @returns true if persisted successfully
   */
  persistUpdate(update: PermissionUpdate): Promise<boolean>

  /**
   * Check whether "always allow" options should be shown in prompts.
   * When managed-only mode is active, these options are hidden.
   */
  shouldShowAlwaysAllowOptions(): boolean

  /**
   * Get the destination for a given source.
   * Maps PermissionRuleSource to PermissionUpdateDestination.
   */
  getUpdateDestination(source: PermissionRuleSource): PermissionUpdateDestination

  /**
   * Resolve a rule string to a PermissionRuleValue.
   * Handles the toolName(content) parsing.
   */
  parseRuleValue(ruleString: string): PermissionRuleValue

  /**
   * Serialize a PermissionRuleValue back to a rule string.
   */
  serializeRuleValue(ruleValue: PermissionRuleValue): string

  /**
   * Watch for rule file changes and call the callback when rules change.
   * Returns an unsubscribe function.
   */
  watchRules(callback: (source: PermissionRuleSource) => void): () => void
}

/**
 * Simple in-memory rule loader for testing or lightweight use.
 * Stores rules in memory without persistence.
 */
export class InMemoryRuleLoader implements RuleLoaderAdapter {
  private rules: Map<PermissionRuleSource, PermissionRule[]> = new Map()

  async loadAllRules(_options?: RuleLoaderOptions): Promise<LoadedRules[]> {
    return Array.from(this.rules.entries()).map(([source, rules]) => ({
      rules,
      source,
    }))
  }

  async loadRulesFromSource(
    source: PermissionRuleSource,
    _options?: RuleLoaderOptions,
  ): Promise<LoadedRules> {
    return {
      rules: this.rules.get(source) || [],
      source,
    }
  }

  async persistUpdate(_update: PermissionUpdate): Promise<boolean> {
    return false // In-memory, no persistence
  }

  shouldShowAlwaysAllowOptions(): boolean {
    return true
  }

  getUpdateDestination(source: PermissionRuleSource): PermissionUpdateDestination {
    return source as PermissionUpdateDestination
  }

  parseRuleValue(ruleString: string): PermissionRuleValue {
    const match = ruleString.match(/^([^(:]+)(?:\((.+)\))?$/)
    if (!match) {
      return { toolName: ruleString }
    }
    return {
      toolName: match[1],
      ruleContent: match[2],
    }
  }

  serializeRuleValue(ruleValue: PermissionRuleValue): string {
    if (ruleValue.ruleContent) {
      return `${ruleValue.toolName}(${ruleValue.ruleContent})`
    }
    return ruleValue.toolName
  }

  watchRules(_callback: (source: PermissionRuleSource) => void): () => void {
    return () => {}
  }

  /**
   * Add rules programmatically (for testing or dynamic rule injection).
   */
  addRules(source: PermissionRuleSource, rules: PermissionRule[]): void {
    const existing = this.rules.get(source) || []
    this.rules.set(source, [...existing, ...rules])
  }

  /**
   * Clear all rules (for testing).
   */
  clear(): void {
    this.rules.clear()
  }
}
