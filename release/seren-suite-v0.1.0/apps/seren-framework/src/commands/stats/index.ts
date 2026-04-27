// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

const stats = {
  type: 'local-jsx',
  name: 'stats',
  description: 'Show your Seren usage statistics and activity',
  load: () => import('./stats.js'),
} satisfies Command

export default stats


