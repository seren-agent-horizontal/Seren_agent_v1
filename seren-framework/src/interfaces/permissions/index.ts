// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Permission Interfaces — Public API
 *
 * These interfaces abstract the vendor-specific parts of the permission system.
 * Import these instead of the concrete implementations when writing
 * vendor-agnostic permission logic.
 */

// Re-export all interface types
export type {
  ToolAdapter,
  NormalizedToolName,
  VendorToolName,
  DangerousToolInfo,
} from './ToolAdapter.js'
export { defaultToolAdapter } from './ToolAdapter.js'

export type {
  ClassifierAdapter,
  ClassifierResult,
  AsyncClassifierResult,
  ClassifierContext,
  ClassifierCheckMetadata,
} from './ClassifierAdapter.js'
export { nullClassifierAdapter } from './ClassifierAdapter.js'

export type {
  SandboxAdapter,
  SandboxConfig,
  SandboxType,
  SandboxConstraints,
} from './SandboxAdapter.js'
export { defaultSandboxAdapter } from './SandboxAdapter.js'

export type {
  RuleLoaderAdapter,
  RuleLoaderOptions,
  LoadedRules,
} from './RuleLoaderAdapter.js'
export { InMemoryRuleLoader } from './RuleLoaderAdapter.js'

export type {
  AnalyticsAdapter,
  AnalyticsMetadata,
  FeatureGateResult,
} from './AnalyticsAdapter.js'
export { noopAnalyticsAdapter } from './AnalyticsAdapter.js'
