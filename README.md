# Hotel Dispatch System

A high-density dispatch dashboard for hotel service operations. Desk staff triage
incoming guest requests, batch them into multi-stop trips, and assign those trips
to runners — with the server roster pinned on screen so their status is always
visible.

## Features

- **Requests queue** — live countdown per request, floor filters, grid/list views,
  and multi-axis filtering (priority, status, type, waiting time). Clicking the
  *Critical* stat card toggles the critical filter.
- **Trip building** — drag requests onto a trip, reorder stops, optimise, assign.
- **Servers rail** — always-visible roster with live status and proximity-based
  request suggestions.
- **Responsive** — a purple side rail on desktop, a bottom tab bar below `lg`.
- **Light & dark themes** — persisted to `localStorage`, WCAG AA verified.

## Tech

React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · Motion · Flaticon UIcons

Colour is driven by Material 3 design tokens defined in `src/index.css`; every
surface reads from those tokens rather than hard-coded values, which is what makes
the theme switch work. Iconography is centralised in `src/icons.tsx` — sizes,
category glyphs, and nav items all resolve from there, and `IconName` is a typed
union so a bad icon name fails at compile time instead of silently rendering a
blank box.

## Run locally

Prerequisites: Node.js 18+

```bash
npm install
npm run dev
```

The app runs at http://localhost:3000. No environment variables or API keys are
required.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Type-check (`tsc --noEmit`) |

## Deploy

The project is a static Vite SPA. On Vercel, importing the repository is enough —
the Vite preset is detected automatically:

- Build command: `npm run build`
- Output directory: `dist`

No environment variables need to be configured.

## Credits

Icons are [Uicons by Flaticon](https://www.flaticon.com/uicons), which are free
for commercial use **with attribution**. The attribution link rendered at the foot
of the Servers column satisfies that requirement — removing it requires a Flaticon
Premium licence.
