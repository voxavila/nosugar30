# No Sugar 30 🍋

Web app for David's 30-day no-sugar (weekday) challenge.
Start: **Mon May 18, 2026** · End: **Fri Jun 26, 2026**

## Run

```bash
node server.js
# or with a custom port:
PORT=5180 node server.js
```

Open on desktop: <http://localhost:5180>
Open on phone (same Wi-Fi): <http://192.168.1.43:5180>

## Auto-start on boot (optional)

```bash
cp launchd/com.david.nosugar30.plist ~/Library/LaunchAgents/
launchctl load -w ~/Library/LaunchAgents/com.david.nosugar30.plist
# stop:
launchctl unload ~/Library/LaunchAgents/com.david.nosugar30.plist
```

## Data

- `data/plan.json` — the 6-week meal plan (Mon–Fri)
- `data/log.json` — daily logs (created on first save)

To back up: `cp data/log.json data/log.backup.$(date +%F).json`

## Features

- 📋 Plan tab — 6 weeks of weekday meals, exclusions applied, Tuesdays locked to Cafe Java
- 📊 Progress tab — weight chart, water (14-day), calendar heatmap
- ✅ Today tab — sugar-free Y/N, weight, water, free-text notes (cravings/wins/weekend meals)
- 🛒 Grocery tab — auto-generated checklist per week, check state persists locally
- 🔥 Streak + day counter in header
