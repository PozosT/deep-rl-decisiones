#!/usr/bin/env bash
# Copia en app/pyodide/ los archivos de Python para el navegador (13 MB, no se versionan).
set -euo pipefail
version="314.0.8"
aqui="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
(cd "$tmp" && npm pack --silent "pyodide@$version" >/dev/null && tar -xzf pyodide-*.tgz)
mkdir -p "$aqui/pyodide"
for f in pyodide.mjs pyodide.asm.mjs pyodide.asm.wasm python_stdlib.zip pyodide-lock.json; do
  cp "$tmp/package/$f" "$aqui/pyodide/"
done
echo "Pyodide $version instalado en app/pyodide/"
