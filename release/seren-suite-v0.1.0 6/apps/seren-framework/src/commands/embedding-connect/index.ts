// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

export default {
  type: 'local-jsx',
  name: 'embedding-connect',
  description:
    'Connect a dedicated embedding API for seren-wiki-mcp retrieval',
  argumentHint: '',
  load: () => import('./embedding-connect.js'),
} satisfies Command
