-- Box looks, richer cards, photos, voice wishes, promises, thank-yous, link
-- previews, and cards sent on their own. Only adds things, so the version of the
-- site that is already live keeps working. Safe to run more than once.
alter table boxes add column if not exists look jsonb; -- null = use "theme"
-- Raised with every new private code, which signs out all other phones.
alter table boxes add column if not exists session_version int not null default 0;

-- The whole card. The older card_ columns still get the nearest older design, so
-- an earlier version of the site can always show the gift.
alter table gifts add column if not exists card    jsonb;
alter table gifts add column if not exists promise text check (char_length(promise) between 1 and 60);
alter table gifts add column if not exists reply   text; -- a reaction from the owner, null = none yet

-- A voice wish may come without words.
alter table gifts drop constraint if exists gifts_message_check;
alter table gifts add constraint gifts_message_check check (char_length(message) <= 500);

-- A New Year card sent on its own. Anyone with its link can open it.
create table if not exists cards (
  id          uuid primary key,
  slug        text not null unique,
  card        jsonb not null,
  to_name     text not null default '' check (char_length(to_name) <= 40),
  message     text not null default '' check (char_length(message) <= 500),
  sender_name text not null check (char_length(sender_name) between 1 and 40),
  promise     text check (char_length(promise) between 1 and 60),
  created_at  timestamptz not null default now()
);
create index if not exists cards_created_idx on cards (created_at);

-- Photos, voice wishes and link previews, kept apart so that lists never load them.
create table if not exists media (
  id      uuid primary key default gen_random_uuid(),
  box_id  uuid references boxes (id) on delete cascade,
  gift_id uuid references gifts (id) on delete cascade,
  card_id uuid references cards (id) on delete cascade,
  kind    text not null check (kind in ('photo', 'voice', 'preview')),
  bytes   bytea not null check (octet_length(bytes) between 1 and 160000),
  check (num_nonnulls(box_id, gift_id, card_id) = 1)
);
create unique index if not exists media_box_idx  on media (box_id, kind);
create unique index if not exists media_gift_idx on media (gift_id, kind);
create unique index if not exists media_card_idx on media (card_id, kind);
alter table media alter column bytes set storage external; -- already compressed

-- As for the other tables: only the site's server may touch these.
alter table cards enable row level security;
alter table media enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on cards, media from %I', r);
    end if;
  end loop;
end $$;
