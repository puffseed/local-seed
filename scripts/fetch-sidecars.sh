#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
BIN_DIR="apps/src-tauri/binaries"
mkdir -p "$BIN_DIR"
TRIPLE="$(rustc -vV | awk '/^host:/ {print $2}')"
EXT=""
case "$TRIPLE" in *windows*) EXT=".exe" ;; esac
for n in llama-server whisper-server sd piper; do
  target="$BIN_DIR/${n}-${TRIPLE}${EXT}"
  if [[ -f "$target" ]]; then
    echo "· 已存在：$target"
    continue
  fi
  printf '#!/usr/bin/env sh\n# PLACEHOLDER\necho "LocalSeed sidecar placeholder: %s" >&2\nexit 78\n' "$n" >"$target"
  chmod +x "$target"
  echo "✓ 生成占位：$target"
done
