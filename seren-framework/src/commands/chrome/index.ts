// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { getIsNonInteractiveSession } from '../../bootstrap/state.js'
import type { Command } from '../../commands.js'

const command: Command = {
  name: 'chrome',
  description: 'Seren in Chrome (Beta) settings',
  availability: ['seren-ai'],
  isEnabled: () => !getIsNonInteractiveSession(),
  type: 'local-jsx',
  load: () => import('./chrome.js'),
}

export default command


