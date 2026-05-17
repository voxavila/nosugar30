# TODO

## ⏳ Instacart Developer Platform integration (waiting on approval)

David applied for an Instacart developer account on **2026-05-17**. They said up to **15 days** for approval.

When the key arrives:

1. Save it (not in git) to `data/secrets.json`:
   ```json
   { "instacart_api_key": "keys.xxxxxxxxxxxxxxxxxxxxxx" }
   ```
2. Add `data/secrets.json` to `.gitignore` (project isn't a git repo yet but be safe).
3. Add server endpoint `POST /api/instacart/create-list`:
   - Reads the current week's grocery
   - POSTs to `https://connect.instacart.com/idp/v1/products/products_link` with `Authorization: Bearer ${key}`
   - Body: `{ "title": "No Sugar 30 — Week N", "line_items": [{name, quantity, unit}, ...] }`
   - Returns the shopping list URL from the response
4. UI: replace the "📋 Copy + Open HEB →" button bar with a single "🛒 Send to Instacart →" button that:
   - Hits `/api/instacart/create-list`
   - Opens the returned URL in a new tab

Spec: <https://docs.instacart.com/developer_platform_api/api/products/create_shopping_list_page/>

Until then: copy-paste HEB workflow is live.
