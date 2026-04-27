// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { ModelName } from './model.js'
import type { APIProvider } from './providers.js'
import {
  buildBedrockVendorModelId,
  buildVendorModelId,
} from './vendorStrings.js'

export type ModelConfig = Record<APIProvider, ModelName>

const mk = buildVendorModelId
const mkBedrock = buildBedrockVendorModelId

export const SEREN_3_7_SONNET_CONFIG = {
  firstParty: mk('3-7-sonnet-20250219'),
  bedrock: `${mkBedrock('3-7-sonnet-20250219')}-v1:0`,
  vertex: `${mk('3-7-sonnet')}@20250219`,
  foundry: mk('3-7-sonnet'),
} as const satisfies ModelConfig

export const SEREN_3_5_V2_SONNET_CONFIG = {
  firstParty: mk('3-5-sonnet-20241022'),
  bedrock: `anthropic.${mk('3-5-sonnet-20241022')}-v2:0`,
  vertex: `${mk('3-5-sonnet-v2')}@20241022`,
  foundry: mk('3-5-sonnet'),
} as const satisfies ModelConfig

export const SEREN_3_5_HAIKU_CONFIG = {
  firstParty: mk('3-5-haiku-20241022'),
  bedrock: `${mkBedrock('3-5-haiku-20241022')}-v1:0`,
  vertex: `${mk('3-5-haiku')}@20241022`,
  foundry: mk('3-5-haiku'),
} as const satisfies ModelConfig

export const SEREN_HAIKU_4_5_CONFIG = {
  firstParty: mk('haiku-4-5-20251001'),
  bedrock: `${mkBedrock('haiku-4-5-20251001')}-v1:0`,
  vertex: `${mk('haiku-4-5')}@20251001`,
  foundry: mk('haiku-4-5'),
} as const satisfies ModelConfig

export const SEREN_SONNET_4_CONFIG = {
  firstParty: mk('sonnet-4-20250514'),
  bedrock: `${mkBedrock('sonnet-4-20250514')}-v1:0`,
  vertex: `${mk('sonnet-4')}@20250514`,
  foundry: mk('sonnet-4'),
} as const satisfies ModelConfig

export const SEREN_SONNET_4_5_CONFIG = {
  firstParty: mk('sonnet-4-5-20250929'),
  bedrock: `${mkBedrock('sonnet-4-5-20250929')}-v1:0`,
  vertex: `${mk('sonnet-4-5')}@20250929`,
  foundry: mk('sonnet-4-5'),
} as const satisfies ModelConfig

export const SEREN_OPUS_4_CONFIG = {
  firstParty: mk('opus-4-20250514'),
  bedrock: `${mkBedrock('opus-4-20250514')}-v1:0`,
  vertex: `${mk('opus-4')}@20250514`,
  foundry: mk('opus-4'),
} as const satisfies ModelConfig

export const SEREN_OPUS_4_1_CONFIG = {
  firstParty: mk('opus-4-1-20250805'),
  bedrock: `${mkBedrock('opus-4-1-20250805')}-v1:0`,
  vertex: `${mk('opus-4-1')}@20250805`,
  foundry: mk('opus-4-1'),
} as const satisfies ModelConfig

export const SEREN_OPUS_4_5_CONFIG = {
  firstParty: mk('opus-4-5-20251101'),
  bedrock: `${mkBedrock('opus-4-5-20251101')}-v1:0`,
  vertex: `${mk('opus-4-5')}@20251101`,
  foundry: mk('opus-4-5'),
} as const satisfies ModelConfig

export const SEREN_OPUS_4_6_CONFIG = {
  firstParty: mk('opus-4-6'),
  bedrock: `${mkBedrock('opus-4-6')}-v1`,
  vertex: mk('opus-4-6'),
  foundry: mk('opus-4-6'),
} as const satisfies ModelConfig

export const SEREN_SONNET_4_6_CONFIG = {
  firstParty: mk('sonnet-4-6'),
  bedrock: mkBedrock('sonnet-4-6'),
  vertex: mk('sonnet-4-6'),
  foundry: mk('sonnet-4-6'),
} as const satisfies ModelConfig

export const ALL_MODEL_CONFIGS = {
  haiku35: SEREN_3_5_HAIKU_CONFIG,
  haiku45: SEREN_HAIKU_4_5_CONFIG,
  sonnet35: SEREN_3_5_V2_SONNET_CONFIG,
  sonnet37: SEREN_3_7_SONNET_CONFIG,
  sonnet40: SEREN_SONNET_4_CONFIG,
  sonnet45: SEREN_SONNET_4_5_CONFIG,
  sonnet46: SEREN_SONNET_4_6_CONFIG,
  opus40: SEREN_OPUS_4_CONFIG,
  opus41: SEREN_OPUS_4_1_CONFIG,
  opus45: SEREN_OPUS_4_5_CONFIG,
  opus46: SEREN_OPUS_4_6_CONFIG,
} as const satisfies Record<string, ModelConfig>

export type ModelKey = keyof typeof ALL_MODEL_CONFIGS

export type CanonicalModelId =
  (typeof ALL_MODEL_CONFIGS)[ModelKey]['firstParty']

export const CANONICAL_MODEL_IDS = Object.values(ALL_MODEL_CONFIGS).map(
  c => c.firstParty,
) as [CanonicalModelId, ...CanonicalModelId[]]

export const CANONICAL_ID_TO_KEY: Record<CanonicalModelId, ModelKey> =
  Object.fromEntries(
    (Object.entries(ALL_MODEL_CONFIGS) as [ModelKey, ModelConfig][]).map(
      ([key, cfg]) => [cfg.firstParty, key],
    ),
  ) as Record<CanonicalModelId, ModelKey>
