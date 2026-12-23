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
This PR implements permission and ticket issue/consume only. It does not mutate profile, favorite, saved-item, or history data: the current JARVIS app has no approved data-operation adapters. A consumed ticket returns `executor: not_configured`. Do not add an executor until each API independently checks ownership, validates allowed fields, and consumes the one-time ticket immediately before the side effect.

Never allow arbitrary SQL, shell commands, external URLs, or unrestricted API calls. GitHub merge and Production deployment are outside JARVIS permissions.
