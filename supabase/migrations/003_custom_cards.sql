-- Cards made from scratch, and a song for each card. Safe to run more than once.
alter table gifts add column if not exists card_custom jsonb; -- null = a ready-made card
alter table gifts add column if not exists card_song text not null default 'none';
