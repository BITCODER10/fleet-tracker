# Fleet Tracker PWA

An offline-first Progressive Web App for small transport businesses to track trips (income), expenses, driver assignments, and monthly cash flow.

- No backend, no accounts, no cloud — all data lives in **IndexedDB** on the user's device
- Works offline after the first load; installable on **iOS (Safari)** and **Android (Chrome)** as a home-screen app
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

## Screenshots

### Main Tabs

| Home (Dashboard) | Trips | Expenses |
|:---:|:---:|:---:|
| ![Home Dashboard](docs/screenshots/01-home.png) | ![Trips](docs/screenshots/02-trips.png) | ![Expenses](docs/screenshots/03-expenses.png) |

| Fleet | More |
|:---:|:---:|
| ![Fleet](docs/screenshots/04-fleet.png) | ![More](docs/screenshots/05-more.png) |

### Reports, Backup & Settings

| Reports | Backup & Restore | Settings |
|:---:|:---:|:---:|
| ![Reports](docs/screenshots/06-reports.png) | ![Backup & Restore](docs/screenshots/07-backup.png) | ![Settings](docs/screenshots/08-settings.png) |

---

## Application & Data Flow

### Navigation & Screen Flow

```mermaid
flowchart TD
    TabBar["Bottom TabBar (HashRouter)"]
    TabBar --> Home["Home / Dashboard (#/)"]
    TabBar --> Trips["Trips (#/trips)"]
    TabBar --> Expenses["Expenses (#/expenses)"]
    TabBar --> Fleet["Fleet (#/fleet)"]
    TabBar --> More["More (#/more)"]

    Trips --> TripNew["Add Trip (#/trips/new)"]
    Trips --> TripDetail["Trip Detail (#/trips/:id)"]
    TripDetail --> TripEdit["Edit Trip (#/trips/:id/edit)"]

    Expenses --> ExpenseNew["Add Expense (#/expenses/new)"]
    Expenses --> ExpenseEdit["Edit Expense (#/expenses/:id/edit)"]

    Fleet --> VehicleNew["Add Vehicle (#/fleet/vehicles/new)"]
    Fleet --> VehicleDetail["Vehicle Detail (#/fleet/vehicles/:id)"]
    VehicleDetail --> VehicleEdit["Edit Vehicle (#/fleet/vehicles/:id/edit)"]
    Fleet --> DriverNew["Add Driver (#/fleet/drivers/new)"]
    Fleet --> DriverDetail["Driver Detail (#/fleet/drivers/:id)"]
    DriverDetail --> DriverEdit["Edit Driver (#/fleet/drivers/:id/edit)"]
    Fleet --> AssignDriver["Assign Driver (#/fleet/assign)"]

    More --> Reports["Reports (#/more/reports, lazy-loaded)"]
    More --> Backup["Backup & Restore (#/more/backup)"]
    More --> Settings["Settings (#/more/settings)"]
```

### Offline-First Data & Cash-Flow Architecture

```mermaid
flowchart LR
    UI["React Pages & Forms"] -->|Writes / Mutations| Dexie["Dexie.js (IndexedDB: fleet)"]
    Dexie -->|useLiveQuery reactive reads| UI
    Dexie -->|Monthly & 6-month aggregates| Reports["reports.ts + Chart.js"]
    Dexie -->|pendingAmount calc| Money["money.ts"]
    Dexie <-->|JSON Export / Restore| Backup["backup.ts"]
    SW["Service Worker (vite-plugin-pwa)"] -->|Offline Asset Cache| UI
```

### IndexedDB Schema (`FleetDB`)

```mermaid
erDiagram
    VEHICLE ||--o{ ASSIGNMENT : "assigned via"
    DRIVER ||--o{ ASSIGNMENT : "drives in"
    VEHICLE ||--o{ TRIP : "performs"
    DRIVER ||--o{ TRIP : "operates"
    TRIP ||--o{ PAYMENT : "receives"
    VEHICLE ||--o{ EXPENSE : "incurs"
    TRIP ||--o{ EXPENSE : "incurs"

    VEHICLE {
        number id PK
        string name
        string regNumber
        string type "car | truck"
        number emiAmount
        number emiDueDay
        string insuranceExpiry
        string pucExpiry
        boolean active
    }
    DRIVER {
        number id PK
        string name
        string phone
        number monthlySalary
        boolean active
    }
    ASSIGNMENT {
        number id PK
        number vehicleId FK
        number driverId FK
        string from
        string to
    }
    TRIP {
        number id PK
        string date
        number vehicleId FK
        number driverId FK
        string customer
        number income
        number received
    }
    PAYMENT {
        number id PK
        number tripId FK
        string date
        number amount
        string mode "cash | upi | bank | other"
    }
    EXPENSE {
        number id PK
        string date
        number vehicleId FK
        number tripId FK
        string category
        number amount
    }
```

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

## Installing the App (PWA)

This app is a **Progressive Web App (PWA)** — no App Store needed. Install it directly from the browser and it works exactly like a native app, offline included.

---

### iOS (iPhone / iPad) — Safari required

> Chrome, Firefox, and other browsers on iOS **cannot** install PWAs. You must use Safari.

1. Open the app URL in **Safari**
2. Tap the **Share** button — the box-with-arrow icon at the bottom of the screen
3. Scroll down in the share sheet and tap **Add to Home Screen**
4. Edit the name if you like, then tap **Add** (top-right)
5. The app icon appears on your Home Screen — always open it from there, not from Safari

**After install:**
- The app works fully offline
- It opens full-screen with no browser address bar
- Updates download automatically in the background; the new version loads on your next open

> **iOS 16.4+ required** for full PWA support (offline, standalone mode, background sync).

---

### Android — Chrome recommended

> Chrome gives the best experience. Firefox and Samsung Internet also support PWA install but the steps may vary slightly.

**Using Chrome:**

1. Open the app URL in **Chrome**
2. Tap the **three-dot menu** (top-right corner)
3. Tap **Add to Home screen** (or **Install app** if Chrome shows a banner automatically)
4. Confirm by tapping **Add** / **Install** in the dialog that appears
5. The app icon is added to your Home Screen and app drawer

**If you see an install banner at the bottom of Chrome:**
- Tap **Install** directly on the banner — no menu needed

**Using Samsung Internet:**

1. Open the app URL
2. Tap the **menu icon** (three horizontal lines, bottom-right)
3. Tap **Add page to** → **Home screen**
4. Tap **Add**

**After install on Android:**
- The app opens without any browser chrome (full-screen)
- Works offline after the first load
- Chrome will notify you when a new version is available

---

### Checking if the PWA is installed correctly

Open the installed app from your Home Screen. You should see:
- No browser address bar or navigation buttons
- The app loads instantly, even in airplane mode (after first use)
- On Android: the splash screen uses the theme colour and your chosen app icon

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
