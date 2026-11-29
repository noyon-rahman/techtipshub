# apps/admin

The admin panel, as its own app and its own deployment.

React 19 with Vite, TanStack Router (file-based) and TanStack Query. It calls
the API directly from the browser, so there is no server in this app and no
proxy to keep in step. The palette, the type and the component kit come from
the site, so the panel reads as the same product.

## Run it

```bash
pnpm install
pnpm dev:admin        # http://localhost:3001
```

`.env` (copy `.env.example`):

| Key | What it is |
| --- | --- |
| `VITE_API_URL` | The API origin plus `/api/v1`. The browser calls it directly. |
| `VITE_SITE_URL` | The public site, for every "back to the site" link. |

The API must list this origin in `apps/api/src/app/app.ts`; `localhost:3001`
is there already. A new production origin is a code change.

## What is here

| Area | Where |
| --- | --- |
| Routes | `src/routes/` (file-based, tree generated to `src/routeTree.gen.ts`) |
| The gate | `src/routes/_shell/route.tsx` `beforeLoad` |
| Shell | `src/components/shell/` (rail, drawer, top bar) |
| Screens | `src/components/screens/` |
| Kit | `src/components/kit/` |
| Data access | `src/services/` |
| URL state | `src/lib/search.ts` (one zod schema per list) |
| HTTP | `src/lib/api.ts` (envelope unwrapped once, `ApiError` for failures) |

All fourteen screens are built end to end: dashboard, analytics, articles
(list, composer and editor), categories, bookmarks, comments, trash, members
(list and detail), newsletter, messages, moderation, activity log and profile.

The rail only lists screens that exist. A link to a missing page is a dead
control.

## The gate

`/_shell` refuses everyone before a screen renders. The API's `auth(ADMIN)` is
the real authority; this only stops the admin shell flashing for a member who
holds a valid session, which is one thing the old `proxy.ts` did.

`/login` is outside the layout and validates its `redirect` against the routes
this app has, so a shared link cannot carry an arbitrary address.

## Session

The API is the only authority. This app asks `GET /auth/session` and never
decodes a token, exactly as the site does.

The app has no server, so it cannot attach a bearer the way the site does: the
access token is httpOnly and there is nothing here to read it. Every request
therefore carries `X-Client: admin`, and `apps/api/src/middlewares/auth.ts`
accepts the token from `Authorization` **or** from the admin cookie pair that
header selects (`tth_admin_access_token`). That pair is separate from the
site's `tth_access_token`, so the panel and the public site can hold different
accounts at once. `SameSite=Lax` is what stops another site from driving a
request with it.

This works when the admin app is the same site as the API
(`admin.techtipshub.com` and `api.techtipshub.com`, or two ports on one host in
development). If the admin app ends up on a different registrable domain, the
admin cookie becomes a third-party cookie and browsers drop it. That case needs
an API change: an admin-scoped sign-in and refresh that return the tokens in the
body, held in memory, with a strict CSP.

## What is not built

- Bulk selection and bulk delete. `DataTable` already accepts a `selection`
  prop and `row-checkbox.tsx` is ported, so the kit is ready for it.
- The command palette the site's top bar has.

## One thing the split changed

`updateTag` and `revalidatePath` used to refresh the public site when the admin
published, because both lived in one Next deployment. There is no shared server
any more. The publish should invalidate the site's cache from the API, with a
guarded call to the site's revalidation route, so any admin client gets it for
free. Until that exists, a publish reaches the site on its tag's own expiry.
