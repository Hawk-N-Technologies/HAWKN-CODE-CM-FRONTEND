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
| `/` | Admin, User | Today: stock per location (live from phase 3) |

## Look

Dark liquid-glass UI: `.glass` panels, `.btn-metal` brushed-steel buttons, `.field` inputs (all in `src/styles/app.css`).
`<Reveal>` blurs sections in on scroll, `<Backdrop>` is the parallax layer, and Lenis gives smooth scrolling.
All motion respects the OS "reduce motion" setting.

## Layout

```
src/
  api/            client.js (all backend calls, CSRF, errors), auth.js
  auth/           AuthProvider (who is signed in), RequireAuth (route guard), roles
  components/     AppShell, Backdrop, Reveal, PageMessage
  constants/      locations
  pages/          one file per screen
  styles/         app.css (theme + glass/metal classes)
```
