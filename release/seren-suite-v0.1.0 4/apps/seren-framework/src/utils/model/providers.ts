// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS } from '../../services/analytics/index.js'
import { getAnthropicCompatibleBaseUrl, isMiniMaxProviderEnabled } from '../anthropicCompat.js'
import { isEnvTruthy } from '../envUtils.js'
import { getActiveModelProfile } from './customProfiles.js'

export type APIProvider =
  | 'firstParty'
  | 'bedrock'
  | 'vertex'
  | 'foundry'
  | 'anthropic-compatible'
  | 'openai-compatible'
  | 'openai-responses'
  | 'codex'

export function getAPIProvider(): APIProvider {
  const activeProfile = getActiveModelProfile()
  if (activeProfile) {
    return activeProfile.providerKind
  }
  return isEnvTruthy(process.env.SEREN_CODE_USE_BEDROCK)
    ? 'bedrock'
    : isEnvTruthy(process.env.SEREN_CODE_USE_VERTEX)
      ? 'vertex'
      : isEnvTruthy(process.env.SEREN_CODE_USE_FOUNDRY)
        ? 'foundry'
        : 'firstParty'
}

export function getAPIProviderForStatsig(): AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS {
  return getAPIProvider() as AnalyticsMetadata_I_VERIFIED_THIS_IS_NOT_CODE_OR_FILEPATHS
}

/**
 * Check if ANTHROPIC_BASE_URL is a first-party Anthropic API URL.
 * Returns true if not set (default API) or points to api.anthropic.com
 * (or api-staging.anthropic.com for ant users).
 */
export function isFirstPartyAnthropicBaseUrl(): boolean {
  if (isMiniMaxProviderEnabled()) {
    return false
  }
  const baseUrl = getAnthropicCompatibleBaseUrl()
  if (!baseUrl) {
    return true
  }
  try {
    const host = new URL(baseUrl).host
    const allowedHosts = ['api.anthropic.com']
    if (process.env.USER_TYPE === 'ant') {
      allowedHosts.push('api-staging.anthropic.com')
    }
    return allowedHosts.includes(host)
  } catch {
    return false
  }
}
