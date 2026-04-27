// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

export default {
  type: 'local-jsx',
  name: 'connect',
  description:
    'Alias for /model-connect',
  argumentHint: '[api|provider-runtime|embedding-api|preset]',
  load: () => import('./connect.js'),
} satisfies Command
