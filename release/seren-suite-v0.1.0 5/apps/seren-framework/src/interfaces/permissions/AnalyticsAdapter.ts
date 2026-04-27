// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Analytics Adapter Interface
 *
 * Abstracts analytics and feature-gate calls so the permission system
 * does not depend on a specific analytics implementation.
 * Vendors can implement their own (GrowthBook, custom, or no-op).
 */

// Re-export the analytics types used by the permission system
export type AnalyticsMetadata = Record<string, unknown>

/**
 * Feature gate check result
 */
export interface FeatureGateResult {
  value: unknown
  enabled: boolean
}

/**
 * Core analytics adapter interface.
 * Implement this to plug in a different analytics backend.
 */
export interface AnalyticsAdapter {
  /**
   * Log a named event with metadata.
   */
  logEvent(eventName: string, metadata?: AnalyticsMetadata): void

  /**
   * Get a feature gate value.
   */
  getFeatureValue<T>(featureName: string, defaultValue: T): T

  /**
   * Check if a feature gate is enabled.
   */
  isFeatureEnabled(featureName: string): boolean

  /**
   * Get a feature value with a stale-friendly cache.
   */
  getFeatureValueCached<T>(featureName: string, defaultValue: T): T

  /**
   * Get a feature value with refresh and cache expiry.
   */
  getFeatureValueWithRefresh<T>(
    featureName: string,
    defaultValue: T,
    cacheMs?: number,
  ): T

  /**
   * Sanitize a tool name for analytics (remove sensitive info).
   */
  sanitizeToolName(toolName: string): string
}

/**
 * No-op analytics adapter for vendors without analytics infrastructure.
 * All methods are no-ops that return safe defaults.
 */
export const noopAnalyticsAdapter: AnalyticsAdapter = {
  logEvent(_eventName: string, _metadata?: AnalyticsMetadata): void {
    // No-op: no analytics
  },

  getFeatureValue<T>(_featureName: string, defaultValue: T): T {
    return defaultValue
  },

  isFeatureEnabled(_featureName: string): boolean {
    return false
  },

  getFeatureValueCached<T>(_featureName: string, defaultValue: T): T {
    return defaultValue
  },

  getFeatureValueWithRefresh<T>(
    _featureName: string,
    defaultValue: T,
    _cacheMs?: number,
  ): T {
    return defaultValue
  },

  sanitizeToolName(toolName: string): string {
    return toolName
  },
}
