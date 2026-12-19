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
| `/` (**Today** button, always at the top) | Admin, User | Each section's stock on a day (today by default), the total of all three, and that day's entries |
| `/yard` | Admin, User | **Yard Husk Stock**: Opening · In (purchase) · Out (bags, avg wt, kg) · Closing, one row per day |
| `/milling` | Admin, User | **New Milling Husk Stock** (qtl): Opening · Thick · Thin · Total (thick + thin) · Out (total) · Closing |
| `/loading` | Admin, User | **Husk Loading Area**: Opening · In (= Yard Out + New Milling Out, automatic) · Consumption · Closing. Its entries list also shows those Yard / New Milling Out entries as "Auto In" |
| `/yard/new`, `/milling/new`, `/loading/new` (`?date=`) | Admin, User | Entry page per section, with buttons to switch section |
| `/entries/:id/edit` | Admin, User | Edit an entry (only changed fields are sent). Entry types from before P8: date and note only |
| `/report` | Admin, User | Closing stock of the chosen sections (one, two or all three) and their exact sum |
| `/report/consumption` | Admin, User | Husk Loading Area consumption per day, the total for the dates, and the consumption entries |
| `/users` | Admin | Add users, reset passwords, switch Admin/User, deactivate (never delete) |

**Navigation (P10):** a glass sidebar on the left from 1024 px wide (Today, the three sections, Report, Users,
then the user name and Log out). The lit item slides to the page you open. Under 1440 px it shows icons only
(names on hover), so the wide tables keep their room; the arrow button switches between icons and full names,
and the choice is kept in that browser. Phones and tablets: a top bar with Today and a menu button that slides
the same sidebar in from the left (closes on a link, Back, Escape or a tap outside).

Old addresses (`/bought-out`, `/milling-unit`, `/master`, `/ledger`, `/today`, `/entries/new?location=`) lead to the new pages.

**Calendar:** every section page and the Report have **From (optional)** and **To**, kept in the address
(`?from=&to=`). Only To = the 1st of that month to To (To = 10 Dec → 1–10 Dec). Nothing = this month so far.

**Weights:** Yard, New Milling Out and Consumption take kg **or** qtl (switch next to the field). The number is sent as typed
and the server turns qtl into kg exactly (10.8 qtl = 1080 kg). Flipping the switch moves the decimal point of the typed text,
never through floating-point maths. Thick / thin husk: bags + loose qtl + B.No; the qtl shown while typing uses the server's
bag weight (`HL_MILL_BAG_QTL`, from `/api/v1/config`).

**Download Excel** (section pages and Report) saves `HuskLedger_<from>_to_<to>.xlsx` for the dates shown:
the three section sheets, Report, Loading Consumption and all entries.

## Look

Dark liquid-glass UI: `.glass` panels, `.btn-metal` brushed-steel buttons, `.field` inputs (all in `src/styles/app.css`).
`<Reveal>` blurs sections in as they scroll into view: the only animation. `<Backdrop>` is a static glow behind the glass; scrolling is the browser's own.
All motion respects the OS "reduce motion" setting.

## Layout

```
src/
  api/            client.js (all backend calls, CSRF, errors), auth.js, stock.js, users.js
  auth/           AuthProvider (who is signed in), RequireAuth (route guard), roles
  components/     AppShell (sidebar / phone menu), NavIcon, Backdrop, Reveal, PageMessage, DateRange, ReportTabs, EntryForm, EntriesTable
  constants/      locations (entry locations + the 3 sections; keys match the backend)
  lib/            format.js (dates, kg/qtl, exact decimal shift), entryForm.js (form <-> API), useLoad.js (data loading),
                  useRange.js (From/To in the address), useToday.js (date that follows the clock),
                  useMediaQuery.js (screen-width switch for the sidebar)
  pages/          one file per screen
  styles/         app.css (theme + glass/metal classes)
```

## Deployment

Build with `npm ci && npm run build` and serve `dist/` with nginx: see `deploy/nginx.conf.example`
(same address for the app and `/api`, `/admin`, `/static`, which go to the HuskLedger backend on port 8020).
Full steps: `docs/DEPLOYMENT.md` in the backend repo's `HuskLedger/` folder.
