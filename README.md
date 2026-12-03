# Zen Mode SAT

Bite-size SAT practice with combos, levels and a capybara. Play it at https://soulglider009.github.io/zen-mode/

- `app/` is the whole site: plain HTML, CSS and JavaScript, no build step. The `gh-pages` branch is a copy of this folder.
- `content/*.json` holds the reading and writing questions; `node tools/build.mjs` turns them into `app/js/bank.js`.
- `node tools/audio.mjs` rebuilds the sound files in `app/audio/` from raw takes in `audio-src/` (not kept in the repo).
- `node tools/test-math.mjs` checks every math question generator.

To publish a change: commit it, then run `git subtree push --prefix app origin gh-pages`.
If a sound or music file changed, bump `VERSION` in `app/sw.js` first so phones fetch the new one.
