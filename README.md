# Wish Box

Make a New Year wish box and share its link. Friends fill it with gifts, each with a card, and everything
stays sealed until midnight on 1 January. Or send a New Year card on its own.

- **Cards:** ready-made ones, or your own with colours, patterns, stickers, drawing, lettering and a tune you made.
- **Inside a card:** a wish, a photo, a wish in your own voice, and a promise on a golden ticket.
- **At midnight:** a last minute, a countdown with bells, the box opens and the year is written in fireworks.
- **WhatsApp:** pictures and short videos for your Status, cards for a chat, and a preview above every link.
- **Private:** no accounts, no tracking. A box shows how many gifts it holds, never who sent them.

The design and the decisions behind it are in [PLAN.md](PLAN.md).

## Run it on this computer

Needs Node 22 or later. If there is no `.env.local`, copy `.env.example` to it and set `APP_SECRET`.

```
npm install
npm run db:dev     # terminal 1: local database, kept in .data/
npm run dev        # terminal 2: http://localhost:3000
```

## Tests

```
npm test                              # rules, songs, voice, pictures, database and privacy
npm run build && npm run test:e2e     # full journeys in Chrome, phone size
```

## Put it online

Follow [DEPLOY.md](DEPLOY.md), which covers Supabase, GitHub and Vercel step by step.
