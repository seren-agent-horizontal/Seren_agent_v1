// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { getGlobalConfig, saveGlobalConfig } from '../config.js'

export type EmbeddingProfile = {
  label: string
  baseUrl: string
  model: string
  apiKey?: string
  apiKeyEnvName?: string
}

export function getActiveEmbeddingProfile(): EmbeddingProfile | undefined {
  const config = getGlobalConfig()
  const profile = config.embeddingProfile
  if (!profile) return undefined
  return {
    label: profile.label.trim(),
    baseUrl: profile.baseUrl.trim().replace(/\/$/, ''),
    model: profile.model.trim(),
    apiKey: profile.apiKey?.trim() || undefined,
    apiKeyEnvName: profile.apiKeyEnvName?.trim() || undefined,
  }
}

export function upsertEmbeddingProfile(
  profile: EmbeddingProfile,
): EmbeddingProfile {
  const normalized = {
    label: profile.label.trim(),
    baseUrl: profile.baseUrl.trim().replace(/\/$/, ''),
    model: profile.model.trim(),
    apiKey: profile.apiKey?.trim() || undefined,
    apiKeyEnvName: profile.apiKeyEnvName?.trim() || undefined,
  }

  saveGlobalConfig(current => ({
    ...current,
    embeddingProfile: normalized,
  }))

  return normalized
}

export function clearEmbeddingProfile(): void {
  saveGlobalConfig(current => ({
    ...current,
    embeddingProfile: undefined,
  }))
}
