-- Safe to run more than once.
create table if not exists boxes (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  owner_name  text not null check (char_length(owner_name) between 1 and 40),
  greeting    text not null default '' check (char_length(greeting) <= 160),
  theme       text not null,
  timezone    text not null,
  unlock_at   timestamptz not null,
  code_hash   text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists gifts (
  id          uuid primary key default gen_random_uuid(),
  box_id      uuid not null references boxes (id) on delete cascade,
  gift_type   text not null,
  message     text not null check (char_length(message) between 1 and 500),
  sender_name text check (char_length(sender_name) between 1 and 40), -- null = anonymous
  opened_at   timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists gifts_box_idx on gifts (box_id, created_at desc);

create table if not exists rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        integer not null default 1,
  primary key (key, window_start)
);
create index if not exists rate_limits_window_idx on rate_limits (window_start);

-- Only the site's server may touch these tables. Row Level Security with no
-- policies shuts out Supabase's public API; the revokes are a second lock.
alter table boxes enable row level security;
alter table gifts enable row level security;
alter table rate_limits enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on boxes, gifts, rate_limits from %I', r);
    end if;
  end loop;
end $$;
