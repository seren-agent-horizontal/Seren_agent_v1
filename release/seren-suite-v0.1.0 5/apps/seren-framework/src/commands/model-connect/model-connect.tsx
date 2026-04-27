// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import * as React from 'react'
import TextInput from '../../components/TextInput.js'
import { Select } from '../../components/CustomSelect/select.js'
import { Dialog } from '../../components/design-system/Dialog.js'
import { COMMON_HELP_ARGS, COMMON_INFO_ARGS } from '../../constants/xml.js'
import { useTerminalSize } from '../../hooks/useTerminalSize.js'
import { Box, Text } from '../../ink.js'
import { useSetAppState } from '../../state/AppState.js'
import type { LocalJSXCommandCall } from '../../types/command.js'
import { ConnectEmbeddingWizard } from '../embedding-connect/embedding-connect.js'
import {
  type CustomModelProviderKind,
  type ModelConnectionMode,
  toCustomProfileSetting,
  upsertCustomModelProfile,
} from '../../utils/model/customProfiles.js'
import {
  getModelProfilePreset,
  MODEL_PROFILE_PRESETS,
  type ModelProfilePreset,
} from '../../utils/model/profilePresets.js'

type WizardStep =
  | 'target'
  | 'preset'
  | 'label'
  | 'model'
  | 'baseUrl'
  | 'apiKey'
  | 'confirm'

type ConnectTarget = 'api' | 'provider-runtime' | 'embedding-api'

function ConnectModelWizard({
  initialTarget,
  initialPreset,
  initialConnectionMode,
  onDone,
}: {
  initialTarget?: ConnectTarget
  initialPreset?: ModelProfilePreset
  initialConnectionMode?: ModelConnectionMode
  onDone: (result?: string, options?: { display?: 'system' | 'inline' }) => void
}): React.ReactNode {
  const terminalSize = useTerminalSize()
  const setAppState = useSetAppState()
  const [step, setStep] = React.useState<WizardStep>(
    initialTarget && initialTarget !== 'embedding-api'
      ? initialPreset
        ? 'label'
        : 'preset'
      : initialPreset
        ? 'label'
        : initialConnectionMode
          ? 'preset'
          : 'target',
  )
  const [target, setTarget] = React.useState<ConnectTarget | undefined>(
    initialTarget,
  )
  const [cursorOffset, setCursorOffset] = React.useState(0)
  const [providerKind, setProviderKind] = React.useState<CustomModelProviderKind>(
    initialPreset?.providerKind ?? 'codex',
  )
  const [connectionMode, setConnectionMode] = React.useState<ModelConnectionMode>(
    initialConnectionMode ?? 'provider-runtime',
  )
  const [label, setLabel] = React.useState(initialPreset?.defaultLabel ?? '')
  const [model, setModel] = React.useState(initialPreset?.defaultModel ?? '')
  const [baseUrl, setBaseUrl] = React.useState(initialPreset?.defaultBaseUrl ?? '')
  const [apiKey, setApiKey] = React.useState('')
  const availablePresets = React.useMemo(() => {
    if (connectionMode === 'api') {
      return MODEL_PROFILE_PRESETS.filter(
        preset =>
          preset.providerKind === 'anthropic-compatible' ||
          preset.providerKind === 'openai-compatible' ||
          preset.providerKind === 'openai-responses',
      )
    }
    return MODEL_PROFILE_PRESETS
  }, [connectionMode])

  function applyPreset(preset: ModelProfilePreset): void {
    setProviderKind(preset.providerKind)
    setLabel(preset.defaultLabel)
    setModel(preset.defaultModel)
    setBaseUrl(preset.defaultBaseUrl)
    if (!target) {
      setTarget(
        preset.providerKind === 'anthropic-compatible' ? 'api' : 'provider-runtime',
      )
    }
    if (!initialConnectionMode) {
      setConnectionMode(
        preset.providerKind === 'anthropic-compatible' ? 'api' : 'provider-runtime',
      )
    }
    setStep('label')
    setCursorOffset(0)
  }

  function saveProfile(): void {
    const savedProfile = upsertCustomModelProfile({
      label,
      providerKind,
      connectionMode,
      model,
      baseUrl,
      apiKey,
    })
    setAppState(prev => ({
      ...prev,
      mainLoopModel: toCustomProfileSetting(savedProfile.id),
      mainLoopModelForSession: null,
    }))
    onDone(
      `Connected ${savedProfile.label} (${savedProfile.model}) via ${savedProfile.baseUrl}`,
      { display: 'system' },
    )
  }

  const codexRuntimeMode =
    connectionMode === 'provider-runtime' && providerKind === 'codex'

  if (target === 'embedding-api') {
    return <ConnectEmbeddingWizard onDone={onDone} />
  }

  const title = 'Connect Model'
  const subtitle =
    step === 'target'
      ? 'Choose what to connect'
      : step === 'preset'
      ? connectionMode === 'api'
        ? 'Choose the API protocol / endpoint family'
        : 'Choose the built-in provider runtime'
      : step === 'label'
        ? 'Name this model profile'
        : step === 'model'
          ? 'Enter the model name'
          : step === 'baseUrl'
            ? 'Enter the API base URL'
            : step === 'apiKey'
              ? 'Enter the API key'
              : 'Save this model profile'

  if (step === 'target') {
    return (
      <Dialog title={title} subtitle={subtitle} onCancel={() => onDone('Model connect cancelled', { display: 'system' })} color="permission">
        <Box flexDirection="column" gap={1}>
          <Text dimColor>Choose whether you want to connect the main LLM through a generic API, use Seren's provider runtime, or add a dedicated embedding API for seren-wiki-mcp.</Text>
          <Select
            options={[
              {
                label: 'LLM API · generic model/base URL/API key connection',
                value: 'api',
              },
              {
                label: 'LLM provider runtime · session-level provider/model routing',
                value: 'provider-runtime',
              },
              {
                label: 'Embedding API · dedicated embeddings for seren-wiki-mcp',
                value: 'embedding-api',
              },
            ]}
            onChange={value => {
              const chosen = value as ConnectTarget
              setTarget(chosen)
              if (chosen === 'embedding-api') {
                return
              }
              setConnectionMode(chosen)
              setStep('preset')
            }}
          />
        </Box>
      </Dialog>
    )
  }

  if (step === 'preset') {
    return (
      <Dialog title={title} subtitle={subtitle} onCancel={() => onDone('Model connect cancelled', { display: 'system' })} color="permission">
        <Box flexDirection="column" gap={1}>
          <Text dimColor>
            {codexRuntimeMode
              ? 'Choose the built-in Codex runtime for the current session backend. This uses the local Codex CLI session instead of an API key.'
              : connectionMode === 'api'
              ? 'Choose the API shape Seren should use for this profile.'
              : 'Choose the built-in provider runtime for the current session backend.'}
          </Text>
          <Text dimColor>Connection way: {connectionMode}</Text>
          <Select
            options={availablePresets.map(preset => ({
              label: `${preset.label} · ${preset.defaultBaseUrl}`,
              value: preset.value,
            }))}
            onChange={value => {
              const preset = getModelProfilePreset(value)
              if (preset) applyPreset(preset)
            }}
          />
        </Box>
      </Dialog>
    )
  }

  if (step === 'confirm') {
    return (
      <Dialog title={title} subtitle={subtitle} onCancel={() => onDone('Model connect cancelled', { display: 'system' })} color="permission">
        <Box flexDirection="column" gap={1}>
          <Text>Profile: {label}</Text>
          <Text>Provider: {providerKind}</Text>
          <Text>Connection way: {connectionMode}</Text>
          <Text>Model: {model}</Text>
          <Text>Base URL: {baseUrl}</Text>
          <Text dimColor>API key: {apiKey ? 'configured' : 'missing'}</Text>
          <Select
            options={[
              { label: 'Save and activate', value: 'save' },
              { label: 'Back', value: 'back' },
              { label: 'Cancel', value: 'cancel' },
            ]}
            onChange={value => {
              if (value === 'save') {
                saveProfile()
              } else if (value === 'back') {
                setStep('apiKey')
              } else {
                onDone('Model connect cancelled', { display: 'system' })
              }
            }}
          />
        </Box>
      </Dialog>
    )
  }

  const fieldConfig: Record<
    Exclude<WizardStep, 'target' | 'preset' | 'confirm'>,
    {
      value: string
      onChange: (value: string) => void
      onSubmit: () => void
      placeholder: string
      mask?: string
      hint: string
    }
  > = {
    label: {
      value: label,
      onChange: setLabel,
      onSubmit: () => setStep('model'),
      placeholder: 'Codex Production',
      hint: 'A short name shown in the CLI status and model picker.',
    },
    model: {
      value: model,
      onChange: setModel,
      onSubmit: () => setStep('baseUrl'),
      placeholder: 'codex-mini-latest',
      hint: 'Enter the exact model ID exposed by your API provider.',
    },
    baseUrl: {
      value: baseUrl,
      onChange: setBaseUrl,
      onSubmit: () => setStep(codexRuntimeMode ? 'confirm' : 'apiKey'),
      placeholder: 'https://api.openai.com/v1',
      hint: 'Use the provider base URL. Seren uses this to route model requests.',
    },
    apiKey: {
      value: apiKey,
      onChange: setApiKey,
      onSubmit: () => setStep('confirm'),
      placeholder: 'sk-...',
      mask: '*',
      hint: 'The key is stored in Seren config for now so the profile can be activated immediately.',
    },
  }

  const activeField = fieldConfig[step]

  return (
    <Dialog title={title} subtitle={subtitle} onCancel={() => onDone('Model connect cancelled', { display: 'system' })} color="permission">
      <Box flexDirection="column" gap={1}>
        <Text dimColor>{activeField.hint}</Text>
        <TextInput
          value={activeField.value}
          onChange={activeField.onChange}
          onPaste={activeField.onChange}
          onSubmit={activeField.onSubmit}
          focus
          columns={terminalSize.columns}
          placeholder={activeField.placeholder}
          cursorOffset={cursorOffset}
          onChangeCursorOffset={setCursorOffset}
          showCursor
          mask={activeField.mask}
        />
        <Text dimColor>Enter to continue · Esc to cancel</Text>
      </Box>
    </Dialog>
  )
}

export const call: LocalJSXCommandCall = async (onDone, _context, args) => {
  const normalizedArgs = args?.trim().toLowerCase() ?? ''
  const tokens = normalizedArgs.split(/\s+/).filter(Boolean)
  const startsWithWays = tokens[0] === 'ways'
  const initialTarget = tokens.some(
    token =>
      token === 'embedding' ||
      token === 'embedding-api' ||
      token === 'embeddings',
  )
    ? 'embedding-api'
    : (startsWithWays
        ? undefined
        : (tokens.find(
            token => token === 'api' || token === 'provider-runtime',
          ) as ConnectTarget | undefined))
  const initialConnectionMode = startsWithWays
    ? undefined
    : (tokens.find(
        token => token === 'api' || token === 'provider-runtime',
      ) as ModelConnectionMode | undefined)
  const presetArg =
    tokens.find(
      token =>
        token !== 'ways' &&
        token !== 'api' &&
        token !== 'provider-runtime' &&
        token !== 'embedding' &&
        token !== 'embedding-api' &&
        token !== 'embeddings',
    ) ?? undefined

  if (COMMON_HELP_ARGS.includes(normalizedArgs) || COMMON_INFO_ARGS.includes(normalizedArgs)) {
    onDone(
      'Run /model-connect to open the interactive model setup.\nExamples:\n  /model-connect\n  /model-connect api\n  /model-connect provider-runtime\n  /model-connect embedding API\n  /model-connect provider-runtime openai-codex\n  /model-connect api openai-compatible',
      { display: 'system' },
    )
    return
  }

  return (
    <ConnectModelWizard
      onDone={onDone}
      initialTarget={initialTarget}
      initialPreset={getModelProfilePreset(presetArg)}
      initialConnectionMode={initialConnectionMode}
    />
  )
}
