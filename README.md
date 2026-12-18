# Aetheria Online

A small 3D MMORPG starter built with **JavaScript**, **WebGL** and **Three.js**.
It is made for two new game developers who work together with Freebuff and Git.

The in-game **Dev Guide** (press `H`) has the full team handbook: Git steps, Freebuff
collaboration, branches, merge conflicts and tips.

## Quick start

Use Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

```bash
npm run build     # check that the project builds before you push
npm run preview   # test the built version
```

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Move |
| `Shift` | Sprint |
| `Space` | Jump |
| Drag with mouse or finger | Look around |
| Mouse wheel | Zoom |
| `H` | Open or close the Dev Guide |
| `Esc` | Close the Dev Guide |

## The Git loop for two people

Pull before you start. Commit small changes. Push at the end. Your teammate pulls.

```bash
# Start of every session
git pull

# Make a small change and test it, then:
git status
git add .
git commit -m "Add runestone glow"
git push
```

The other person runs:

```bash
git pull
```

If `git push` is rejected, your teammate pushed first. Run `git pull`, fix any conflict,
then `git push` again.

## Connect to GitHub (one time)

Create an empty repository on GitHub, then connect it in Freebuff Desktop under
**Settings → Connections → GitHub** (or the GitHub button in a Cloud project). Grant the
Freebuff hub app **read and write** access.

If this folder is not a Git repository yet:

```bash
git init
git add .
git commit -m "Initial commit: Aetheria Online starter"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Your teammate joins with:

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
npm run dev
```

## Collaborate in Freebuff Cloud

1. Open the project in the browser workspace on freebuff.com.
2. Click **Members** (next to **Publish**), or use the project menu → **Share**.
3. Enter your teammate's Freebuff email and click **Invite**.
4. They check their inbox, including the Promotions tab and spam.

Each person uses their own Freebuff account, session and freebucks. Only access is
shared. Each Cloud chat keeps its own copy of the files, so commit and push when a
change must be shared, and pull on the other side.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Page shell, HUD, welcome screen and the Dev Guide content. |
| `src/style.css` | Styles for the HUD, menus and the Dev Guide. |
| `src/main.js` | Game loop, input, camera, quests and UI wiring. |
| `src/ui.js` | HUD, guide tabs, copy buttons and toasts. |
| `src/game/world.js` | Terrain, water, sky, lights, trees, gate and runestones. |
| `src/game/player.js` | Player model, movement, jump and walk animation. |

## Team habits that work

- Pull first, every session.
- One owner per file at a time.
- Commit small and write clear messages.
- Run `npm run build` before you push.
- Push at the end of every session.
- Never commit secrets. `.gitignore` hides `node_modules`, `dist`, `.env` and `.freebuff`.
- Never use `git push --force` without agreement.

## Next steps toward a real MMO

This starter is one player on one screen. Natural next steps: accounts and login, a
WebSocket server for shared presence, chat, combat and loot, a database, then deploy.
Pick one step at a time.
