// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { isEnvTruthy } from './envUtils.js'
import { getActiveModelProfile } from './model/customProfiles.js'

export const DEFAULT_MINIMAX_BASE_URL = 'https://api.minimax.io/anthropic'
export const DEFAULT_MINIMAX_MODEL = 'MiniMax-M2.7'

export function isMiniMaxProviderEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return isEnvTruthy(env.SEREN_CODE_USE_MINIMAX) || !!getMiniMaxApiKey(env)
}

export function getMiniMaxApiKey(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const value = env.MINIMAX_API_KEY?.trim()
  return value ? value : undefined
}

export function getMiniMaxBaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const value = env.MINIMAX_BASE_URL?.trim()
  return (value || DEFAULT_MINIMAX_BASE_URL).replace(/\/$/, '')
}

export function getMiniMaxModel(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const value = env.MINIMAX_MODEL?.trim()
  return value || DEFAULT_MINIMAX_MODEL
}

export function getAnthropicCompatibleApiKey(
  env: NodeJS.ProcessEnv = process.env,
  override?: string | null,
): string | undefined {
  const explicit = override?.trim()
  if (explicit) return explicit
  const activeProfile = getActiveModelProfile()
  if (activeProfile?.apiKey) return activeProfile.apiKey
  if (activeProfile?.apiKeyEnvName) {
    const value = env[activeProfile.apiKeyEnvName]?.trim()
    if (value) return value
  }
  if (isMiniMaxProviderEnabled(env)) return getMiniMaxApiKey(env)
  const anthropicKey = env.ANTHROPIC_API_KEY?.trim()
  return anthropicKey ? anthropicKey : undefined
}

export function getAnthropicCompatibleAuthToken(
  env: NodeJS.ProcessEnv = process.env,
  override?: string | null,
): string | undefined {
  if (!isMiniMaxProviderEnabled(env)) return undefined
  return getAnthropicCompatibleApiKey(env, override)
}

export function getAnthropicCompatibleBaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const activeProfile = getActiveModelProfile()
  if (activeProfile?.baseUrl) {
    return activeProfile.baseUrl
  }
  if (isMiniMaxProviderEnabled(env)) return getMiniMaxBaseUrl(env)
  const value = env.ANTHROPIC_BASE_URL?.trim()
  return value ? value.replace(/\/$/, '') : undefined
}

export function getAnthropicCompatibleModel(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const activeProfile = getActiveModelProfile()
  if (activeProfile?.model) {
    return activeProfile.model
  }
  const anthropicModel = env.ANTHROPIC_MODEL?.trim()
  if (anthropicModel) return anthropicModel
  if (isMiniMaxProviderEnabled(env)) return getMiniMaxModel(env)
  return undefined
}

export function isMiniMaxApiKeyLike(value: string): boolean {
  const key = value.trim()
  return (
    /^sk-cp-/i.test(key) ||
    /^minimaxsk-api-/i.test(key) ||
    /^minimax\s+sk-api-/i.test(key)
  )
}

export function isSupportedAnthropicCompatibleApiKey(value: string): boolean {
  const key = value.trim()
  return /^sk-ant-/i.test(key) || isMiniMaxApiKeyLike(key)
}
