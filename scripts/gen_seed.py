"""Generate db/seed.sql (schema + data) from Sponsor Dataset.xlsx.

Usage: python3 -I gen_seed.py <xlsx> <out.sql>
"""
import sys
import pandas as pd

src, out = sys.argv[1], sys.argv[2]
x = pd.read_excel(src, sheet_name=None)


def q(v):
    if v is None or (isinstance(v, float) and pd.isna(v)) or (v is pd.NaT):
        return "NULL"
    if isinstance(v, pd.Timestamp):
        return "'" + v.strftime("%Y-%m-%dT%H:%M:%S") + "+05:30'"
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, (int,)) or (hasattr(v, "dtype") and "int" in str(v.dtype)):
        return str(int(v))
    if isinstance(v, float):
        return str(int(v)) if v.is_integer() else str(v)
    try:
        if pd.isna(v):
            return "NULL"
    except Exception:
        pass
    return "'" + str(v).replace("'", "''") + "'"


lines = []
w = lines.append

SCHEMA = """
-- Sponsor Growth Center schema. Safe to re-run: drops and recreates everything.
DROP TABLE IF EXISTS activity_log, tasks, activations, opportunity_history, opportunities,
  brand_qualification, interactions, contacts, brands, campaigns, targets, event_info, team, import_log CASCADE;

CREATE TABLE team (owner_id text PRIMARY KEY, owner_name text NOT NULL);

CREATE TABLE event_info (
  event_name text, history_start date, history_end date,
  event_starts_at timestamptz, event_ends_at timestamptz,
  timezone text, currency text, fictional boolean);

CREATE TABLE targets (
  target_id serial PRIMARY KEY, effective_at timestamptz NOT NULL,
  qualified_brands_goal int NOT NULL, confirmed_partnerships_goal int NOT NULL,
  target_version text NOT NULL);

CREATE TABLE brands (
  brand_id text PRIMARY KEY, brand_name text NOT NULL, industry text,
  owner_id text REFERENCES team, created_at timestamptz);

CREATE TABLE contacts (
  contact_id text PRIMARY KEY, contact_name text NOT NULL, job_title text,
  brand_id text REFERENCES brands, created_at timestamptz);

CREATE TABLE campaigns (
  sponsor_campaign_id text PRIMARY KEY, campaign_name text NOT NULL, channel text NOT NULL,
  objective text, audience text, owner_id text REFERENCES team,
  planned_start_at timestamptz, planned_end_at timestamptz, created_at timestamptz DEFAULT now(),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('planned','active','paused','stopped','completed')),
  budget_inr int NOT NULL DEFAULT 0, spend_inr int NOT NULL DEFAULT 0,
  budget_is_simulated boolean NOT NULL DEFAULT true,
  source text NOT NULL DEFAULT 'dataset');

CREATE TABLE interactions (
  interaction_id text PRIMARY KEY, attempt_id text, origin_interaction_id text,
  brand_id text REFERENCES brands, contact_id text REFERENCES contacts,
  sponsor_campaign_id text REFERENCES campaigns, owner_id text REFERENCES team,
  channel text, event_type text NOT NULL, outcome text, summary text,
  occurred_at timestamptz NOT NULL, source text NOT NULL DEFAULT 'dataset');

CREATE TABLE brand_qualification (
  history_id text PRIMARY KEY, brand_id text REFERENCES brands,
  qualification_status text NOT NULL, reason text,
  sponsor_campaign_id text REFERENCES campaigns, effective_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'dataset');

CREATE TABLE opportunities (
  opportunity_id text PRIMARY KEY, opportunity_name text NOT NULL,
  brand_id text REFERENCES brands, primary_contact_id text REFERENCES contacts,
  sponsor_campaign_id text REFERENCES campaigns, support_type text, created_at timestamptz,
  source text NOT NULL DEFAULT 'dataset');

CREATE TABLE opportunity_history (
  history_id text PRIMARY KEY, opportunity_id text REFERENCES opportunities,
  brand_id text REFERENCES brands, stage text NOT NULL,
  proposed_value_inr bigint DEFAULT 0, confirmed_value_inr bigint DEFAULT 0,
  owner_id text REFERENCES team, effective_at timestamptz NOT NULL,
  note text, source text NOT NULL DEFAULT 'dataset');

CREATE TABLE activations (
  activation_id text PRIMARY KEY, brand_id text REFERENCES brands,
  opportunity_id text REFERENCES opportunities, attendee_campaign_id text,
  attendee_campaign_name text, activation_note text, linked_at timestamptz);

CREATE TABLE tasks (
  task_id serial PRIMARY KEY, title text NOT NULL, description text,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','blocked','done')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  owner_id text REFERENCES team, due_date date,
  sponsor_campaign_id text REFERENCES campaigns, brand_id text REFERENCES brands,
  opportunity_id text REFERENCES opportunities,
  created_by text NOT NULL DEFAULT 'team', created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE activity_log (
  log_id serial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL,
  action text NOT NULL, entity text, entity_id text, details jsonb);

CREATE TABLE import_log (
  table_name text PRIMARY KEY, source_rows int, unique_rows int, duplicates_removed int);

CREATE INDEX ON interactions (sponsor_campaign_id, occurred_at);
CREATE INDEX ON interactions (brand_id);
CREATE INDEX ON brand_qualification (brand_id, effective_at);
CREATE INDEX ON opportunity_history (opportunity_id, effective_at);
"""
w(SCHEMA)


def insert(table, cols, rows):
    if not rows:
        return
    w(f"INSERT INTO {table} ({', '.join(cols)}) VALUES")
    w(",\n".join("(" + ", ".join(q(v) for v in r) + ")" for r in rows) + ";")


def from_df(table, df, cols, src_cols=None):
    src_cols = src_cols or cols
    insert(table, cols, [tuple(r[c] for c in src_cols) for _, r in df.iterrows()])


# team
team = {}
for df in x.values():
    if "owner_name" in df and "owner_id" in df:
        team.update(dict(zip(df.owner_id, df.owner_name)))
insert("team", ["owner_id", "owner_name"], sorted(team.items()))

ev = x["Event"]
from_df("event_info", ev, list(ev.columns))
from_df("targets", x["Targets"], ["effective_at", "qualified_brands_goal", "confirmed_partnerships_goal", "target_version"])
from_df("brands", x["Brands"], ["brand_id", "brand_name", "industry", "owner_id", "created_at"])
from_df("contacts", x["Sponsor contacts"], ["contact_id", "contact_name", "job_title", "brand_id", "created_at"])

# Simulated budgets (NOT in source data). Plausible INR figures for a student-run festival team.
BUDGET = {  # id: (budget, spend to date)
    "SC01": (40000, 36000),   # email tooling + list research
    "SC02": (15000, 12000),   # alumni meetups, intro coffees
    "SC03": (60000, 55000),   # LinkedIn Sales Navigator seats + InMail
    "SC04": (30000, 24000),   # partner landing page + promotion
    "SC05": (50000, 45000),   # creator referral fees
    "SC06": (10000, 8000),    # revival sequences
}
camp = x["Sponsor campaigns"].copy()
camp["budget_inr"] = camp.sponsor_campaign_id.map(lambda i: BUDGET[i][0])
camp["spend_inr"] = camp.sponsor_campaign_id.map(lambda i: BUDGET[i][1])
camp["status"] = "completed"
from_df("campaigns", camp, ["sponsor_campaign_id", "campaign_name", "channel", "objective", "audience", "owner_id",
                            "planned_start_at", "planned_end_at", "created_at", "status", "budget_inr", "spend_inr"])

imp = []


def dedup(name, df, key):
    u = df.drop_duplicates(key)
    imp.append((name, len(df), len(u), len(df) - len(u)))
    return u


I = dedup("interactions", x["Sponsor interactions"], "interaction_id")
from_df("interactions", I, ["interaction_id", "attempt_id", "origin_interaction_id", "brand_id", "contact_id",
                            "sponsor_campaign_id", "owner_id", "channel", "event_type", "outcome", "summary", "occurred_at"])
Q = dedup("brand_qualification", x["Brand qualification"], "history_id")
from_df("brand_qualification", Q, ["history_id", "brand_id", "qualification_status", "reason", "sponsor_campaign_id", "effective_at"])
O = x["Partner opportunities"]
from_df("opportunities", O, ["opportunity_id", "opportunity_name", "brand_id", "primary_contact_id",
                             "sponsor_campaign_id", "support_type", "created_at"])
H = dedup("opportunity_history", x["Opportunity history"], "history_id")
from_df("opportunity_history", H, ["history_id", "opportunity_id", "brand_id", "stage", "proposed_value_inr",
                                   "confirmed_value_inr", "owner_id", "effective_at"])
from_df("activations", x["Sponsor activations"], ["activation_id", "brand_id", "opportunity_id", "attendee_campaign_id",
                                                  "attendee_campaign_name", "activation_note", "linked_at"])
for n, df in [("brands", x["Brands"]), ("contacts", x["Sponsor contacts"]), ("opportunities", O)]:
    imp.append((n, len(df), len(df), 0))
insert("import_log", ["table_name", "source_rows", "unique_rows", "duplicates_removed"], imp)

# Simulated starter tasks (flagged created_by='seed_simulated').
TASKS = [
    ("Close the 8 negotiating deals before the event", "Daily check-ins on every opportunity still in negotiating; aim to convert at least 4 to hit the 28-partnership goal.", "in_progress", "high", "T01", "2025-04-08", None),
    ("Shift cold-email effort to warm introductions", "Brand Discovery Email has 224 attempts and 0 confirmed partners. Pause new cold sends and ask alumni for 10 more introductions.", "todo", "high", "T02", "2025-03-25", "SC01"),
    ("Ask confirmed partners for referrals", "Each confirmed partner to be asked for 2 brand introductions.", "todo", "medium", "T05", "2025-03-28", "SC05"),
    ("Audit LinkedIn qualified-but-stalled brands", "10 qualified brands from LinkedIn but no confirmations; review proposals and pricing.", "todo", "medium", "T01", "2025-03-30", "SC03"),
    ("Promote the partner interest form", "Inbound form converts best. Add form link to all festival social posts.", "done", "medium", "T02", "2025-03-10", "SC04"),
]
insert("tasks", ["title", "description", "status", "priority", "owner_id", "due_date", "sponsor_campaign_id", "created_by", "created_at"],
       [t + ("seed_simulated", pd.Timestamp("2025-03-15 09:00")) for t in TASKS])
w("INSERT INTO activity_log (actor, action, entity, details) VALUES ('system', 'seed', 'database', '{\"note\": \"Loaded original Sponsor Dataset\"}');")

open(out, "w").write("\n".join(lines) + "\n")
print("wrote", out, sum(len(l) for l in lines), "chars; import log:", imp)
