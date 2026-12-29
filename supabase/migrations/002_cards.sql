-- Custom gift cards. Safe to run more than once.
alter table gifts add column if not exists card_design  text not null default 'gold';
alter table gifts add column if not exists card_sticker text not null default 'sparkle';
alter table gifts add column if not exists card_font    text not null default 'hand';
alter table gifts add column if not exists card_title   text not null default 'Happy New Year'
  check (char_length(card_title) between 1 and 40);

-- These box colours were replaced.
update boxes set theme = 'emerald' where theme = 'teal';
update boxes set theme = 'rose' where theme = 'violet';
