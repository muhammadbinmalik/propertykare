# Property Kare — Backend Setup & Deployment Guide

This turns your website from static pages into a real system: you can add/edit/delete listings from an admin dashboard, and every contact form submission lands in an inbox you can check, with an email alert sent to you instantly.

Follow these steps in order. None of them require coding knowledge — just careful copying and pasting.

---

## Part 1 — Create your database (Supabase)

1. Go to **https://supabase.com** and sign up (free).
2. Click **New Project**. Name it `property-kare`, set a database password (save it somewhere safe), choose a region close to Pakistan (Singapore is usually best), and click **Create**. Wait a minute or two while it sets up.
3. Once it's ready, click **SQL Editor** in the left sidebar, then **New Query**.
4. Open the `schema.sql` file included in this project, copy its **entire contents**, paste it into the SQL editor, and click **Run**.
5. You should see "Success. No rows returned." That means your 3 tables (listings, inquiries, admin_users) were created.
6. Now click **Project Settings** (gear icon) → **API**. You'll need two values from this page in Part 3:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **service_role key** (under "Project API keys" — click "Reveal" to see it. Keep this secret, never share it publicly.)

---

## Part 2 — Set up email alerts (Gmail)

1. Create a new Gmail account dedicated to this (e.g. `propertykarewebsite@gmail.com`) — don't use your personal one.
2. Turn on 2-Step Verification: Google Account → **Security** → **2-Step Verification** → follow the steps.
3. Once that's on, go to **Security** → search for **App Passwords** (or visit https://myaccount.google.com/apppasswords).
4. Create a new App Password — name it "Property Kare Website" — and Google will show you a **16-character code**. Copy it immediately (you won't see it again).
5. Keep this code safe — you'll paste it into Railway in Part 3 as `NOTIFY_EMAIL_PASS`.

---

## Part 2.5 — Set up the live chat (Claude AI)

This powers the chat bubble visitors see on every page. It answers using your real listings and office info, and offers a WhatsApp handoff when it can't help further.

1. Go to **https://console.anthropic.com/** and sign up if you haven't already.
2. Go to **API Keys** → **Create Key**. Name it "Property Kare Website" and copy the key (starts with `sk-ant-...`).
3. This has a small ongoing cost based on how much the chat is used (typically very low for a small business site) — you'll see usage and billing in the same console.
4. Keep this key safe — you'll paste it into Railway in Part 3 as `ANTHROPIC_API_KEY`.

If you skip this step, the chat widget still works — it'll just show a polite "unavailable" message and offer the WhatsApp button instead of an AI reply.

---

## Part 3 — Deploy the backend (Railway)

1. Go to **https://railway.app** and sign up (free tier is enough to start).
2. Click **New Project** → **Deploy from GitHub repo**. (If you don't have the code on GitHub yet, see "Getting the code onto GitHub" below first, then come back here.)
3. Select your `propertykare-backend` repository.
4. Railway will try to deploy immediately — that's fine, it'll fail until we add the variables below, which is expected.
5. Click on your new service → **Variables** tab → **Raw Editor**, and paste this in, replacing every placeholder with your real values from Parts 1 and 2:

```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here
JWT_SECRET=make-up-a-long-random-string-of-letters-and-numbers
NOTIFY_EMAIL_USER=propertykarewebsite@gmail.com
NOTIFY_EMAIL_PASS=your-16-character-app-password
NOTIFY_EMAIL_TO=propertykarewebsite@gmail.com
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

   For `JWT_SECRET`, just type 40+ random characters — mash your keyboard, or use a sentence nobody would guess, like `pk-Karachi-1990s-realestate-x7g2mQ`.

6. Click **Deploy**. After a minute, Railway will give you a live URL like `https://propertykare-backend-production.up.railway.app`. This is your real, live website from now on.

---

## Part 4 — Create your admin login (one-time)

This step creates the *only* time you can ever do this — after your first admin account is created, the setup route locks itself permanently for security.

1. Once deployed, open this URL in your browser (replace with your actual Railway URL), or use a tool like **Postman**, or simply ask Claude to run this for you by pasting your Railway URL:

   `https://YOUR-RAILWAY-URL.up.railway.app/api/auth/setup`

   This needs to be a **POST** request with this body:
   ```json
   { "email": "you@example.com", "password": "choose-a-strong-password-8plus-characters" }
   ```

   The easiest way if you're not familiar with this: come back to this chat, give Claude your Railway URL, and ask it to set up your admin account for you with the email and password you want.

2. Once that's done, go to:

   `https://YOUR-RAILWAY-URL.up.railway.app/admin/`

   and log in with the email and password you just created.

---

## Part 5 — Using the dashboard

- **Listings** tab: click **+ Add Listing**, fill in the details, save. It appears on the live website within seconds — no redeploying needed.
- **Inquiries** tab: every contact form submission appears here automatically, newest first, highlighted until you mark it "Contacted" or "Closed." You'll also get an email the moment someone submits.
- The dashboard works from your phone's browser too — just visit `/admin/` on your Railway URL and log in.

---

## Part 6 — The live chat widget

Every visitor sees a chat bubble in the bottom-right corner of every page. When they open it:

1. The AI answers using your real listings (pulled live from the database) and your office details — it won't invent prices or addresses that aren't actually in your system.
2. If it can't fully help, or the visitor wants to move forward (book a viewing, negotiate, etc.), it shows a **"Continue on WhatsApp"** button that opens a chat with your number, with their question already typed in.
3. You don't need to do anything to "receive" these chats — the visitor reaches you on WhatsApp the same way as if they'd messaged you directly. There's no separate inbox for this (unlike Inquiries, which does have a dashboard).
4. The chat remembers the conversation if the visitor moves between pages on your site, but starts fresh if they close the browser tab.

To change what the AI knows or how it behaves, the office facts it relies on live in `src/chat.js` near the top of the file — ask Claude to update that file if your office details change.

---

## Getting the code onto GitHub (if you haven't already)

If this is your first time, the simplest path:
1. Create a free account at **https://github.com**.
2. Create a new repository called `propertykare-backend`.
3. Upload all the files from this project folder using GitHub's "Upload files" button in the browser (drag and drop the whole folder contents).
4. Come back to Railway Part 3 step 2 and connect to this repository.

---

## Adding WhatsApp alerts later

When you're ready, this requires a Twilio or Meta WhatsApp Business API account (paid, per-message). Once you have one, come back to this chat and Claude can wire it into `src/email.js` (or a new `src/whatsapp.js`) alongside the existing email alert — both can run side by side.

---

## Costs summary

| Service | Cost |
|---|---|
| Supabase (database) | Free for this scale |
| Railway (hosting) | Free tier covers light traffic; a few dollars/month if traffic grows |
| Gmail (email alerts) | Free |
| Claude API (live chat) | Usage-based, typically low for a small business site — set a budget alert in the Anthropic console if you want to cap it |
| WhatsApp alerts (later, optional) | Paid — per-message, varies by provider |

---

## If something goes wrong

- **Site loads but listings don't show**: check Railway's Variables tab — `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` are the most common typos.
- **Can't log into /admin/**: make sure you completed Part 4 exactly once — if you get "Admin already set up," your account already exists, just log in normally.
- **No email arriving**: double check the App Password (Part 2) was copied without spaces, and that 2-Step Verification is actually turned on for that Gmail account.
- Bring any error message back to this chat — Claude can read Railway's deploy logs with you and help debug.
