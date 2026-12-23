# JARVIS Advanced Permission System

- `tool`: only exact internal QuickToolBox routes from the allow-list.
- `update`: allow-listed fields on `profile`, `favorite`, and `saved_item`.
- `delete`: allow-listed `favorite`, `saved_item`, and `history` record IDs; UI requires the exact uppercase word `DELETE`.

## Approval lifecycle
1. Normalize and allow-list the requested action. Unknown/incomplete actions fail closed.
2. Show exact target, summary, details, and update values.
3. Cancel, Escape, backdrop click, navigation, or action changes discard the pending UI action. No ticket is issued on Cancel.
4. Approve asks the server for a signed ticket. Server requires authenticated Supabase user, same-origin request, 32+ character `JARVIS_APPROVAL_SECRET`, and server-only `SUPABASE_SERVICE_ROLE_KEY`.
5. Ticket is bound to the authenticated user and SHA-256 fingerprint of the complete normalized action. It expires after 60 seconds.
6. Ticket is stored in `jarvis_approval_tickets`; consumption uses an atomic conditional database update, so it can succeed only once.
7. Changed target/type/summary/update values invalidate the ticket.

## Preview setup
Apply `supabase/migrations/202612230001_jarvis_approval_tickets.sql` to the linked Supabase project. Configure `JARVIS_APPROVAL_SECRET` (32+ random characters) and server-only `SUPABASE_SERVICE_ROLE_KEY` in Vercel Preview. Never prefix secrets with `NEXT_PUBLIC_`.

## Execution boundary
- `POST /api/jarvis/execute` independently authenticates the session, checks same-origin, re-normalizes the complete action, verifies the signed ticket and action fingerprint, then atomically consumes the single-use database ticket before any side effect.
- Profile updates are executed server-side through the authenticated Supabase user session (`auth.updateUser`). Only `displayName` (mapped to `full_name`) and `bio` are accepted; the browser cannot select another user ID.
- Favorite, Saved Item, and History deletions are browser-local because the current app stores them in localStorage, not Supabase tables. The server authorizes the exact resource/record ID; the client then removes only that exact item from its matching localStorage collection. Favorites/History use the existing slug; Saved Items get a stable UUID when the user asks JARVIS to list saved items.
- Favorite/Saved Item updates are deliberately denied until their actual storage models have a supported update adapter. No arbitrary resource/table/field is accepted.
- If the executor fails after ticket consumption, the ticket remains consumed and the user must request a fresh approval. No automatic retry is attempted.
- The UI requires exact uppercase `DELETE` for every delete operation. A ticket is action-specific, user-specific, expires after 60 seconds, and is single-use.

Commands:
- `update profile {"displayName":"New name"}`
- `list favorites` then `delete favorite <slug>`
- `list history` then `delete history <slug>`
- `list saved items` then `delete saved item <uuid>`

Never allow arbitrary SQL, shell commands, external URLs, or unrestricted API calls. GitHub merge and Production deployment are outside JARVIS permissions.
