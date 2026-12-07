# GitHub Pages & Repository Setup

1. Create a new GitHub repository named `apex-forge-hypercar-test-lab`.
2. Push this project directory to the `main` branch (do not commit `node_modules`).
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` workflow runs `npm ci && npm run build` and deploys `dist/` automatically.
5. `vite.config.js` is pre-configured with `base: './'` so all asset paths resolve cleanly under `https://<username>.github.io/apex-forge-hypercar-test-lab/`.
