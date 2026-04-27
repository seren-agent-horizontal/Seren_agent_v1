// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { LayoutNode } from './node.js'
import { createYogaLayoutNode } from './yoga.js'

export function createLayoutNode(): LayoutNode {
  return createYogaLayoutNode()
}

