// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import type { ModelConnectionMode } from '../../utils/model/customProfiles.js'
import { upsertCustomModelProfile } from '../../utils/model/customProfiles.js'
import { embeddingConnectHandler } from './embeddingConnect.js'
import {
  getModelProfilePreset,
  MODEL_PROFILE_PRESETS,
} from '../../utils/model/profilePresets.js'

function ensureInteractiveTerminal(): void {
  if (!input.isTTY || !output.isTTY) {
    throw new Error('model-connect requires an interactive terminal')
  }
}

async function ask(
  rl: readline.Interface,
  label: string,
  initialValue: string,
): Promise<string> {
  const answer = await rl.question(
    initialValue ? `${label} [${initialValue}]: ` : `${label}: `,
  )
  return answer.trim() || initialValue
}

export async function modelConnectHandler(
  presetName?: string,
): Promise<void> {
  ensureInteractiveTerminal()

  const tokens =
    presetName?.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? []
  const normalizedPreset = tokens[0]
  const explicitTarget = tokens.find(
    token =>
      token === 'api' ||
      token === 'provider-runtime' ||
      token === 'embedding' ||
      token === 'embedding-api' ||
      token === 'embeddings',
  )
  if (
    explicitTarget === 'embedding' ||
    explicitTarget === 'embedding-api' ||
    explicitTarget === 'embeddings'
  ) {
    await embeddingConnectHandler()
    return
  }
  const explicitMode = tokens.find(
    token => token === 'api' || token === 'provider-runtime',
  ) as ModelConnectionMode | undefined
  const explicitPreset =
    tokens.find(
      token =>
        token !== 'ways' &&
        token !== 'api' &&
        token !== 'provider-runtime' &&
        token !== 'embedding' &&
        token !== 'embedding-api' &&
        token !== 'embeddings',
    ) ?? undefined
  const preset = getModelProfilePreset(explicitPreset) ?? MODEL_PROFILE_PRESETS[0]
  const rl = readline.createInterface({ input, output })

  try {
    output.write('\nSeren API model connect\n')
    output.write('Available connection targets:\n')
    output.write('  - api\n')
    output.write('  - provider-runtime\n')
    output.write('  - embedding-api\n\n')
    const targetAnswer = (
      await ask(
      rl,
      'Connect target',
      explicitTarget === 'api' || explicitTarget === 'provider-runtime'
        ? explicitTarget
        : normalizedPreset === 'ways'
          ? 'provider-runtime'
          : 'provider-runtime',
      )
    ).toLowerCase()
    if (
      targetAnswer === 'embedding' ||
      targetAnswer === 'embedding-api' ||
      targetAnswer === 'embeddings'
    ) {
      output.write('\n')
      rl.close()
      await embeddingConnectHandler()
      return
    }

    output.write('\nAvailable connection ways:\n')
    output.write('  - api\n')
    output.write('  - provider-runtime\n\n')
    output.write('Available presets:\n')
    for (const item of MODEL_PROFILE_PRESETS) {
      output.write(`  - ${item.value}\n`)
    }
    output.write('\n')

    const connectionModeAnswer = (
      await ask(
      rl,
      'Connection way',
      explicitMode ??
        (targetAnswer === 'api' || targetAnswer === 'provider-runtime'
          ? targetAnswer
          : normalizedPreset === 'ways'
          ? 'provider-runtime'
          : preset.providerKind === 'anthropic-compatible'
            ? 'api'
            : 'provider-runtime'),
      )
    ).toLowerCase()
    const connectionMode: ModelConnectionMode =
      connectionModeAnswer === 'api' ? 'api' : 'provider-runtime'
    const availablePresets = MODEL_PROFILE_PRESETS.filter(item =>
      connectionMode === 'api'
        ? item.providerKind === 'anthropic-compatible' ||
          item.providerKind === 'openai-compatible' ||
          item.providerKind === 'openai-responses'
        : true,
    )

    const chosenPreset =
      getModelProfilePreset(
        await ask(rl, 'Preset', availablePresets.find(item => item.value === preset.value)?.value ?? availablePresets[0]!.value),
      ) ?? preset

    const label = await ask(rl, 'Profile name', chosenPreset.defaultLabel)
    const model = await ask(rl, 'Model name', chosenPreset.defaultModel)
    const baseUrl = await ask(rl, 'API base URL', chosenPreset.defaultBaseUrl)
    const apiKey =
      connectionMode === 'provider-runtime' &&
      chosenPreset.providerKind === 'codex'
        ? ''
        : await ask(rl, 'API key', '')

    const saved = upsertCustomModelProfile({
      label,
      providerKind: chosenPreset.providerKind,
      connectionMode,
      model,
      baseUrl,
      apiKey,
    })

    output.write('\n')
    output.write(`Connected model profile: ${saved.label}\n`)
    output.write(`Provider: ${saved.providerKind}\n`)
    output.write(`Connection way: ${saved.connectionMode}\n`)
    output.write(`Model: ${saved.model}\n`)
    output.write(`Base URL: ${saved.baseUrl}\n`)
    output.write('This profile is now the active API model for Seren.\n')
  } finally {
    rl.close()
  }
}
