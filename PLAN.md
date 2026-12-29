# New Year Wish Box: plan

## Context

You want a New Year version of https://abeto.app/. Anyone can create their own wish box and share a link. Friends add a gift with a message, either named or anonymous, and the box opens at New Year.

Abeto's landing page confirms the model: create a tree, return with a code, friends leave gifts with messages, open on 25 December. Its inner screens could not be seen, so the flows below are our own design. We will not copy its artwork or text.

**Your choices:** no rush, 2D illustrated box, opens at midnight on 1 January, Supabase + Vercel.

## What people can do

| Person | Flow |
|---|---|
| **Owner** | Enter name, greeting and box colour → get a share link and a private code → watch gifts arrive → open them after midnight |
| **Friend** | Open the link → pick a gift → design its card → write a message → add a name or choose anonymous → send. No account needed |
| **Friend, afterwards** | Sees "Create your own box", which is how the site spreads |

- **Before midnight:** the owner sees the gifts, how many there are and a countdown, but not the cards, names or messages.
- **After midnight:** fireworks play, then the owner taps each gift to read it.
- **Visitors** see the box and its gifts, never the names or messages.
- **Anonymous** means no name is saved at all. The form says so.

### Which New Year?

Opening time is calculated when a box is created, using the owner's time zone:

- Created February to December: opens at 00:00 on the next 1 January.
- Created in January: that midnight has passed, so gifts can be opened as they arrive.

So the site works whenever it is finished: this January if it is ready, and for 1 January 2028 after that.

## Technical approach

Next.js (App Router, TypeScript), Tailwind CSS, Motion for animation, `canvas-confetti` for fireworks, Zod for validation and Supabase Postgres. Hosted on Vercel.

New folder: `C:\Users\91969\Desktop\new-year-wishbox`

```
PLAN.md                         this plan
supabase/migrations/001_init.sql
src/app/page.tsx                landing
src/app/create/page.tsx         create a box
src/app/open/page.tsx           return with code
src/app/b/[slug]/page.tsx       public box, leave a gift
src/app/my-box/page.tsx         owner view
src/app/b/[slug]/opengraph-image.tsx   WhatsApp/social preview
src/app/actions.ts              server actions
src/lib/{db,auth,unlock,validation,rate-limit}.ts
src/components/{WishBox,Gift,GiftPicker,Countdown,Fireworks,ShareButtons}.tsx
```

### Database

- **boxes:** `id`, `slug` (unique, random), `owner_name`, `greeting`, `theme`, `timezone`, `unlock_at`, `code_hash` (unique), `created_at`
- **gifts:** `id`, `box_id` (deleted with its box), `gift_type`, `message` (max 500), `sender_name` (empty if anonymous), `card_design`, `card_sticker`, `card_font`, `card_title`, `opened_at`, `created_at`
- **rate_limits:** `key`, `window_start`, `count`

### Privacy and safety rules

1. The browser never talks to Supabase. Row Level Security is on with no public policies, and only server code holds the secret key.
2. Messages are withheld by the server until `unlock_at`, not just hidden on screen.
3. The owner code is 12 random characters, shown once and stored only as a keyed hash. Entering it sets a signed, HTTP-only cookie.
4. Creating boxes, sending gifts and trying codes are all rate limited, using a hashed IP address that is deleted after a day.
5. Messages are shown as plain text only. The owner can delete any gift or the whole box.
6. Box pages are marked `noindex` so they stay out of search engines.

**Trade-off:** with no email or login, a lost code cannot be recovered. The create screen therefore has "Copy" and "Send to myself on WhatsApp" buttons, and asks the owner to confirm they saved it.

### Look

Wine-red night sky, gold and warm coral accents, no blue anywhere, and a glowing 3D box. About 8 original SVG gifts: wrapped present, lantern, sparkler, lucky star, sweets, clock, bouquet and envelope. Gifts pile around the box, with paging once there are many. Designed for phones first, with reduced-motion support. A different greeting song plays on each visit, with an off switch that is remembered.

## Build steps

1. **Set up:** create the folder, save this plan as `PLAN.md`, scaffold the project and initialise git.
2. **Data:** migration, database access, unlock-time logic, code hashing and their tests.
3. **Core flow, plain styling:** create → share → leave gift → return with code → open.
4. **Design:** box, gifts, countdown and opening animation.
5. **Sharing:** WhatsApp button, copy link, native share and preview image.
6. **Protection:** rate limits, deletion, error and empty states, short privacy page.
7. **Launch:** deploy, then test on real phones.

**First version leaves out:** real or paid gifts, photo and voice messages, accounts, email reminders and extra languages. Hindi is a good first addition.

## What you need to do

- Create free Supabase and Vercel accounts, then put the keys in `.env.local` yourself. Steps 1 and 2 can start without them.
- Choose a site name and, if you want one, a domain. "Wish Box" is a placeholder.
- Before launch, check the current free-plan terms: whether Supabase pauses inactive projects (this matters for a seasonal site), and whether Vercel's free plan allows a donation button if you add one.

## Verification

- **Unit tests (Vitest):** unlock time for India, New York and Auckland; December, January and February creation dates; invalid time zones; code hashing; message limits.
- **End-to-end tests (Playwright, phone size):** create a box, leave one named and one anonymous gift, return with the code, confirm messages are sealed, move `unlock_at` into the past, then open them.
- **Privacy checks:** before unlock, no network response contains a message; visitor responses never contain names; the public Supabase key cannot read any table; one owner cannot open or delete another's gifts.
- **Manual:** `npm run build` passes, the WhatsApp preview looks right, and the animation is smooth on a low-cost Android phone.
