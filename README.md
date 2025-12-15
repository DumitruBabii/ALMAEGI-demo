# ALMAEGI Modern Landing + Admin CMS

## Run
```bash
npm install
npm start
```
Open:
- Landing: http://localhost:3000
- Admin: http://localhost:3000/admin

Default login:
- admin@almaegi.local
- admin123

## News pages (NEW, robust)
News pages are **server-side rendered** at:
- `/news/:slug`

No client-side fetch is required, so pages always load even if API routes change.

Draft preview:
- `/news/:slug?preview=1` (only when logged-in in admin)

Debug:
- `/api/health`
- `/api/debug/routes`
