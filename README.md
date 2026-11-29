# Sponsor Growth Center: CampusFest 2025

RISA Labs Growth APM Assignment, **Challenge B: Sponsorship Growth**.

- **Live app:** https://risa-growth-center-blush.vercel.app
- **Strategy (Part 1):** 3-slide PDF submitted alongside this README
- **Code:** https://github.com/sameeratreya/risa-growth-center

The app is the command center the sponsorship team would use to run the campaign. It tracks the funnel, shows which campaigns work, manages campaigns, deals and tasks, and has an AI analyst that answers questions from the live data and turns insights into tasks.

---

## 1. Try it in 5 minutes

1. **Overview:** qualified brands 60 vs a goal of 55 (ahead), confirmed partners 24 vs 28 (4 short), ₹22.4L confirmed value. "What needs attention" lists the problems found by the rules.
2. **Data as of:** pick any date on the calendar, for example 15 Mar. Every number rewinds to that day, the target switches to the plan in force then, and nothing from later leaks in.
3. **Campaigns:** each campaign gets a scale / change / stop verdict with its reason. Click **Edit** to change the name, owner, status, dates or budget, or to delete a campaign you created.
4. **Pipeline:** move a deal to *Confirmed* and click Save. Go back to Overview and confirmed partners and value go up.
5. **AI Analyst:** ask *"Where is the biggest bottleneck?"*, then *"Create a task for the owner."* Click **Confirm** on the card and the task appears on **Tasks** with an AI badge.
6. **Data & rules:** duplicates removed, metric definitions, the audit log of every change, and **Reset to original dataset**.

## 2. What each page does

| Page | What you can do |
|---|---|
| Overview | Funnel, targets vs actuals, value (cash vs in-kind), projection, progress chart, attention list |
| Campaigns | KPIs per campaign, conversion rates, simulated budget and spend, verdict, create / edit / delete |
| Pipeline | All 58 deals with stage, value, owner and days in stage, a "stalled ≥ 14 days" filter, stage updates |
| Brands | All 180 brands with qualification status, editable |
| Tasks | Board of action items with owner, due date, priority and status |
| AI Analyst | Chat grounded in the app's data (also opens from the button on every page) |
| Data & rules | Data-quality report, metric rules, assumptions, audit log, reset |

Every change is saved to the database and updates all analytics straight away.

## 3. The AI analyst

- **Model:** Claude Sonnet 5.5 through the Claude API. If Claude errors, it falls back to Gemini automatically.
- **Grounded:** it can't answer from memory. It calls tools that read the live database: overview, campaign performance, pipeline, weekly trend, owner performance, tasks, plus a read-only SQL tool for anything else. Numbers are calculated in code, not by the model.
- **Honest about limits:** it labels assumptions and hypotheses, and says when the data can't answer. Examples: cash actually received (the data records confirmed value, not bank receipts) or whether an activation *caused* more attendance.
- **Action with confirmation:** it can propose a task, a campaign change or a deal update. Nothing is saved until you click **Confirm**, and the change is written to the audit log.
- **Stays on task:** it declines off-topic requests (for example "write Fibonacci code") and prompt-injection attempts.

Good test questions: *Are we on track?* · *Which campaign has the best win rate? Show the calculation.* · *How many confirmed partners did we have on 1 March?* · *Which open deals are stalled, and who owns them?* · *How much cash has reached the bank?* (it should say it can't tell)

## 4. Research and data sources

| Source | Used for |
|---|---|
| `Sponsor Dataset.xlsx` (provided, fictional "CampusFest 2025", 15 Jan to 20 Apr 2025) | All app data: 180 brands, 270 contacts, 6 campaigns, 950 interactions, 58 opportunities with stage history, targets |
| Mood Indigo sponsor decks (Philips OneBlade, Galderma, Cetaphil, River EV, Levi's) | Ideas only: activation menu, tiers, category exclusivity. Not pricing, because figures conflict across decks |
| The assignment brief | Scope and grading |

**What the data shows:**
- **All 24 confirmed deals (₹22.4L) came from warm channels** (introductions, creator referrals and the inbound form). Cold email, LinkedIn and revival used about 87% of messages and closed **0 deals**.
- The shortfall is **after qualification**: 60 qualified brands but only 24 confirmed. 11 of 36 qualified warm brands (31%) never got an opportunity.
- The median deal is ₹92.5K, and the median time from first contact to signing is 16 days.

## 5. Data rules (from the dataset's own Read me)

1. **Remove duplicates by ID.** 6 import-retry rows: 3 interactions, 1 qualification version, 2 opportunity versions.
2. **Join on IDs, never names.** Names aren't unique.
3. **Histories are full snapshots.** For each brand or deal, use the latest version on or before the selected date (end of day IST). Never add history rows up.
4. **No look-ahead.** Nothing after the selected date is counted.
5. **Different populations stay separate:** outreach attempts ≠ brands ≠ qualified brands ≠ deals.
6. **A positive reply is not qualification, and confirmed value is not cash received.**
7. **Campaign credit goes to the campaign recorded when the deal was created.** Activations are associations, not proof of uplift.

## 6. Key calculations

**Funnel (latest data):** 180 prospects → 180 reached → 109 responded → 74 positive → 60 meetings → 60 qualified → 58 opportunities → 38 proposal or later → 24 confirmed.

**Campaign verdict rules** (shown in the app and used by the chatbot):

| Verdict | Rule |
|---|---|
| Scale | win rate of qualified brands ≥ 50% **and** ≥ ₹10 confirmed value per ₹1 spent |
| Stop | 0 confirmed **and** positive-reply rate < 20% **and** ≥ 50% of budget used |
| Change | ≥ 5 qualified **and** win rate < 20% |
| Insufficient data | fewer than 5 brands reached |

Example: Warm Partner Introductions has 8 confirmed / 8 qualified = **100%** win rate and ₹7.85L / ₹12K spend = **65.4** value per ₹. Its verdict is Scale.

**Strategy model (slide 1), 20-week cycle in Mumbai.** [D] = from the dataset, [A] = assumption.

| | Base | Stretch |
|---|---|---|
| Prospects (warm / cold) | 240 (58 / 182) | 240 (90 / 150) |
| Signed deals | 58×40% + 182×3% = **28.7** | 90×45% + 150×5% = **48.0** |
| Average deal | ₹93K [D, mean] | ₹1.10L [D, top quarter] |
| Signed value | ₹26.7L | ₹52.8L |
| **Cash banked before the fest** | 90% collected [A] → **₹24.1L** | 95% [A] → **₹50.2L** |

Warm conversion is 40–45% [A], a haircut on the 55% observed [D]. Cold conversion is 3–5% [A], against 0% observed.

## 7. Prioritisation framework (slide 2)

The five bets are ranked by **ICE** (the average of Impact, Confidence and Ease, each 1–10), with ties broken by ₹ contribution. Contributions are added one after another, so nothing is double counted: **₹24.1L → ₹50.2L**.

| # | Bet | + Cash | ICE |
|---|---|---|---|
| 1 | Warm-intro engine (every sponsor, alumnus and creator asked for intros) | +₹10.8L | 7.7 |
| 2 | Tiered packages (₹60K / ₹1.1L / ₹2L) + category exclusivity | +₹7.2L | 7.0 |
| 3 | 48-hour proposal rule for qualified brands | +₹3.8L | 7.0 |
| 4 | Prepay incentive (50% at signing) | +₹2.6L | 5.7 |
| 5 | Cold triage + stalled-deal sprint | +₹1.7L | 4.0 |

**Rejected:** mass cold email (224 attempts, 0 deals), chasing mega-deals first, in-kind-heavy deals, paid ads to attract sponsors. Slide 3 sets each bet's scale / change / stop thresholds and the weekly review gates.

## 8. Assumptions (labelled in the app)

- **Campaign budgets and spend are simulated** because the dataset has no cost data. They're marked **SIM** in the app, and the label disappears once you enter a real figure.
- The 5 starter tasks are simulated examples, marked as such.
- The strategy model's conversion haircuts, 90–95% collection rate and ~₹70K campaign cost are assumptions (see section 6).

## 9. Known limitations

- The dataset is synthetic. Warm conversion (55%) probably looks better than reality because warm brands are hand-picked.
- There's no payment or cost data, so "cash collected" and CAC can't be measured, only modelled.
- The data stops on 20 Apr, so cold channels may be slow rather than dead.
- Mood Indigo decks disagree on footfall and reach, so we used conservative figures.
- Campaign results (attempts, qualified, confirmed…) are always calculated from records and can't be typed in, which keeps every view consistent.
- There are no user logins: anyone with the link can edit. **Reset to original dataset** restores everything.

## 10. Tools used

| Tool | What for |
|---|---|
| Claude Code (Anthropic) | Wrote all app code, analysed the dataset, built the slides. Every number was checked against SQL on the dataset |
| Claude API, Sonnet 5.5 | The in-app AI analyst |
| Google AI Studio, Gemini | Automatic backup model for the analyst |
| Next.js 16, TypeScript, Tailwind, Recharts | Web app and charts |
| Supabase (Postgres) | Database that stores all changes |
| Vercel | Hosting |
| GitHub | Code |

The app started from the standard Next.js starter; everything else was written for this project. The dataset rules come from the dataset's own Read me, and activation ideas were adapted from the Mood Indigo decks.

## 11. Run it yourself

```bash
npm install
cp .env.example .env.local   # add DATABASE_URL (any Postgres) and ANTHROPIC_API_KEY; GEMINI_API_KEY is optional
npm run dev                  # open http://localhost:3000; the first load creates and fills the tables
```

**Deploy:** create a Supabase project and copy its *Transaction pooler* URL (port 6543). Import the repo in Vercel, add `DATABASE_URL` and `ANTHROPIC_API_KEY` (and optionally `GEMINI_API_KEY`), then deploy.

**Rebuild the data from the Excel file:** `python3 scripts/gen_seed.py "Sponsor Dataset.xlsx" db/seed.sql`

**Health check:** `/api/health` (add `?claude` to test the AI key).
