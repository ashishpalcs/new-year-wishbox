# Wish Box

Make a New Year wish box, share its link, and let friends leave gifts with messages inside.
Messages stay sealed until midnight on 1 January. The design and decisions are in [PLAN.md](PLAN.md).

## Run it on this computer

Needs Node 22 or later. If there is no `.env.local`, copy `.env.example` to it and set `APP_SECRET`.

```
npm install
npm run db:dev     # terminal 1: local database, kept in .data/
npm run dev        # terminal 2: http://localhost:3000
```

## Tests

```
npm test                              # logic, database and privacy rules
npm run build && npm run test:e2e     # full journey in Chrome, phone size
```

## Put it online

Follow [DEPLOY.md](DEPLOY.md), which covers Supabase, GitHub and Vercel step by step.
