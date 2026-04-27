// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import * as React from 'react'
import TextInput from '../../components/TextInput.js'
import { Select } from '../../components/CustomSelect/select.js'
import { Dialog } from '../../components/design-system/Dialog.js'
import { COMMON_HELP_ARGS, COMMON_INFO_ARGS } from '../../constants/xml.js'
import { useTerminalSize } from '../../hooks/useTerminalSize.js'
import { Box, Text } from '../../ink.js'
import type { LocalJSXCommandCall } from '../../types/command.js'
import {
  getActiveEmbeddingProfile,
  upsertEmbeddingProfile,
} from '../../utils/model/embeddingProfile.js'

type WizardStep =
  | 'label'
  | 'model'
  | 'baseUrl'
  | 'authMode'
  | 'apiKey'
  | 'apiKeyEnvName'
  | 'confirm'

export function ConnectEmbeddingWizard({
  onDone,
}: {
  onDone: (result?: string, options?: { display?: 'system' | 'inline' }) => void
}): React.ReactNode {
  const terminalSize = useTerminalSize()
  const current = getActiveEmbeddingProfile()
  const [step, setStep] = React.useState<WizardStep>('label')
  const [cursorOffset, setCursorOffset] = React.useState(0)
  const [label, setLabel] = React.useState(
    current?.label ?? 'Default Embedding API',
  )
  const [model, setModel] = React.useState(
    current?.model ?? 'text-embedding-3-small',
  )
  const [baseUrl, setBaseUrl] = React.useState(
    current?.baseUrl ?? 'https://api.openai.com/v1',
  )
  const [apiKey, setApiKey] = React.useState(current?.apiKey ?? '')
  const [apiKeyEnvName, setApiKeyEnvName] = React.useState(
    current?.apiKeyEnvName ?? 'OPENAI_API_KEY',
  )
  const [authMode, setAuthMode] = React.useState<'direct' | 'env'>(
    current?.apiKey ? 'direct' : current?.apiKeyEnvName ? 'env' : 'direct',
  )

  function saveProfile(): void {
    const saved = upsertEmbeddingProfile({
      label,
      model,
      baseUrl,
      apiKey: authMode === 'direct' ? apiKey : undefined,
      apiKeyEnvName: authMode === 'env' ? apiKeyEnvName : undefined,
    })
    onDone(
      `Connected embedding API ${saved.label} (${saved.model}) via ${saved.baseUrl}`,
      { display: 'system' },
    )
  }

  const title = 'Connect Embedding API'
  const subtitle =
    step === 'label'
      ? 'Name this embedding connection'
      : step === 'model'
        ? 'Enter the embedding model name'
      : step === 'baseUrl'
          ? 'Enter the embedding API base URL'
          : step === 'authMode'
            ? 'Choose how Seren should read embedding credentials'
            : step === 'apiKey'
              ? 'Enter the embedding API key'
              : step === 'apiKeyEnvName'
                ? 'Enter the environment variable name for the embedding API key'
            : 'Save this embedding connection'

  if (step === 'authMode') {
    return (
      <Dialog
        title={title}
        subtitle={subtitle}
        onCancel={() =>
          onDone('Embedding connect cancelled', { display: 'system' })
        }
        color="permission"
      >
        <Box flexDirection="column" gap={1}>
          <Text dimColor>
            Choose whether Seren should store the embedding API key directly or
            read it from an environment variable when launching
            `seren-wiki-mcp`.
          </Text>
          <Select
            options={[
              { label: 'Paste API key now', value: 'direct' },
              { label: 'Read from environment variable', value: 'env' },
            ]}
            onChange={value => {
              const nextMode = value as 'direct' | 'env'
              setAuthMode(nextMode)
              setStep(nextMode === 'direct' ? 'apiKey' : 'apiKeyEnvName')
            }}
          />
        </Box>
      </Dialog>
    )
  }

  if (step === 'confirm') {
    return (
      <Dialog
        title={title}
        subtitle={subtitle}
        onCancel={() =>
          onDone('Embedding connect cancelled', { display: 'system' })
        }
        color="permission"
      >
        <Box flexDirection="column" gap={1}>
          <Text>Profile: {label}</Text>
          <Text>Model: {model}</Text>
          <Text>Base URL: {baseUrl}</Text>
          <Text dimColor>
            Auth: {authMode === 'direct'
              ? apiKey
                ? 'direct API key configured'
                : 'direct API key missing'
              : `environment variable ${apiKeyEnvName || 'missing'}`}
          </Text>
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
                onDone('Embedding connect cancelled', { display: 'system' })
              }
            }}
          />
        </Box>
      </Dialog>
    )
  }

  const fieldConfig: Record<
    Exclude<WizardStep, 'confirm'>,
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
      placeholder: 'Default Embedding API',
      hint: 'A short name for the embedding endpoint used by seren-wiki-mcp.',
    },
    model: {
      value: model,
      onChange: setModel,
      onSubmit: () => setStep('baseUrl'),
      placeholder: 'text-embedding-3-small',
      hint: 'Enter the exact embedding model ID exposed by the provider.',
    },
    baseUrl: {
      value: baseUrl,
      onChange: setBaseUrl,
      onSubmit: () => setStep('authMode'),
      placeholder: 'https://api.openai.com/v1',
      hint: 'Use the provider base URL for the embedding endpoint.',
    },
    apiKey: {
      value: apiKey,
      onChange: setApiKey,
      onSubmit: () => setStep('confirm'),
      placeholder: 'sk-...',
      mask: '*',
      hint: 'This key is used only for embeddings. seren-wiki-mcp will prefer it over LLM fingerprinting.',
    },
    apiKeyEnvName: {
      value: apiKeyEnvName,
      onChange: setApiKeyEnvName,
      onSubmit: () => setStep('confirm'),
      placeholder: 'OPENAI_API_KEY',
      hint: 'Seren will read the embedding API key from this environment variable each time it launches seren-wiki-mcp.',
    },
  }

  const activeField = fieldConfig[step]

  return (
    <Dialog
      title={title}
      subtitle={subtitle}
      onCancel={() => onDone('Embedding connect cancelled', { display: 'system' })}
      color="permission"
    >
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
  const normalizedArgs = args?.trim() ?? ''

  if (
    COMMON_HELP_ARGS.includes(normalizedArgs) ||
    COMMON_INFO_ARGS.includes(normalizedArgs)
  ) {
    onDone(
      'Run /embedding-connect or /connect embedding API to configure a dedicated embedding API for seren-wiki-mcp.',
      { display: 'system' },
    )
    return
  }

  return <ConnectEmbeddingWizard onDone={onDone} />
}
