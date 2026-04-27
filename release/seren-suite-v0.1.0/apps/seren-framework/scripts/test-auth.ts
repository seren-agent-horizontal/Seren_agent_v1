// scripts/test-auth.ts
// Quick smoke test that the configured API key can reach the configured provider
// Usage: bun scripts/test-auth.ts

import Anthropic from '@anthropic-ai/sdk'
import {
  DEFAULT_MINIMAX_MODEL,
  getAnthropicCompatibleAuthToken,
  getAnthropicCompatibleBaseUrl,
  getAnthropicCompatibleModel,
  isMiniMaxProviderEnabled,
} from '../src/utils/anthropicCompat.js'

async function main() {
  try {
    const isMiniMax = isMiniMaxProviderEnabled()
    const providerName = isMiniMax ? 'MiniMax' : 'Anthropic'
    const client = new Anthropic({
      apiKey: isMiniMax ? undefined : process.env.ANTHROPIC_API_KEY,
      authToken: getAnthropicCompatibleAuthToken(process.env),
      baseURL: getAnthropicCompatibleBaseUrl(process.env),
    })

    const msg = await client.messages.create({
      model:
        getAnthropicCompatibleModel(process.env) ||
        process.env.ANTHROPIC_MODEL ||
        DEFAULT_MINIMAX_MODEL,
      max_tokens: 50,
      messages: [{ role: 'user', content: 'Say "hello" and nothing else.' }],
    })
    console.log(`✅ ${providerName} API connection successful!`)
    const textBlock = msg.content.find(block => block.type === 'text')
    console.log('Response:', textBlock?.type === 'text' ? textBlock.text : msg.content[0])
  } catch (err: any) {
    console.error('❌ API connection failed:', err.message)
    process.exit(1)
  }
}

main()
