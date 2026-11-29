# Sponsor Growth Center: CampusFest 2025

The command center for the CampusFest 2025 sponsorship campaign (RISA Labs Growth APM assignment, Challenge B, Part 2).

- **Measure:** funnel from prospects → reached → responded → positive → meeting → qualified → opportunity → proposal → confirmed, plus targets vs actuals, conversion rates, confirmed and open value, simulated budgets and projections. Every view can be shown **as of any date** (end of day, IST).
- **Diagnose:** campaign scoreboard, rule-based "what needs attention" panel, stalled deals, owner workload.
- **Decide:** explicit scale / change / stop thresholds per campaign (see *Data & rules*).
- **Execute:** create and edit campaigns, budgets, owners, opportunity stages, brand qualification and tasks. Every change writes a new dated history version and immediately updates the analytics. There is an audit log, and a one-click reset to the original dataset.
- **AI Growth Analyst:** Claude (claude-sonnet-5-5, with Gemini as an automatic backup) with tool use over the live database (overview, campaigns, pipeline, trend, owners, tasks, plus a guarded read-only SQL tool). It cites the look-ups it used, separates evidence from assumptions, says when the data can't answer, and proposes tasks or changes that only apply after you click **Confirm**.

## Data handling
Built from `Sponsor Dataset.xlsx`. `db/seed.sql` is generated from it. Following the dataset's own guidance:
- 6 duplicate import rows (same stable ID) are removed: 3 interactions, 1 qualification version and 2 opportunity versions.
- Joins use IDs, not names.
- History tables are full-state versions, so the app reads the latest version on or before the cutoff and never sums states.
- A positive reply is not qualification. Confirmed value is not cash received. Attribution is observational.
- Budgets and spend are not in the source. They are **simulated** and marked `SIM` in the UI.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill DATABASE_URL (any Postgres) and ANTHROPIC_API_KEY (optionally GEMINI_API_KEY as backup)
npm run dev
```
The first request creates the tables and loads the data if the database is empty.

## Deploy (Vercel + Supabase)
1. Create a Supabase project. Copy the **Transaction pooler** connection string (port 6543).
2. Import this repo in Vercel. Add the env vars `DATABASE_URL`, `ANTHROPIC_API_KEY` and optionally `GEMINI_API_KEY` / `GEMINI_MODEL` as the backup.
3. Deploy, then open the site. The first page load seeds the database (or run `db/seed.sql` in the Supabase SQL editor).

## Regenerate the seed
`python3 scripts/gen_seed.py "Sponsor Dataset.xlsx" db/seed.sql`
