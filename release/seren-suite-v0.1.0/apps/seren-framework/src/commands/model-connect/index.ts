// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

export default {
  type: 'local-jsx',
  name: 'model-connect',
  description:
    'Connect a Seren LLM profile or a dedicated embedding API for seren-wiki-mcp',
  argumentHint: '[api|provider-runtime|embedding-api|preset]',
  load: () => import('./model-connect.js'),
} satisfies Command
