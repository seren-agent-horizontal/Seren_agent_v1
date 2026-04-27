#!/usr/bin/env bash
set -euo pipefail

INSTALL_ROOT="${SEREN_SUITE_INSTALL_ROOT:-${HOME}/.local/share/seren-suite}"
SEREN_HOME="${HOME}/.seren"
BIN_PATH="${HOME}/.local/bin/seren-suite"

echo "Checking Seren Suite installation..."

test -f "${INSTALL_ROOT}/apps/seren-framework/dist/cli.mjs"
test -f "${INSTALL_ROOT}/apps/new-seren-wiki-mcp/dist/apps/mcp-server/src/index.js"
test -f "${INSTALL_ROOT}/data/my-wiki/wiki/layers.md"
test -f "${SEREN_HOME}/.seren.json"
test -x "${BIN_PATH}"

grep -q '"new-seren-wiki-mcp"' "${SEREN_HOME}/.seren.json"

echo "OK  seren-framework dist present"
echo "OK  new-seren-wiki-mcp dist present"
echo "OK  seeded wiki present"
echo "OK  user-level Seren MCP config present"
echo "OK  launcher present at ${BIN_PATH}"
