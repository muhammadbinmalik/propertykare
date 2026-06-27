# Property Kare — Website + Backend

This is the complete Property Kare system: the public website (home, listings, about, contact) and an admin backend for managing listings and viewing contact form inquiries.

**New here? Start with `DEPLOYMENT.md`** — it walks through getting this live, step by step, with no coding experience assumed.

## What's inside

```
public/              ← the website anyone can visit
  index.html, about.html, contact.html, listings-*.html
  assets/            ← shared CSS, logo, the listings loader, and the live chat widget
  admin/             ← the password-protected dashboard (you add listings & view inquiries here)

src/                 ← the backend server code
  server.js          ← all the API routes (listings, inquiries, chat, login)
  supabaseClient.js  ← connects to your database
  email.js           ← sends you an email when someone submits the contact form
  chat.js            ← powers the AI live chat widget using your real listings & office info
  auth.js            ← protects the admin-only routes

schema.sql           ← run this once in Supabase to create your database tables
.env.example         ← shows what configuration values you need (copy to .env to test locally)
DEPLOYMENT.md        ← full step-by-step setup guide — read this first
```

## Quick mental model

- **Listings** live in the database, not in the HTML files anymore. The admin dashboard writes to the database; the public pages read from it live.
- **Inquiries** (contact form submissions) also go straight into the database, and trigger an email to you.
- **Live chat**: visitors chat with an AI that knows your real listings and office details. If it can't help, it hands off to WhatsApp with the visitor's question pre-filled — you answer directly on WhatsApp, no separate inbox.
- Nothing here runs by itself — it needs to be deployed (see `DEPLOYMENT.md`, Part 3) to actually go live and be reachable from the internet.
