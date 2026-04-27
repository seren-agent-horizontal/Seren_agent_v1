// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Adapters Index
 *
 * Vendor-specific adapter implementations.
 * Each subdirectory contains adapters for one vendor.
 */

// Seren (Anthropic)
export {
  serenCodeToolAdapter,
  LEGACY_TOOL_NAME_ALIASES,
} from './seren-code/SerenCodeToolAdapter.js'
export { growthBookAnalyticsAdapter } from './seren-code/GrowthBookAnalyticsAdapter.js'
export {
  querySerenKnowledge,
  saveSerenKnowledgeEntry,
} from './seren/KnowledgeBridge.js'
