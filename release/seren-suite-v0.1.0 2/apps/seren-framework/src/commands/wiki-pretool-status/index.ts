// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

export default {
  type: 'local',
  name: 'wiki-pretool-status',
  description:
    'Show the latest automatic new-seren-wiki-mcp pretool run for this Seren session',
  immediate: true,
  supportsNonInteractive: true,
  load: () => import('./wiki-pretool-status.js'),
} satisfies Command
