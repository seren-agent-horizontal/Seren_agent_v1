// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * GrowthBook Analytics Adapter
 *
 * Implements AnalyticsAdapter for Anthropic's GrowthBook-based analytics system.
 * This is Seren's production analytics implementation.
 */

import {
  getFeatureValue_CACHED_MAY_BE_STALE,
  getFeatureValue_CACHED_WITH_REFRESH,
  type FeatureValueResult,
} from '../../services/analytics/growthbook.js'
import {
  type AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS,
  logEvent,
} from '../../services/analytics/index.js'
import {
  sanitizeToolNameForAnalytics,
} from '../../services/analytics/metadata.js'
import type { AnalyticsAdapter } from './AnalyticsAdapter.js'

/**
 * GrowthBook-based analytics adapter for Seren.
 * Wraps the existing GrowthBook and logEvent calls in the AnalyticsAdapter interface.
 */
export const growthBookAnalyticsAdapter: AnalyticsAdapter = {
  logEvent(
    eventName: string,
    metadata?: Record<string, unknown>,
  ): void {
    logEvent(
      eventName as AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS,
      metadata as AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS,
    )
  },

  getFeatureValue<T>(featureName: string, defaultValue: T): T {
    return getFeatureValue_CACHED_MAY_BE_STALE(featureName, defaultValue) as T
  },

  isFeatureEnabled(featureName: string): boolean {
    const result = getFeatureValue_CACHED_MAY_BE_STALE(featureName, false)
    return result === true
  },

  getFeatureValueCached<T>(featureName: string, defaultValue: T): T {
    return getFeatureValue_CACHED_MAY_BE_STALE(featureName, defaultValue) as T
  },

  getFeatureValueWithRefresh<T>(
    featureName: string,
    defaultValue: T,
    cacheMs?: number,
  ): T {
    return getFeatureValue_CACHED_WITH_REFRESH(
      featureName,
      defaultValue,
      cacheMs,
    ) as T
  },

  sanitizeToolName(toolName: string): string {
    return sanitizeToolNameForAnalytics(toolName)
  },
}
