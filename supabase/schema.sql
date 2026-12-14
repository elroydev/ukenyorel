create table if not exists donations (
  stripe_payment_intent_id text primary key,
  amount_cents integer not null default 0,
  amount_usd numeric generated always as (amount_cents / 100.0) stored,
  currency text not null default 'usd',
  platform text,
  username text,
  discord text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists donations_created_at_idx on donations (created_at desc);

alter table donations enable row level security;
