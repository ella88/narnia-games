#!/bin/bash
# Launch Narnia Treasure Hunt on http://localhost:8080
cd "$(dirname "$0")"
PORT="${1:-8080}"
echo "🦁 Starting Narnia Treasure Hunt at http://localhost:$PORT ..."
echo "Press Ctrl+C to stop the game server."
if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT"
elif [ -x /usr/bin/ruby ]; then
  exec /usr/bin/ruby server.rb "$PORT"
else
  echo "Error: Neither python3 nor ruby was found." >&2
  exit 1
fi
