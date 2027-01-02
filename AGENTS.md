<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Regression tests for the imported Dante Edge handler execute its transpiled source with mocked external services; this catches syntax and post-save failures without spending real user credits.
- Repository mirrors use independent GitHub Actions matrix jobs with the shared SYNC_TOKEN secret, so a failed destination does not cancel the other mirror.
- Coffee evaluations persist per-item acceptance in the receipt and return that receipt to the chat; mixed batches must not collapse into a single rejection.
- The donation RPC repeats batch caffeine and bottle totals on each row; reversal reads the first row and recomputes accepted fuel to avoid multiplying deductions.
- Donation generation uses an isolated prompt and no conversation history, temporal context, knowledge additions or caffeine mode; state remains available only for accounting.
- Affection analysis is dispatched by the existing imported Dante handler before chat accounting, verifies the caller through the authenticated admin RPC, and saves only the four diagnostic fields after validating model output.
- Browser coffee receipts normalize old and new donation records to items and purchase totals only; legacy energy and acceptance fields must not restore removed controls.
- Chat session controls use existing authenticated RPCs for mutations and limits; never delete sessions directly because the RPC enforces moderation locks.
- Chat history and requests are scoped to the selected session, with archived and pre-session history read-only; this prevents cross-conversation context and keeps old messages accessible without migration.
- Semantic shadcn color tokens map to the imported palette through surface variables with light-theme overrides; this keeps drawers and portaled menus opaque and legible in both themes.
- Report mutations use authenticated TanStack functions and ownership/admin-checked atomic RPCs; snapshots and exact message IDs preserve evidence without deleting unrelated messages.
- Admin authorization is backed by protected user_roles, not editable profile fields; both legacy is_admin overloads read that table for consistent existing access checks.
- The imported Dante handler forwards the verified caller's bearer header only on its user client; authenticated role RPCs need that identity while the service client must remain privileged.
- Report origins are explicit; historical unknown origins stay legacy and cannot trigger user penalties, preventing punishment for reporting Dante.
- The imported browser Supabase session supplies server-function bearer headers; warning acknowledgements are owner-scoped and decisions retain an admin-only audit trail.
- Payments use authenticated TanStack functions and an unsigned-provider webhook verified through payment_check; a service-only, row-locked RPC atomically activates benefits, preserves early-renewal quotas and prevents duplicate delivery/referral awards.
- Disable new legacy-provider checkouts while retaining its signed webhook for existing paid subscriptions; this avoids abandoning existing customers during migration.
- Shop checkout uses authenticated functions and server-owned price/reward snapshots; reserved stock and the existing atomic payment core prevent overselling and duplicate combo delivery. Do not auto-release linked unpaid reservations without provider cancellation confirmation.
- Shop payment modes and package validation live in a browser-safe shared module and are repeated by database validation; clients cannot choose prices or bypass money-only purchases.
- Album seasons: cards with season_id belong to a season; the main collection is season_id null. A season tab shows while its campaign is live or when the user owns one of its cards, so expired seasons stay visible only to people who collected them; packs and prize delivery stay in the database RPCs.
- The New Year countdown uses a shared browser-safe time calculation and a bundled image; its explicit TanStack route mounts the imported app to preserve the existing navigation and work on Vercel without Lovable asset URLs.
- Visit reward campaigns use server-authenticated, service-only atomic RPCs with campaign/profile locks and server timestamps; this prevents client-selected rewards, concurrent overspending and duplicate delivery.
- Monetag Vignette runs in a sandboxed, removable document on consented Free content pages, separate from rewarded campaigns; this prevents its injected timers/popups leaking into protected or payment screens.
- Character awards reuse `characters` for names and photos; the public Mural da Fama orders chapters ascending, groups them into automatic 40-chapter blocks, and shows only the next pending frame, while ADMIN writes stay under `character_awards` RLS.
