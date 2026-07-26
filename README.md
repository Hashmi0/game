# Bubble Reef

Bubble Reef is an original endless bubble-shooting game built with Phaser,
TypeScript, and Vite. It is designed for touch screens as well as desktop
browsers and runs entirely on the client.

## Play locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Controls

- Touch or mouse: hold and drag to aim, release to shoot
- Left/Right arrows: adjust aim
- Space: shoot
- Escape: pause

Match at least three bubbles of the same color. Bubbles disconnected from
the ceiling fall for bonus points. Shots that do not make a match consume a
current; when all currents are lost, a new row enters the reef.

## Production build

```bash
npm run build
npm run preview
```

The generated static site is written to `dist/`.

## GitHub Pages

The included workflow deploys the game whenever `main` is pushed.

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to `main` or run the workflow manually.

Vite uses relative asset paths, so the build works both at a repository Pages
URL and at a custom domain.
