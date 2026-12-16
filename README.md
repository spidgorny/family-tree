# Family Tree

A private family-tree web app for the Pidgornyy/Sigayeva family: browse
ancestors and descendants as an interactive chart, view person profiles with
photos and comments, and (for signed-in family members) edit people, add
relatives, comment, and upload photos.

**Live:** https://family-tree-slawas-projects-0ae7e3cf.vercel.app

## Stack

- Next.js 16 (App Router + a few Pages API routes), React 19, TypeScript
- Postgres (Neon) via pg-promise, schema `family-tree`
- iron-session sealed-cookie auth
- Bootstrap 5 CSS for UI; charts rendered with a vendored copy of ApexTree
  (`components/apextree/`, SVG + d3-flextree layout)
- Photos: profile previews in Postgres (`person.doc.preview`, served via
  `/api/photo/<id>`), user uploads in an S3 bucket via `/api/s3/*`
- Yarn 1 (lockfile: `yarn.lock`)

## Quick start

```bash
yarn install
cp .env.example .env   # fill in Postgres, iron-session, Resend and S3 values
yarn dev               # http://localhost:3000
```

Requires Node ≥ 20.9 (the Vercel project is set to 24.x).

## Scripts

| Command | Description |
|---|---|
| `yarn dev` | Dev server (Turbopack is default in Next 16) |
| `yarn build` | Production build |
| `yarn start` | Production server |
| `yarn lint` | ESLint (flat config, `eslint.config.mjs`) |
| `yarn test` | Vitest unit tests (`test/tree-builders.test.ts`) |

The `test/` directory also contains older manual scripts (run with `tsx`,
e.g. `yarn tsx test/test-db-connection.ts`) — they are not part of `yarn test`.

## How it works

- **Home page** (`app/page.tsx`) shows one combined chart: ancestors grow
  upward, descendants downward, focal person in the middle (neon border +
  light-green background). Clicking a node recenters the chart (`?person=`).
  Drag to pan, scroll to zoom.
- **Person page** (`app/person/[id]/page.tsx`) shows parents, a details card,
  spouse/children sections, comments, a descendants chart (clicking a node
  navigates to that person), and the photo upload area.
- **Auth** uses emailed, single-use links that expire after 15 minutes and
  must be opened in the browser that requested them. A
  separate administrator-managed `auth_accounts` table holds sign-in addresses,
  so editing a family profile cannot change who can sign in. Requests are
  rate-limited by email and IP. Everyone signed in can view/edit everything —
  there are no per-person permissions or admin roles.
- **Sidebar** lists all people with its own search (transliteration-aware),
  synced with the header search via `SearchContext`.

Tree data reshaping lives in `lib/common/tree-builders.ts`
(`buildParentsTreeFrom` / `buildChildrenTreeFrom`).

## Deploy

Before deploying email sign-in:

1. Back up the database and run `sql/email_auth.sql` **once**. It copies email
   addresses from living people into `auth_accounts`; duplicate normalized
   addresses abort the transaction and must be resolved manually. Review the
   seeded addresses for accuracy. Do not rerun this migration to add accounts.
2. Verify a sender domain in Resend, disable click tracking for sign-in emails,
   and set `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, and `AUTH_APP_URL` (the canonical
   HTTPS origin) in Vercel. Request links from that same origin. For local development `AUTH_APP_URL` may be an
   HTTP localhost origin. Do not commit credentials.
3. Manage sign-in addresses in `auth_accounts` directly through a trusted
   administrator; changes to profile emails do not update this table. New family
   members need an account added there before they can sign in. Disabling an
   account prevents new links but does not revoke existing sessions.

All existing sessions from the former date-of-birth login are invalidated on
deployment. Token hashes, not the links themselves, are stored in Postgres.

Hosted on Vercel (project `family-tree`, Node 24.x, build command
`ls -l node_modules/apextree && next build` — yes, the `apextree` dependency
must stay installed even though the chart code is vendored, because the build
command checks for it; remove both together if you ever clean this up).
Pushing to `main` deploys production automatically.
