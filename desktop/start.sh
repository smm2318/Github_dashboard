#!/bin/sh
set -eu
cd "$(dirname "$0")"

case "$(uname -s):$(uname -m)" in
  Darwin:arm64) node=runtime/node-arm64 ;;
  Darwin:x86_64) node=runtime/node-x64 ;;
  Linux:x86_64) node=runtime/node ;;
  *) printf '%s\n' 'This Mergepoint download does not support this platform.' >&2; exit 1 ;;
esac

exec "$node" desktop/start.js "$@"
