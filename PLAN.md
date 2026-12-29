# New Year Wish Box: plan

## The idea

Every gift is a light. Sending one raises a paper lantern into the night sky above a friend's box, so a loved
box has a sky full of lights, and nobody can tell whose light is whose. At midnight on 1 January the box opens,
and each gift turns out to hold a card.

The model is known from Christmas tree sites such as https://abeto.app/. The artwork, words and music here are our own.

## What people can do

| Person | Flow |
|---|---|
| **Owner** | Dress a box and name it → save a private code → share the link → watch lanterns arrive → open the gifts one after another at midnight → answer, thank, keep |
| **Friend** | Open the link → pick a gift → choose a card or make one → write, and perhaps add a photo, a voice wish and a promise → seal it. No account needed |
| **Friend, afterwards** | Can take the gift back until midnight, sees the owner's answer on the same phone, and can make a box of their own |
| **Anyone** | Make a card and send it by its own link. It arrives in an envelope and opens with its song |

- **Before midnight** the owner sees the gifts, how many there are and a countdown, but no card, name or message.
- **Visitors** see the box and the number of gifts, never who sent them.
- **Without a name** means that no name is saved at all.

### Which New Year?

Opening time is set when a box is made, in the owner's time zone, which can be changed on the form.

- Made from February to December: opens at 00:00 on the next 1 January.
- Made in January: that midnight has passed, so gifts can be opened as they arrive.

## Sharing on WhatsApp

- **The link** carries a picture of the owner's own box or of the sender's own card. The phone that makes it draws
  that picture, because phones have every script; pictures drawn on a server broke Hindi names. Where a phone cannot,
  a ready-made picture from `public/preview/` is used. WhatsApp needs it to be small, so it stays under 100 kB.
- **Status** gets a 9:16 picture, or a short video with music where the phone can make one. A chat gets a 4:5 picture.
  They are drawn on the phone and never sent to the site.
- iPhones drop either the picture or its text when both are shared, so there the link is copied instead, to be pasted.
- Names are left out of card pictures for a Status unless switched on, because a Status is public.

## Technical approach

Next.js (App Router, TypeScript), Tailwind CSS, Zod, Supabase Postgres, hosted on Vercel. Few packages on purpose:
`canvas-confetti` for one burst, `mediabunny` to write video files, `uqr` for QR codes. Artwork is SVG in the code,
music is played from notes by the browser, and there are no downloads for either.

```
supabase/migrations/         the database, in order
src/app/                     pages: home, create, b/[slug] (friends), my-box (owner), card, c/[slug] (a sent card)
src/app/actions.ts           everything that changes data
src/app/api/                 the clock, new gifts, answers, pictures and voices
src/lib/store.ts             every database query
src/lib/options.ts           every colour, design, sticker and limit
src/lib/music.ts, songs.ts   the songs and the player
src/lib/poster/              pictures and videos for sharing
src/lib/voice.ts, photo.ts   voice wishes and photos
src/components/art/          the drawings
```

### Database

- **boxes:** slug, owner, line for friends, look, time zone, opening time, hash of the private code
- **gifts:** box, kind of gift, card, message, promise, sender (empty if anonymous), when it was opened, the owner's answer
- **cards:** cards sent on their own; they stop opening after about four months and are then deleted
- **media:** photos, voice wishes and link previews, apart from the rest so that lists never load them
- **rate_limits:** counts of recent actions

### Rules that must not change

1. The browser never talks to Supabase. Row Level Security is on with no public policies.
2. What is in a gift is withheld by the server until the box opens, not just hidden on screen. One query reads it,
   and it checks the owner and the time.
3. The private code is 12 random characters, stored only as a keyed hash. Entering it sets a signed, HTTP-only cookie.
   A new code ends the sessions on all other phones. There is no email or login, so a lost code cannot be recovered; the phone that made the box remembers it, and the
   owner is asked to keep it before anything else.
4. `APP_SECRET` never changes after launch. All codes depend on it.
5. A gift has an id made by the friend's phone, so sending it again after a lost signal never makes two. Until it
   is opened, the version sent last counts.
6. Actions are rate limited by a scrambled network address, which is deleted after a day. A right code always works.
7. Text is shown as text only. Photos and voices are checked byte by byte and served under one fixed type.
8. Box and card pages stay out of search engines.
9. Migrations only add things, so the version that is online keeps working while a new one is put in place.

### Look and sound

Wine-red night, gold and warm accents, **no blue anywhere**. Drawn for phones first. Everything that moves stands
still for people who ask their phone for less motion. A different song plays on each visit, with an off switch that
is remembered; every card can carry a song, or a tune its sender made.

## Limits

500 gifts in a box, 500 characters in a wish, 15 seconds of voice, photos of about 100 kB. The free database holds
500 MB: from 340 MB of photos and voices on, new photos and voices are left out while wishes in words still arrive.

## Checks

- **Unit tests:** opening times, codes, form rules, songs, the voice format, pictures, and every database query with
  its privacy rule.
- **Full journeys in Chrome:** a box from making to deleting, midnight with the pages open, a lost signal, a card by
  its link, wrong codes, and the preview above a link.
- **By hand, on real phones:** a WhatsApp Status from Android and iPhone, sound after the first tap on an iPhone,
  drawing and dragging stickers, a photo and a voice wish, and a rehearsal of midnight.
