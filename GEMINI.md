# Narnia Games — Repository Rules

## Security — Never Upload Secrets to GitHub
- **NEVER commit or push any token, API key, secret key, private key, password, or credential to GitHub.**
- Before every commit and push, scan all staged changes (`git diff --cached`) for tokens, keys, or passwords; if any are found, explicitly remove them and keep secret files ignored in `.gitignore`.

## Automatic GitHub Sync
- After completing and verifying any requested changes to this game (and confirming zero secrets in the diff), always stage all modified game files, commit them with a clear descriptive commit message, and push directly to `origin main` (`git@github.com:ella88/narnia-games.git`).
- Do not wait to be asked before committing and pushing completed updates.

## Architecture Notes
- Pure static HTML5 + Canvas + CSS + ES Modules (`index.html`, `style.css`, `js/*.js`) so it works directly on GitHub Pages (`https://ella88.github.io/narnia-games/`) and locally via `start_game.sh` / `server.rb` with zero build step or external dependencies.
- Keep all asset paths relative (no leading `/` root-absolute paths) so the game works cleanly under the `/narnia-games/` GitHub Pages subpath.
- **Preserve Player Saves Across Every Update**: NEVER rename `SAVE_KEY` (`narnia_dragon_quest_v3`) or break backward compatibility with existing `localStorage` saves. Whenever adding new state fields, always provide safe defaults and forward-migration inside `applySaveData()` / `loadGame()` so the player never loses progress after an update.
