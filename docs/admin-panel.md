# Admin panel

The admin panel is its own app and deployment at `apps/admin`. See
[`apps/admin/README.md`](../apps/admin/README.md) for its routes, gate, session
and screens.

`apps/web` renders no admin surface: there are no `/admin` routes, no
`/api/admin` proxy, and no admin services, hooks or components in the site.
Admin work happens only in `apps/admin`, which calls the API directly from the
browser with its own session cookie pair (`X-Client: admin`). That pair is
separate from the site's, so the panel and the public site can be signed in as
different accounts at once.

## API surface

Every admin-only endpoint lives under `/admin` on the API (mounted under
`/api/v1`, behind `auth(USER_ROLE.ADMIN)`). There are no aliases on the shared
routes: a member-facing path (`/blogs`, `/comments/:id`, `/categories`, …) does
not answer an admin call, so an admin screen calling one would get a 403 or
fail outright.

| Area       | Endpoints                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview   | `GET /admin/overview`, `GET /admin/search?q=`, `GET /admin/activity?days=`, `GET /admin/logs?limit=`                                                                                                             |
| Members    | `GET /admin/users`, `GET /admin/users/trash`, `PATCH /admin/users/:id/restore`, `PATCH /admin/users/:id/block`, `PATCH /admin/users/:id/unblock`, `PATCH /admin/users/:id/make-admin`, `DELETE /admin/users/:id`, `POST /admin/users/bulk-delete` (body `{ ids }`), `POST /admin/users/trash/permanent` (body `{ ids }`) |
| Articles   | `GET /admin/blogs/trash`, `PATCH /admin/blogs/:id/restore`, `DELETE /admin/blogs/:id` (body `{ reason }`), `POST /admin/blogs/bulk-delete` (body `{ ids }`), `DELETE /admin/blogs/:id/permanent`, `POST /admin/blogs/trash/permanent` (body `{ ids }`), `PUT /admin/blogs/:id` (multipart `data` + optional `image`) |
| Categories | `GET /admin/categories`, `POST /admin/categories`, `PATCH /admin/categories/:id`, `DELETE /admin/categories/:id`, `POST /admin/categories/bulk-delete` (body `{ ids }`), `GET /admin/categories/trash`, `PATCH /admin/categories/:id/restore`, `DELETE /admin/categories/:id/permanent` |
| Comments   | `GET /admin/comments`, `GET /admin/comments/latest`, `GET /admin/comments/counts`, `DELETE /admin/comments/:id`, `GET /admin/comments/trash`, `POST /admin/comments/trash/permanent` (body `{ ids }`) |
| Bookmarks  | `GET /admin/bookmarks?page=&limit=&searchTerm=&sort=&user=&author=` |

Categories and comments have no bulk route for moving rows to the trash: those
screens send one request per id, and report how many went if one fails, because
the single-row path is the one with the transaction and the log line. Category
permanent delete is per id for the same reason; the permanent delete of articles,
members and comments takes the whole selection in one request.

| Messages   | `GET /admin/messages`, `GET /admin/messages/:id`, `PATCH /admin/messages/:id/status`                                                                                                                             |
| Newsletter | `GET/POST /admin/newsletter/subscribers`, `GET /admin/newsletter/subscribers/:id`, `POST /admin/newsletter/subscribers/unsubscribe`, `GET /admin/newsletter/subscribers/export`                                     |
| Roundups   | `GET/POST /admin/newsletter/campaigns`, `GET/PUT/DELETE /admin/newsletter/campaigns/:id`, `GET …/suggestion`, `GET …/preview`, `GET …/progress`, `POST …/test`, `POST …/start`, `POST …/continue`                 |

Shared routes the admin app uses, unchanged and not admin-only:

- `/blogs`, `/blogs/:slug`, `/blogs/:id/vote`, `/blogs/:id/comments`
- `/users/:username`, the follow endpoints, `/users/update-profile`,
  `/users/profile/update-social-links`
- `POST /contact` (the public form), `/auth/*`, `/views/*`, `/metrics/dashboard`
- `DELETE /comments/:id` and `PUT /comments/:id` (the comment's own author)
- `/newsletter/*`: the signup form, the unsubscribe link and the Resend webhook.
  The roundup itself is documented in `docs/newsletter.md`.

Where a service function serves both a member flow and an admin screen, the
member one keeps the shared path and the admin screens call the explicit
variant: `DELETE /comments/:id` stays shared, the moderation screens call
`DELETE /admin/comments/:id`, which records the admin in the activity log.

Client data access lives in `apps/admin/src/services/`; the site no longer has
admin services.

Admin changes that matter (article removal and restore, member block, unblock,
promotion, removal and restore, comment removal, category changes, message
handling, newsletter additions, issue edits, sends and subscriber removals) are
written to the admin log by `admin-log.service.ts`. Logging never throws: a
failed log line must not fail the action it describes.
