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

1. Create a Supabase project. Open **SQL Editor** and run `supabase/migrations/001_init.sql`.
2. In Supabase, choose **Connect** and copy the **Transaction pooler** connection string.
3. Push this folder to GitHub and import the repository in Vercel.
4. In Vercel, add these environment variables, then deploy:
   - `DATABASE_URL`: the connection string from step 2, with your database password in it
   - `APP_SECRET`: a new 32+ character random value (see `.env.example`). Never change it after launch, because existing private codes would stop working.
   - `NEXT_PUBLIC_SITE_URL`: only if you use your own domain, for example `https://example.com`
5. Make a box on a real phone, share it on WhatsApp and check the preview.
