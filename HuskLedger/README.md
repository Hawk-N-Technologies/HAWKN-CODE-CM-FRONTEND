# HuskLedger: Frontend

React + Vite web app for daily husk stock data entry.

It runs on its own (port **5190**) and shares no code or settings with HawkN OS, set up the same way as `AMPL_Packing_POC/`.
It talks only to the HuskLedger backend through `/api/v1` on the same address (session cookies).
The backend is `HuskLedger/` in the HAWKN-CODE-CM-BACKEND repo (port 8020).

## First-time setup

Run from inside `HuskLedger/`. The backend must be running on port 8020.

```bash
npm install
npm run dev          # http://localhost:5190
```

## Commands

```bash
npm run dev          # development server
npm run build        # production build into dist/
npm run preview      # serve the build locally
npm run lint         # code checks
```

## Settings (`.env`, optional)

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `5190` | Dev server port |
| `VITE_API_PROXY_TARGET` | `http://localhost:8020` | Where the backend runs (development only) |

The production build needs no settings: it always calls `/api/v1` on its own address.

## Screens

| Route | Who | What |
| --- | --- | --- |
| `/login` | Everyone | Sign in |
| `/` | Admin, User | Today: closing stock per location (any past date), total closing, and that day's entries |
| `/entries/new?location=YARD&date=` | Admin, User | New entry. Yard / Loading: bags + kg. Thick / Thin husk: bags + loose qtl + batch no. (qtl shown live) |
| `/ledger?month=2026-12&view=YARD` | Admin, User | One row per day (opening / in / out / closing) per location, or `view=MASTER` for the master report, plus the month's entries |
| `/entries/:id/edit` | Admin | Edit an entry (only changed fields are sent). Admins can also delete from any entries list |
| `/users` | Admin | Add users, reset passwords, switch Admin/User, deactivate (never delete) |

**Download Excel** (Ledger page) saves `HuskLedger_YYYY-MM.xlsx` for the chosen month: Master, one sheet per location, and all entries.

Milling locations show **qtl**; Yard and Loading Point show **kg** (as in the Excel sheets). The server does every calculation;
the qtl shown while typing uses the server's bag weight (`HL_MILL_BAG_QTL`, from `/api/v1/config`).

## Look

Dark liquid-glass UI: `.glass` panels, `.btn-metal` brushed-steel buttons, `.field` inputs (all in `src/styles/app.css`).
`<Reveal>` blurs sections in as they scroll into view: the only animation. `<Backdrop>` is a static glow behind the glass; scrolling is the browser's own.
All motion respects the OS "reduce motion" setting.

## Layout

```
src/
  api/            client.js (all backend calls, CSRF, errors), auth.js, stock.js, users.js
  auth/           AuthProvider (who is signed in), RequireAuth (route guard), roles
  components/     AppShell, Backdrop, Reveal, PageMessage, EntryForm, EntriesTable
  constants/      locations (keys match the backend)
  lib/            format.js (dates, kg/qtl), entryForm.js (form <-> API), useLoad.js (data loading), useToday.js (date that follows the clock)
  pages/          one file per screen
  styles/         app.css (theme + glass/metal classes)
```

## Deployment

Build with `npm ci && npm run build` and serve `dist/` with nginx: see `deploy/nginx.conf.example`
(same address for the app and `/api`, `/admin`, `/static`, which go to the HuskLedger backend on port 8020).
Full steps: `docs/DEPLOYMENT.md` in the backend repo's `HuskLedger/` folder.
