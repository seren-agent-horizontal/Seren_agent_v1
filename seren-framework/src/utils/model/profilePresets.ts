// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { CustomModelProviderKind } from './customProfiles.js'

export type ModelProfilePreset = {
  value: string
  label: string
  providerKind: CustomModelProviderKind
  defaultLabel: string
  defaultModel: string
  defaultBaseUrl: string
}

export const MODEL_PROFILE_PRESETS: ModelProfilePreset[] = [
  {
    value: 'openai-codex',
    label: 'OpenAI Codex',
    providerKind: 'codex',
    defaultLabel: 'OpenAI Codex',
    defaultModel: 'gpt-5.4',
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    value: 'codex',
    label: 'Codex',
    providerKind: 'codex',
    defaultLabel: 'Codex',
    defaultModel: 'codex-mini-latest',
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    value: 'openai-responses',
    label: 'OpenAI Responses',
    providerKind: 'openai-responses',
    defaultLabel: 'OpenAI Responses',
    defaultModel: 'gpt-5.4',
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    value: 'openai-compatible',
    label: 'OpenAI-compatible API',
    providerKind: 'openai-compatible',
    defaultLabel: 'OpenAI-compatible',
    defaultModel: 'gpt-5.4-mini',
    defaultBaseUrl: 'https://api.openai.com/v1',
  },
  {
    value: 'anthropic-compatible',
    label: 'Anthropic-compatible API',
    providerKind: 'anthropic-compatible',
    defaultLabel: 'Anthropic-compatible',
    defaultModel: 'your-model-name',
    defaultBaseUrl: 'https://api.anthropic.com',
  },
]

export function getModelProfilePreset(
  value: string | undefined,
): ModelProfilePreset | undefined {
  if (!value) return undefined
  return MODEL_PROFILE_PRESETS.find(preset => preset.value === value)
}
