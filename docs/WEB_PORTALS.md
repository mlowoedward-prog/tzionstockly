# Web Portals (index / storeadminstaff / superadmin)

- `index.html` is the **single source** for the Store Portal. `storeadminstaff.html` and
  `tzionstockly_offline_inventory_system.html` are generated copies:
  `node scripts/sync-portals.js --bump` (bump also increments the service-worker cache).
- Tests: `node scripts/portal.test.js` (password hashing, date helpers, trend badge, copies in sync).
- Passwords are stored as salted SHA-256 (`passHash`), never plaintext. Legacy plaintext records
  (local or in the cloud envelope) are migrated automatically on load.
- Cloud sync: shared state lives in the `barcode` column of anchor product row
  `10000000-0000-0000-0000-000000000001`. Pushes first merge cloud movements and deleted SKUs;
  stock changes from a sale/restock are applied as a **delta** on top of the latest cloud stock.
  Polling is every 15 s while the tab is visible; up to 1000 movements are kept in the cloud.

## Known limits (need a backend change, not just client code)
- Client-side hashing with a publishable key is **not real security**: anyone can read/write the anchor row.
  Real fix = Supabase Auth + the multi-tenant schema in `supabase/migrations/00006`/`00007` with RLS.
- Sales made offline are only pushed if the device is online at sale time (no outbox yet).
