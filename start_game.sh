#!/bin/bash
# Launch Narnia Treasure Hunt on http://localhost:8080
cd "$(dirname "$0")"
echo "🦁 Starting Narnia Treasure Hunt at http://localhost:8080 ..."
echo "Press Ctrl+C to stop the game server."
/usr/bin/ruby server.rb 8080
