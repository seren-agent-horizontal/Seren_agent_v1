// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { getGlobalConfig, saveGlobalConfig } from '../config.js'

export type CustomModelProviderKind =
  | 'anthropic-compatible'
  | 'openai-compatible'
  | 'openai-responses'
  | 'codex'

export type ModelConnectionMode = 'api' | 'provider-runtime'

export type CustomModelProfile = {
  id: string
  label: string
  providerKind: CustomModelProviderKind
  connectionMode: ModelConnectionMode
  model: string
  baseUrl: string
  apiKey?: string
  apiKeyEnvName?: string
}

export const CUSTOM_MODEL_PREFIX = 'profile:'

function tryGetGlobalConfig() {
  try {
    return getGlobalConfig()
  } catch {
    return null
  }
}

export function isCustomProfileSetting(value: string | null | undefined): boolean {
  return !!value?.startsWith(CUSTOM_MODEL_PREFIX)
}

export function toCustomProfileSetting(profileId: string): string {
  return `${CUSTOM_MODEL_PREFIX}${profileId}`
}

export function fromCustomProfileSetting(value: string): string | null {
  return isCustomProfileSetting(value)
    ? value.slice(CUSTOM_MODEL_PREFIX.length)
    : null
}

export function getConfiguredModelProfiles(): CustomModelProfile[] {
  return tryGetGlobalConfig()?.modelProfiles ?? []
}

export function getCustomProfileById(
  profileId: string | null | undefined,
): CustomModelProfile | undefined {
  if (!profileId) return undefined
  return getConfiguredModelProfiles().find(profile => profile.id === profileId)
}

export function getActiveModelProfile(): CustomModelProfile | undefined {
  const config = tryGetGlobalConfig()
  if (!config) return undefined
  const profiles = config.modelProfiles ?? []
  if (profiles.length === 0) return undefined

  const explicit = profiles.find(
    profile => profile.id === config.activeModelProfileId,
  )
  return explicit ?? profiles[0]
}

export function resolveCustomProfile(
  setting: string | null | undefined,
): CustomModelProfile | undefined {
  if (setting && isCustomProfileSetting(setting)) {
    return getCustomProfileById(fromCustomProfileSetting(setting))
  }
  return undefined
}

export function renderCustomProfileLabel(
  profile: CustomModelProfile | undefined,
): string | undefined {
  if (!profile) return undefined
  return `${profile.label} (${profile.model} · ${profile.connectionMode})`
}

export function upsertCustomModelProfile(
  profile: Omit<CustomModelProfile, 'id'> & { id?: string },
): CustomModelProfile {
  const normalized: CustomModelProfile = {
    id:
      profile.id?.trim() ||
      profile.label
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `profile-${Date.now()}`,
    label: profile.label.trim(),
    providerKind: profile.providerKind,
    connectionMode: profile.connectionMode ?? 'api',
    model: profile.model.trim(),
    baseUrl: profile.baseUrl.trim().replace(/\/$/, ''),
    apiKey: profile.apiKey?.trim() || undefined,
    apiKeyEnvName: profile.apiKeyEnvName?.trim() || undefined,
  }

  saveGlobalConfig(current => {
    const existing = current.modelProfiles ?? []
    const next = existing.filter(item => item.id !== normalized.id)
    next.push(normalized)
    return {
      ...current,
      modelProfiles: next,
      activeModelProfileId: normalized.id,
    }
  })

  return normalized
}

export function setActiveModelProfile(profileId: string): void {
  saveGlobalConfig(current => ({
    ...current,
    activeModelProfileId: profileId,
  }))
}

export function removeCustomModelProfile(profileId: string): void {
  saveGlobalConfig(current => {
    const nextProfiles = (current.modelProfiles ?? []).filter(
      profile => profile.id !== profileId,
    )
    const nextActiveId =
      current.activeModelProfileId === profileId
        ? nextProfiles[0]?.id
        : current.activeModelProfileId
    return {
      ...current,
      modelProfiles: nextProfiles,
      activeModelProfileId: nextActiveId,
    }
  })
}

export function shouldUseProviderRuntime(
  profile: CustomModelProfile | undefined,
): boolean {
  if (!profile) return false
  if (profile.connectionMode) {
    return profile.connectionMode === 'provider-runtime'
  }
  return (
    profile.providerKind === 'codex' ||
    profile.providerKind === 'openai-responses' ||
    profile.providerKind === 'openai-compatible'
  )
}
