#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
INSTALL_ROOT="${SEREN_SUITE_INSTALL_ROOT:-${HOME}/.local/share/seren-suite}"
SEREN_HOME="${HOME}/.seren"
BIN_PATH="${HOME}/.local/bin/seren-suite"

echo "Removing Seren Suite..."
rm -rf "${INSTALL_ROOT}"
rm -f "${BIN_PATH}"
node "${PACKAGE_ROOT}/scripts/cleanup-seren.mjs" "${SEREN_HOME}"

echo "Removed install root: ${INSTALL_ROOT}"
echo "Removed launcher: ${BIN_PATH}"
echo "Updated Seren config: ${SEREN_HOME}/.seren.json"
