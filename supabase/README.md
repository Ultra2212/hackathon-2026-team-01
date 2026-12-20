# Playground deployment

Apply all migrations in filename order to the same Supabase project. If the first two migrations are installed, apply only `20261219000000_market_username.sql` before deploying the new client. This adds username reservation and protects renames from stale score submissions. The second migration keeps historical ah, pay and players documents inaccessible to clients. Back up and reconcile any outstanding legacy listings and payments with trusted records before switching users over. No automatic import of client balances, stock or XP is safe.

Set the build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in GitHub repository variables or the local Vite environment. Use the public project URL and publishable key only. Never ship a service role key. Enable email magic links in Supabase Auth, allow the exact deployed playground URL ending in `/playground/` as a redirect and provision accounts before sign-in. The email link must open in the same browser for PKCE. Rebuild after changing variables.

If a malformed cloud variable overrides a valid publishable key, Vite can use the key from an ignored kreationale/.env.local file when the project URLs match. Set the correct variable in the deployment environment as well. The local file is excluded from Git.

Signed-in Blocklands players share block edits, positions, chat and hits through Supabase Realtime on public.docs. The first migration adds that table to supabase_realtime. Confirm that two signed-in browsers show each other online, exchange chat messages and see each other's block edits. Solo edits stay local.

Without those variables the static site supports local practice. Hosts may also inject an authenticated client as window.playgroundSupabase before loading app.js. Sign out and reload when switching users. Solo progress remains on the device.

The playground_market RPC returns the signed-in account, listings and ranking rows. It uses PostgreSQL row locks and immutable listing IDs. A purchase debits and credits accounts directly. A lost response can be reconciled by reopening the auction house. Listing requests use the account version to prevent stale retries. Direct writes to market tables are disabled.

Market accounts start with 100 coins, two apples and one iron. A ranked multiplication answer grants 10 points, five coins and a gem, once per challenge with a ten-second cooldown and a limit of 100 rewards per account per UTC day. This limits replay but does not prevent automated solving or multiple accounts. Market inventory and scores are separate from local sandbox play. Rankings and listings refresh on request. The snapshot RPC targets small groups and returns all current listings and active rankings.

After deployment use two signed-in accounts to list and buy, then refresh both balances. Verify competing buyers with separate sessions on staging. The local PGlite tests exercise transactions sequentially.
