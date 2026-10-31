# Fleet Tracker PWA

An offline-first Progressive Web App for small transport businesses to track trips (income), expenses, driver assignments, and monthly cash flow.

- No backend, no accounts, no cloud — all data lives in **IndexedDB** on the user's device
- Works offline after the first load; installable on iPhone via Safari as a home-screen app
- Built with Vite + React 18 + TypeScript + Dexie.js

---

## Features

- **Fleet management** — add vehicles (car/truck) and drivers; track EMI, insurance, and PUC expiry
- **Trip tracking** — record income, received amount, and pending balance per trip; log customer/route/km
- **Expense tracking** — categorised expenses (fuel, toll, salary, EMI, maintenance, …) linked to vehicle or trip
- **Dashboard** — monthly aggregates (income, expenses, net) with alert banners for overdue EMI/insurance
- **Reports** — 6-month bar chart comparing income vs expenses per vehicle
- **Backup / Restore** — export all data as a JSON file; restore from a backup file
- **PWA** — installable, offline-capable, auto-updating service worker

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18 or 20 LTS |
| npm | 9+ (bundled with Node) |

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/<your-username>/fleet-tracker.git
cd fleet-tracker

# 2. Configure (see Environment Variables section below)
cp .env.example .env
# edit .env with your app name etc.

# 3. Install dependencies
npm install

# 4. Start the dev server
npm run dev
# → http://localhost:5173/
```

Open the URL in your browser. Hot-module replacement (HMR) is enabled — changes appear instantly without a full reload.

---

## Environment Variables

Copy `.env.example` to `.env` (gitignored) and customise:

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_APP_NAME` | `Fleet Tracker` | Full app name in the PWA manifest and home-screen splash |
| `VITE_APP_SHORT_NAME` | `Fleet` | Short name shown under the home-screen icon |
| `VITE_APP_DESCRIPTION` | `Trips, expenses and cash flow tracker` | PWA manifest description |
| `VITE_BASE_PATH` | `/` | URL base path. Use `/` for a custom domain or VPS root; use `/repo-name/` for GitHub Pages |
| `VITE_THEME_COLOR` | `#1e40af` | Browser chrome accent colour on Android/Chrome |

> **VITE_ prefix is required.** Only variables prefixed with `VITE_` are exposed to client-side code by Vite.

---

## Available Scripts

```bash
npm run dev        # Dev server with HMR at http://localhost:5173/
npm run build      # Type-check + production build → dist/
npm run preview    # Serve the production build locally for testing
npm run test       # Run unit tests in watch mode
npm run test:run   # Run unit tests once (used in CI)
npm run lint       # Lint with oxlint
```

---

## Project Structure

```
fleet-tracker/
├─ public/              Static assets (icons, apple-touch-icon.png)
├─ src/
│  ├─ main.tsx          Entry point
│  ├─ App.tsx           HashRouter + 5-tab shell
│  ├─ db.ts             Dexie schema (versioned, never edit old versions)
│  ├─ lib/
│  │  ├─ money.ts       formatINR(), pendingAmount() — canonical pending calc
│  │  ├─ dates.ts       ISO date helpers
│  │  ├─ reports.ts     DB aggregate queries (unit-tested)
│  │  ├─ backup.ts      Export / import logic
│  │  ├─ i18n.ts        UI strings
│  │  └─ seed.ts        Dev-only sample data
│  ├─ pages/            One file per screen
│  ├─ components/       Shared UI (TabBar, Card, Toast, …)
│  └─ styles.css        Mobile-first CSS with safe-area and theme vars
├─ .env.example         Template for environment variables
├─ vite.config.ts       Vite + PWA plugin config (reads from .env)
├─ vitest.config.ts     Test config
├─ Dockerfile           Multi-stage build (Node → nginx)
├─ docker-compose.yml   Local container stack
├─ Caddyfile            Caddy reverse-proxy config (VPS deployment)
└─ deploy.sh            One-shot VPS setup script
```

---

## Deploying to GitHub Pages

1. **Set the base path** in `.env` (or as a build arg in GitHub Actions):
   ```
   VITE_BASE_PATH=/your-repo-name/
   ```

2. **Update the workflow** — the GitHub Actions file at `.github/workflows/deploy.yml` is already included. It runs on every push to `main`:
   - Installs deps with `npm ci`
   - Runs unit tests
   - Builds with `npm run build`
   - Deploys the `dist/` folder to GitHub Pages

3. **Enable Pages in repo settings:**
   Repo → Settings → Pages → Source: **GitHub Actions**

4. Your app will be live at `https://<username>.github.io/<repo-name>/`

> If you use a custom domain (e.g. `CNAME`), set `VITE_BASE_PATH=/` instead.

---

## Deploying with Docker + Caddy (VPS)

The repo includes a self-contained Docker + Caddy setup for a Linux VPS.

### Prerequisites on the server
- A Linux VPS (Ubuntu 22.04 recommended)
- A domain pointed at the server's IP
- SSH access as root (or a user with sudo)

### Steps

```bash
# From your local machine — copy files and run the setup script:
DOMAIN=your-domain.com bash deploy.sh

# Or, from the server after cloning the repo:
DOMAIN=your-domain.com bash /opt/fleet-tracker/deploy.sh
```

The script:
1. Installs Docker (if not present)
2. Installs Caddy (if not present)
3. Copies app files to `/opt/fleet-tracker/`
4. Builds the Docker image and starts the container on port 8080
5. Configures Caddy to reverse-proxy HTTPS → container, and auto-obtains a Let's Encrypt TLS certificate
6. Opens firewall ports 80 and 443

After deployment, the app is live at `https://your-domain.com`.

**Useful commands after deploy:**
```bash
docker compose -f /opt/fleet-tracker/docker-compose.yml ps   # container status
docker compose -f /opt/fleet-tracker/docker-compose.yml logs  # container logs
systemctl status caddy                                         # Caddy status
journalctl -u caddy -f                                        # Caddy live logs
```

---

## Installing on iPhone (PWA)

1. Open the app URL **in Safari** (not Chrome or any other browser)
2. Tap the **Share** button (box-with-arrow icon at the bottom of the screen)
3. Scroll down and tap **Add to Home Screen** → **Add**
4. Always open the app by tapping the icon from your Home Screen (not from Safari)

---

## Backup and Restore

Because all data lives on the device, backups are critical.

**Export:**
App → More → Settings → Export Backup → share the `.json` file to WhatsApp, iCloud, Google Drive, etc.

**Import / Restore:**
App → More → Settings → Import / Restore → select the `.json` backup file → confirm (current data is replaced).

**Do not delete the app without taking a backup first.**

---

## Architecture Notes

- **HashRouter** is used (`#/trips`, `#/fleet`, …) so deep links work on static hosting without server-side routing config.
- **Dexie schema versioning** is strict — only ever add a new `db.version(n)` block with an `upgrade()` migration. Never edit or delete an existing version block.
- **Pending amount** is always `income - received - sum(payments)`. The canonical implementation is `src/lib/money.ts:pendingAmount()` — never recompute inline.
- **Soft deletes** — vehicles and drivers use `active: false` to preserve historical reports. Trips and expenses can be hard-deleted behind a confirm dialog.
- **`useLiveQuery`** from `dexie-react-hooks` is used for all reads that need to stay reactive — no one-off reads in components.

---

## Contributing

1. Fork the repo and create a feature branch
2. Keep changes focused; the app has no backend — avoid introducing server-side dependencies
3. Run `npm run test:run` and `npm run build` before opening a PR
4. Follow the Dexie versioning rule above for any DB schema changes

---

## License

MIT
