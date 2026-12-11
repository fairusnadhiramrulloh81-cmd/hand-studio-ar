# Hand Studio AR

Browser-based hand-tracking AR project built with Vite, Three.js, and MediaPipe Tasks Vision.

## Run locally (macOS, Windows, or Linux)

Requirements: Node.js 22 (or a compatible supported version) and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Camera access requires permission; deployed camera access requires HTTPS.

## Deploy to GitHub Pages

This repository is configured for the GitHub Pages project URL:

`https://USERNAME.github.io/hand-studio-ar/`

1. Create a **public** GitHub repository named `hand-studio-ar`.
2. Push the project files to the repository's `main` branch.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment → Source**, select **GitHub Actions**.
5. The workflow in `.github/workflows/deploy.yml` builds and deploys the site on every push to `main`.
6. When the workflow completes successfully, the site is available at the URL above (replace `USERNAME` with your GitHub username).

The app loads MediaPipe WASM from jsDelivr and the hand-landmarker task model from Google Cloud Storage, so those services must be reachable by the browser.
