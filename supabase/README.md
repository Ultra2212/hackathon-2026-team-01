# Playground deployment

Apply both migrations in filename order to the same Supabase project. The second migration keeps historical ah, pay and players documents inaccessible to clients. Back up and reconcile any outstanding legacy listings and payments with trusted records before switching users over. No automatic import of client balances, stock or XP is safe.

Before loading /playground/app.js, the host must set window.playgroundSupabase to an authenticated Supabase JS client with a user session, or expose its rpc method through the existing Claude database adapter. Use a publishable key and user authentication. Never ship a service role key. Reload when changing users. Without a client the static site supports local practice only. The repository has no sign-in provider of its own.

The playground_market RPC returns the signed-in account, listings and ranking rows. It uses PostgreSQL row locks and immutable listing IDs. A purchase debits and credits accounts directly. A lost response can be reconciled by reopening the auction house. Listing requests use the account version to prevent stale retries. Direct writes to market tables are disabled.

Market accounts start with 100 coins, two apples and one iron. A ranked multiplication answer grants 10 points, five coins and a gem, once per challenge with a ten-second cooldown. This limits replay but does not prevent automated solving or multiple accounts. Market inventory and scores are separate from local sandbox play. Rankings and listings refresh on request. The snapshot RPC targets small groups and returns all current listings and active rankings.

After deployment use two signed-in accounts to list and buy, then refresh both balances. Verify competing buyers with separate sessions on staging. The local PGlite tests exercise transactions sequentially.
