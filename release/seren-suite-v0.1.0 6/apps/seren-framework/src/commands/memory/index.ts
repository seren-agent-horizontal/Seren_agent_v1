// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command } from '../../commands.js'

const memory: Command = {
  type: 'local-jsx',
  name: 'memory',
  description: 'Edit Seren memory files',
  load: () => import('./memory.js'),
}

export default memory


