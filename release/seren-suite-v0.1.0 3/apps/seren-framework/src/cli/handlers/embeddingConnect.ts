// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { upsertEmbeddingProfile } from '../../utils/model/embeddingProfile.js'

function ensureInteractiveTerminal(): void {
  if (!input.isTTY || !output.isTTY) {
    throw new Error('embedding-connect requires an interactive terminal')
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

export async function embeddingConnectHandler(): Promise<void> {
  ensureInteractiveTerminal()
  const rl = readline.createInterface({ input, output })

  try {
    output.write('\nSeren embedding API connect\n')
    output.write('This config is used by seren-wiki-mcp when it needs a dedicated embedding endpoint.\n\n')

    const label = await ask(rl, 'Embedding profile name', 'Default Embedding API')
    const model = await ask(rl, 'Embedding model', 'text-embedding-3-small')
    const baseUrl = await ask(rl, 'Embedding API base URL', 'https://api.openai.com/v1')
    const authModeAnswer = await ask(
      rl,
      'Auth source (direct/env)',
      'direct',
    )
    const authMode = authModeAnswer.trim().toLowerCase() === 'env' ? 'env' : 'direct'
    const apiKey =
      authMode === 'direct' ? await ask(rl, 'Embedding API key', '') : ''
    const apiKeyEnvName =
      authMode === 'env'
        ? await ask(rl, 'Embedding API key environment variable', 'OPENAI_API_KEY')
        : ''

    const saved = upsertEmbeddingProfile({
      label,
      model,
      baseUrl,
      apiKey: authMode === 'direct' ? apiKey : undefined,
      apiKeyEnvName: authMode === 'env' ? apiKeyEnvName : undefined,
    })

    output.write('\n')
    output.write(`Connected embedding profile: ${saved.label}\n`)
    output.write(`Model: ${saved.model}\n`)
    output.write(`Base URL: ${saved.baseUrl}\n`)
    output.write(
      `Auth: ${saved.apiKeyEnvName ? `env ${saved.apiKeyEnvName}` : saved.apiKey ? 'direct API key' : 'none'}\n`,
    )
    output.write('seren-wiki-mcp will now prefer this embedding API over LLM fingerprinting.\n')
  } finally {
    rl.close()
  }
}
