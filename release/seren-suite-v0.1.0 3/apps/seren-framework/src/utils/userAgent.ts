// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * User-Agent string helpers.
 *
 * Kept dependency-free so SDK-bundled code (bridge, cli/transports) can
 * import without pulling in auth.ts and its transitive dependency tree.
 */

export function getSerenCodeUserAgent(): string {
  return `seren-code/${MACRO.VERSION}`
}

