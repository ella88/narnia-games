# Narnia Games — Repository Rules

## Automatic GitHub Sync
- After completing and verifying any requested changes to this game, always stage all modified game files, commit them with a clear descriptive commit message, and push directly to `origin main` (`git@github.com:ella88/narnia-games.git`).
- Do not wait to be asked before committing and pushing completed updates.

## Architecture Notes
- Pure static HTML5 + Canvas + CSS + ES Modules (`index.html`, `style.css`, `js/*.js`) so it works directly on GitHub Pages (`https://ella88.github.io/narnia-games/`) and locally via `start_game.sh` / `server.rb` with zero build step or external dependencies.
- Keep all asset paths relative (no leading `/` root-absolute paths) so the game works cleanly under the `/narnia-games/` GitHub Pages subpath.
