# No Sugar 30 — David's 30-Day Challenge

**Start:** Monday, May 18, 2026
**End:** Friday, June 26, 2026 (6 weeks of weekdays — 30 weekday count)
**Schedule:** Mon–Fri strict, Sat–Sun mindful with notes

## Rules

- No added sugar Mon–Fri (strict)
- Weekends: "as good as possible" — log what you ate
- Tuesdays: Cafe Java — Avocado Java (2 eggs over medium, sliced tomato, avocado, oak-nut toast)

## Exclusions (never include in meal plan)

- feta
- cottage cheese
- frittata
- green beans
- chickpeas
- tofu

## Tracking (per day)

- Sugar-free: Y / N
- Weight (lbs)
- Water (oz / cups)
- Notes (free text — cravings, wins, questions, weekend meals)

## Stack

- Node 22 + Express
- Vanilla JS + Tailwind (CDN) + Chart.js (CDN)
- JSON file persistence (`data/log.json`)
- Served on LAN: http://192.168.1.43:PORT — accessible from phone

## Routes

- `GET /` — main app
- `GET /api/log` — fetch all logs
- `POST /api/log` — upsert one day
- `GET /api/plan` — meal plan + groceries
