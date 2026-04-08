# dog-fight

Short roguelite: hatch a random dog from the [Dog CEO API](https://dog.ceo/dog-api/), battle through floors, and teach new moves.

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## GitHub Pages

This repo includes a workflow ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)) that builds with `VITE_BASE="/<repository-name>/"` so assets load on a project site.

1. Push the default branch as **`main`** (or edit the workflow to match your branch name).
2. In the repo on GitHub: **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. After the workflow runs, the site is at **`https://<user>.github.io/<repo>/`** (replace with your username and repository name).

**User or organization site** (`<user>.github.io` repo served from the site root): set `VITE_BASE` to `/` for that build (for example change or remove the `VITE_BASE` line in the workflow for that repository).

**Preview a production build locally** with the same base as GitHub (repository name must match `package.json` `"name"` or your real repo name):

```bash
VITE_BASE=/dog-fight/ npm run build
VITE_BASE=/dog-fight/ npm run preview
```
