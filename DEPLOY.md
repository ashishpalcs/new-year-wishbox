# Put Wish Box online: step by step

You will use three free accounts: **GitHub** holds the code, **Supabase** holds the
boxes and gifts, and **Vercel** runs the website. Menu names on these sites can
change a little over time.

Keep a private note open. You will save two secrets in it: a **database address** and an **app secret**.
Never put either one in GitHub, a chat or a screenshot.

---

## Step 1. Create the database (Supabase)

1. Go to <https://supabase.com>, sign in and choose **New project**.
2. Name it `wishbox`.
3. Set a database password using **only letters and numbers**, at least 20 of them.
   Symbols such as `@` or `#` can break the address in step 3. Save the password in your note.
4. Choose the region closest to your friends. For India, choose **Mumbai**.
5. Create the project and wait until it is ready.

## Step 2. Create the tables

1. In Supabase, open **SQL Editor** and start a new query.
2. Open `supabase/migrations/001_init.sql` from this project, copy everything, paste it and choose **Run**.
3. Start another new query and do the same with `supabase/migrations/002_cards.sql`,
   then once more with `supabase/migrations/003_custom_cards.sql`.

If Supabase warns about a query, check that you pasted the whole file. All three files are safe to run again.

**Check:** **Table Editor** shows `boxes`, `gifts` and `rate_limits`, and `gifts` has a `card_design` column.

## Step 3. Copy the database address

1. In Supabase, choose **Connect** at the top of the page.
2. Choose **Transaction pooler** and copy the address. It uses port **6543** and looks like this:

   ```
   postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@something.pooler.supabase.com:6543/postgres
   ```

3. Replace `[YOUR-PASSWORD]`, including the brackets, with your password from step 1.
4. Add `?sslmode=require` to the very end, so the connection is encrypted:

   ```
   postgresql://postgres.abcdefgh:MyPassword123@something.pooler.supabase.com:6543/postgres?sslmode=require
   ```

   If the address already contains a `?`, add `&sslmode=require` instead.
5. Save it in your note as `DATABASE_URL`.

## Step 4. Create the app secret

In a terminal, run:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Save the result in your note as `APP_SECRET`. Do not reuse the one in `.env.local`.

**Never change it after launch.** If you do, every private code stops working and owners lose their boxes.

## Step 5. Put the code on GitHub

1. Go to <https://github.com/new>.
2. Name the repository `new-year-wishbox` and choose **Private**.
3. Do **not** add a README, .gitignore or licence. Choose **Create repository**.
4. In a terminal, in this project's folder, run these with your own GitHub username:

   ```
   git remote add origin https://github.com/YOUR-USERNAME/new-year-wishbox.git
   git push -u origin main
   ```

**Check:** refresh the GitHub page. You should see the files, and there should be **no** `.env.local`.

## Step 6. Deploy on Vercel

1. Go to <https://vercel.com> and sign in with GitHub.
2. Choose **Add New**, then **Project**.
3. Find `new-year-wishbox` and choose **Import**. If it is missing, give Vercel access to that repository when asked.
4. Leave the framework as **Next.js** and do not change the build settings.
5. Open **Environment Variables** and add these two:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the full address from step 3 |
   | `APP_SECRET` | the secret from step 4 |

   Do not add `DB_POOL_SIZE`. It is only for the database on your computer.
6. Choose **Deploy** and wait for it to finish.

## Step 7. Move the site close to the database

Vercel starts new projects in the USA, which makes a database in India slow to reach.

1. In the Vercel project, open **Settings**, then **Functions**, and find **Function Regions**.
2. Choose the region that matches your database. For Mumbai it is **bom1**. Save.
3. Open **Deployments**, open the **...** menu on the newest one and choose **Redeploy**.

## Step 8. Test it before you share it

Use the main address on the Vercel project page, such as `https://your-project.vercel.app`. Do not share
the longer address of a single deployment, because it can ask visitors to log in.

- [ ] Make a box on your phone and save its private code.
- [ ] Send the link to a friend on WhatsApp and check that a preview picture appears.
- [ ] Open the link in a private window, design a card and send a gift.
- [ ] Your box shows "1 gift inside" and no sender name.
- [ ] On another device, open **I have a code** and enter your code. Your box appears.
- [ ] The countdown ends at midnight on 1 January in your time zone.

Then delete the test box from the bottom of the **My box** page and make your real one.

## Optional: use your own domain

1. In Vercel, open **Settings**, then **Domains**, add your domain and follow the instructions.
2. In **Settings**, then **Environment Variables**, add `NEXT_PUBLIC_SITE_URL` with the full address,
   for example `https://example.com`.
3. Redeploy as in step 7.

---

## Updating the site later

```
git add -A
git commit -m "Describe the change"
git push
```

Vercel deploys each push to `main` by itself. If a change adds a file to `supabase/migrations/`,
run that file in Supabase **before** you push.

If an update breaks the site, open **Deployments** in Vercel, find the last one that worked and use
**Instant Rollback** or **Promote** from its **...** menu.

## If something goes wrong

To see the real error, open the project in Vercel and choose **Logs**.

| What you see | What to do |
|---|---|
| "This page did not load", or making a box fails | Check `DATABASE_URL` and `APP_SECRET` in Vercel, then redeploy. New values only apply after a redeploy. |
| Logs say `password authentication failed` | The password in `DATABASE_URL` is wrong, or the brackets are still there. |
| Logs say `relation "boxes" does not exist` | Run `001_init.sql` (step 2). |
| Making a box works but sending a gift fails | Run `002_cards.sql` and `003_custom_cards.sql` (step 2). |
| Logs say `APP_SECRET must be set` | Add `APP_SECRET` with at least 32 characters, then redeploy. |
| Friends are asked to log in to Vercel | Share the main address from step 8, not a single deployment's address. |
| The site worked before, but nothing loads after a quiet period | Free Supabase projects can be paused when unused. Open the project in Supabase and restore it. |
