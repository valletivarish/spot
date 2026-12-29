# Spot

One account, two sides of your city. **Friends** (`/meet`, light mint) is for plans, groups, rooms and the Saturday Table. **Dating** (`/dating`, dark and rose) is separate and opt-in. Works across India, with the launch cities listed in `src/lib/cities.ts`.

Next.js 16, React 19, Tailwind 4, MongoDB (native driver), Framer Motion, MapLibre.

## Run it

MongoDB must be running on this machine.

```bash
pnpm install
pnpm seed                # wipes the local database and fills it with demo people and plans
pnpm dev -p 3100
```

Sign in with `9000000001` and code `123456` (the demo founder). In development, `/api/dev/login?u=<userId>&to=/meet` signs in as anyone.

The seed refuses to touch a database that isn't local unless `SEED_WIPE_REMOTE=yes` is set.

## Checks

```bash
pnpm exec tsc --noEmit
pnpm test                # unit tests
pnpm test:e2e            # needs the dev server on 3100; snapshots the local database and puts it back
pnpm lint src e2e
```

## Production

Copy `.env.example`. The server won't start without `MONGODB_URI` and a `SESSION_SECRET` of 32 characters or more.

- `GET /api/health` answers 200 when the app can reach its database.
- Server errors are logged as one JSON line each, without what the person sent.
- Indexes are created on the first request (`src/lib/db.ts`). A failed one is logged.
- Run one server process for now. Live chat events travel in memory (`src/lib/liveBus.ts`), so with several, messages can take up to 20 seconds to appear.
- The IP rate limit reads the last `x-forwarded-for` entry, so put exactly one proxy in front.

Not ready yet:

- **Sign-in codes:** there is no SMS provider, so real people can't sign in in production. `SPOT_DEMO_OTP=1` opens seeded demo accounts only, never founders.
- **Calls:** there is no TURN server, so some calls between mobile networks won't connect.
- **Perks:** people get a code, but there is no screen for staff to redeem it.
- **Ad payments:** founders add credit by hand in `/founder/ads` after being paid outside the app.

## Where things are

| Path | What |
| --- | --- |
| `src/app` | Screens, and `api` routes beside them |
| `src/app/globals.css` | Colours, type and motion for both themes |
| `src/components/useDialog.ts` | Keyboard and focus behaviour every sheet uses |
| `src/lib/audience.ts` | Who may see a post or plan. Every list and single item goes through it |
| `src/lib/deleteAccount.ts` | Every collection that holds a person's data, and what happens to it. Update it when you add one |
| `src/lib/rateLimit.ts`, `src/lib/ids.ts` | Limits, and safe handling of ids from requests |
| `public/img` | Covers and demo portraits. Cached for a year, so give a changed picture a new name |
