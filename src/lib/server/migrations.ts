// Append only: each entry runs once, in order. PRAGMA user_version counts them.
export const MIGRATIONS: string[] = [
`
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  lang TEXT NOT NULL DEFAULT 'de',
  stripe_customer_id TEXT UNIQUE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
) STRICT;

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
) STRICT;

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  kind TEXT NOT NULL CHECK (kind IN ('kit','mail-in','digital')),
  status TEXT NOT NULL,
  total INTEGER NOT NULL,
  cart TEXT NOT NULL,
  lines TEXT NOT NULL,
  lang TEXT NOT NULL,
  access_key TEXT NOT NULL,
  ship_to TEXT,
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent TEXT,
  refunded INTEGER NOT NULL DEFAULT 0,
  tracking TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  shipped_at TEXT
) STRICT;
CREATE INDEX orders_member ON orders(member_id, created_at);
CREATE TABLE order_events (
  id INTEGER PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE entitlements (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  order_id TEXT REFERENCES orders(id),
  service TEXT NOT NULL CHECK (service IN ('streamproxy','llm','vpn','backup','mail')),
  plan TEXT NOT NULL,
  price INTEGER NOT NULL,
  interval TEXT NOT NULL CHECK (interval IN ('month','year')),
  status TEXT NOT NULL CHECK (status IN ('active','past_due','cancelling','ended')),
  period_end TEXT,
  stripe_subscription_id TEXT,
  stripe_item_id TEXT,
  source TEXT NOT NULL DEFAULT 'stripe',
  created_at TEXT NOT NULL,
  ended_at TEXT
) STRICT;
CREATE INDEX entitlements_member ON entitlements(member_id, service, status);
CREATE UNIQUE INDEX entitlements_live ON entitlements(member_id, service) WHERE status <> 'ended';

CREATE TABLE machines (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  label TEXT NOT NULL,
  hostname TEXT NOT NULL DEFAULT '',
  ssh_host_public_key TEXT NOT NULL DEFAULT '',
  neo_version TEXT NOT NULL DEFAULT '',
  plugin_prefix TEXT NOT NULL DEFAULT '',
  token_hash TEXT NOT NULL UNIQUE,
  is_public INTEGER NOT NULL DEFAULT 0,
  applied_hash TEXT,
  applied_services TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'enrolled',
  last_error TEXT,
  last_heartbeat_at TEXT,
  enrolled_at TEXT NOT NULL,
  revoked_at TEXT
) STRICT;
CREATE UNIQUE INDEX machines_public ON machines(member_id) WHERE is_public = 1 AND revoked_at IS NULL;
CREATE TABLE pairing_tokens (
  token_hash TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
) STRICT;

CREATE TABLE vpn_accounts (
  member_id TEXT PRIMARY KEY REFERENCES members(id),
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  api_key TEXT NOT NULL,
  devices TEXT NOT NULL DEFAULT '[]',
  ports TEXT NOT NULL DEFAULT '[]',
  expires_at TEXT,
  mock INTEGER NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
CREATE TABLE machine_vpn_slots (
  machine_id TEXT PRIMARY KEY REFERENCES machines(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id),
  slot INTEGER NOT NULL,
  device TEXT NOT NULL,
  private_key TEXT NOT NULL,
  preshared_key TEXT NOT NULL,
  addresses TEXT NOT NULL UNIQUE,
  countries TEXT NOT NULL,
  forwarded_port INTEGER NOT NULL UNIQUE,
  mock INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (member_id, slot)
) STRICT;

CREATE TABLE tunnels (
  member_id TEXT PRIMARY KEY REFERENCES members(id),
  name TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL,
  status TEXT NOT NULL,
  synced_domains TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE backup_accounts (
  member_id TEXT PRIMARY KEY REFERENCES members(id),
  target TEXT NOT NULL CHECK (target IN ('ssh','store')),
  host TEXT NOT NULL,
  username TEXT NOT NULL,
  extra_options TEXT NOT NULL DEFAULT '',
  quota_gb INTEGER NOT NULL,
  authorized_machines TEXT NOT NULL DEFAULT '[]',
  mock INTEGER NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE domains (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL REFERENCES members(id),
  order_id TEXT REFERENCES orders(id),
  kind TEXT NOT NULL CHECK (kind IN ('registered','external')),
  status TEXT NOT NULL CHECK (status IN ('pending','active','expired','failed')),
  price INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT,
  reminded_for TEXT,
  mock INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
) STRICT;
CREATE TABLE dns_records (
  id INTEGER PRIMARY KEY,
  domain TEXT NOT NULL REFERENCES domains(name) ON DELETE CASCADE,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  value TEXT NOT NULL,
  priority INTEGER,
  ttl INTEGER NOT NULL DEFAULT 3600,
  state TEXT NOT NULL CHECK (state IN ('live','simulated','manual')),
  updated_at TEXT NOT NULL,
  UNIQUE (domain, type, name, value)
) STRICT;

CREATE TABLE mailboxes (
  member_id TEXT PRIMARY KEY REFERENCES members(id),
  domain TEXT NOT NULL,
  address TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  imap_host TEXT NOT NULL,
  imap_port INTEGER NOT NULL,
  smtp_host TEXT NOT NULL,
  smtp_port INTEGER NOT NULL,
  dns TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL,
  mock INTEGER NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE llm_keys (
  member_id TEXT PRIMARY KEY REFERENCES members(id),
  key_hash TEXT NOT NULL UNIQUE,
  key_sealed TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
-- Costs in micro-CHF (1/1 000 000). billed = what counts against the budget.
CREATE TABLE llm_usage (
  id INTEGER PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  month TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL,
  completion_tokens INTEGER NOT NULL,
  upstream_micro INTEGER NOT NULL,
  billed_micro INTEGER NOT NULL,
  estimated INTEGER NOT NULL DEFAULT 0,
  mock INTEGER NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX llm_usage_month ON llm_usage(member_id, month);
CREATE TABLE llm_topups (
  id INTEGER PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  month TEXT NOT NULL,
  amount INTEGER NOT NULL,
  order_id TEXT UNIQUE,
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE webhook_events (
  stripe_event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  error TEXT,
  received_at TEXT NOT NULL
) STRICT;

CREATE TABLE jobs (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  dedupe TEXT NOT NULL UNIQUE,
  member_id TEXT REFERENCES members(id),
  payload TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','running','done','action','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  run_after TEXT NOT NULL,
  message TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX jobs_due ON jobs(status, run_after);

CREATE TABLE ledger_entries (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('income','expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  -- Positive in its own column; a refund is negative income.
  amount INTEGER NOT NULL,
  counterparty TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  source_ref TEXT UNIQUE,
  estimated INTEGER NOT NULL DEFAULT 0,
  receipt TEXT,
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX ledger_date ON ledger_entries(date);

CREATE TABLE outbox (
  id INTEGER PRIMARY KEY,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  status TEXT NOT NULL,
  error TEXT,
  created_at TEXT NOT NULL
) STRICT;
CREATE TABLE provider_log (
  id INTEGER PRIMARY KEY,
  provider TEXT NOT NULL,
  mode TEXT NOT NULL,
  action TEXT NOT NULL,
  request TEXT NOT NULL,
  response TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
CREATE TABLE calendar_events (
  uid TEXT PRIMARY KEY,
  order_id TEXT REFERENCES orders(id),
  title TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
`
];
