#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DEFAULT_INSTALL_ROOT="${HOME}/.local/share/seren-suite"
INSTALL_ROOT="${SEREN_SUITE_INSTALL_ROOT:-$DEFAULT_INSTALL_ROOT}"
SEREN_HOME="${HOME}/.seren"
BIN_DIR="${HOME}/.local/bin"

OS_NAME="${1:-unix}"
ARCH="$(uname -m)"

echo "Installing Seren Suite for ${OS_NAME} (${ARCH})"

command -v node >/dev/null 2>&1 || {
  echo "Missing dependency: node"
  exit 1
}
command -v npm >/dev/null 2>&1 || {
  echo "Missing dependency: npm"
  exit 1
}
command -v bun >/dev/null 2>&1 || {
  echo "Missing dependency: bun"
  exit 1
}

mkdir -p "$(dirname "$INSTALL_ROOT")"
rm -rf "$INSTALL_ROOT"
mkdir -p "$INSTALL_ROOT"

rsync -a --delete \
  --exclude '.DS_Store' \
  "${PACKAGE_ROOT}/apps/" \
  "${INSTALL_ROOT}/apps/"
rsync -a --delete \
  --exclude '.DS_Store' \
  "${PACKAGE_ROOT}/data/" \
  "${INSTALL_ROOT}/data/"
rsync -a --delete \
  "${PACKAGE_ROOT}/config/" \
  "${INSTALL_ROOT}/config/"
rsync -a --delete \
  "${PACKAGE_ROOT}/docs/" \
  "${INSTALL_ROOT}/docs/"
rsync -a --delete \
  "${PACKAGE_ROOT}/README.md" \
  "${INSTALL_ROOT}/README.md"

pushd "${INSTALL_ROOT}/apps/new-seren-wiki-mcp" >/dev/null
npm install --omit=dev
popd >/dev/null

pushd "${INSTALL_ROOT}/apps/seren-framework" >/dev/null
bun install
popd >/dev/null

node "${PACKAGE_ROOT}/scripts/configure-seren.mjs" "$INSTALL_ROOT" "$SEREN_HOME"

mkdir -p "$BIN_DIR"
cat > "${BIN_DIR}/seren-suite" <<EOF
#!/usr/bin/env bash
set -euo pipefail
exec bun "${INSTALL_ROOT}/apps/seren-framework/dist/cli.mjs" "\$@"
EOF
chmod +x "${BIN_DIR}/seren-suite"

echo
echo "Installed to: ${INSTALL_ROOT}"
echo "Launcher: ${BIN_DIR}/seren-suite"
echo "Seren config: ${SEREN_HOME}/.seren.json"
