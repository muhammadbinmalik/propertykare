require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

const supabase = require('./supabaseClient');
const { requireAuth } = require('./auth');
const { sendInquiryNotification } = require('./email');
const { getChatReply, WHATSAPP_NUMBER } = require('./chat');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Prevent abuse of the public contact form (max 10 submissions per 15 min per IP)
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many submissions. Please try again later.' },
});

// Prevent brute-forcing the admin login (max 10 attempts per 15 min per IP)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Please try again later.' },
});

// Keep chat usage (and its cost) bounded per visitor
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: "You've sent a lot of messages — please try again in a few minutes, or continue on WhatsApp." },
});

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ============================================================
// AUTH ROUTES
// ============================================================

// One-time setup route to create the admin account.
// IMPORTANT: this route disables itself after the first admin is created.
app.post('/api/auth/setup', async (req, res) => {
  try {
    const { data: existing } = await supabase.from('admin_users').select('id').limit(1);
    if (existing && existing.length > 0) {
      return res.status(403).json({ error: 'Admin already set up. This route is now disabled.' });
    }

    const { email, password } = req.body;
    if (!email || !password || password.length < 8) {
      return res.status(400).json({ error: 'Email and a password of at least 8 characters are required.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const { error } = await supabase.from('admin_users').insert({ email, password_hash });
    if (error) throw error;

    res.json({ success: true, message: 'Admin account created. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create admin account.' });
  }
});

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required.' });
    }

    const { data: user, error } = await supabase
      .from('admin_users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: '30d',
    });

    res.json({ success: true, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

// ============================================================
// LISTINGS ROUTES
// ============================================================

// PUBLIC: anyone (the website) can read active listings, optionally filtered
app.get('/api/listings', async (req, res) => {
  try {
    const { office, listing_type, status } = req.query;
    let query = supabase.from('listings').select('*').order('created_at', { ascending: false });

    if (office) query = query.eq('office', office);
    if (listing_type) query = query.eq('listing_type', listing_type);
    query = query.eq('status', status || 'Active');

    const { data, error } = await query;
    if (error) throw error;
    res.json({ listings: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch listings.' });
  }
});

// ADMIN ONLY: get every listing regardless of status, for the admin dashboard
app.get('/api/admin/listings', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ listings: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch listings.' });
  }
});

// ADMIN ONLY: create a new listing
app.post('/api/admin/listings', requireAuth, async (req, res) => {
  try {
    const {
      office, listing_type, title, price, beds, baths,
      size, area, description, photo_url_1, photo_url_2, photo_url_3, status
    } = req.body;

    if (!office || !listing_type || !title) {
      return res.status(400).json({ error: 'Office, listing type, and title are required.' });
    }

    const { data, error } = await supabase
      .from('listings')
      .insert({
        office, listing_type, title, price, beds, baths,
        size, area, description, photo_url_1, photo_url_2, photo_url_3,
        status: status || 'Active',
      })
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, listing: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create listing.' });
  }
});

// ADMIN ONLY: update an existing listing
app.put('/api/admin/listings/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates.id;
    delete updates.created_at;

    const { data, error } = await supabase
      .from('listings')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, listing: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update listing.' });
  }
});

// ADMIN ONLY: delete a listing
app.delete('/api/admin/listings/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete listing.' });
  }
});

// ============================================================
// LIVE CHAT ROUTES
// ============================================================

// PUBLIC: the chat widget sends the conversation so far and gets a reply.
// The browser keeps the conversation history client-side and resends it
// each time — the server itself stores nothing about the conversation.
app.post('/api/chat', chatLimiter, async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'No message provided.' });
    }
    if (messages.length > 40) {
      return res.status(400).json({ error: 'Conversation too long for this chat. Please continue on WhatsApp.' });
    }

    const { reply, offerWhatsapp } = await getChatReply(messages);
    res.json({ reply, offerWhatsapp, whatsappNumber: WHATSAPP_NUMBER });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({
      error: "Something went wrong on our end. You're welcome to continue on WhatsApp instead.",
      offerWhatsapp: true,
      whatsappNumber: WHATSAPP_NUMBER,
    });
  }
});

// ============================================================
// INQUIRY (CONTACT FORM) ROUTES
// ============================================================

// PUBLIC: the website's contact form submits here
app.post('/api/inquiries', contactLimiter, async (req, res) => {
  try {
    const { name, phone, interest, message } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone number are required.' });
    }

    const { data, error } = await supabase
      .from('inquiries')
      .insert({ name, phone, interest, message })
      .select()
      .single();

    if (error) throw error;

    // Send email notification, but don't fail the request if email fails
    try {
      await sendInquiryNotification(data);
    } catch (emailErr) {
      console.error('Email notification failed:', emailErr);
    }

    res.json({ success: true, message: "Thanks — we've received your message and will be in touch." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not submit your message. Please call us directly.' });
  }
});

// ADMIN ONLY: view all inquiries
app.get('/api/admin/inquiries', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ inquiries: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not fetch inquiries.' });
  }
});

// ADMIN ONLY: update inquiry status (New / Contacted / Closed)
app.put('/api/admin/inquiries/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const { data, error } = await supabase
      .from('inquiries')
      .update({ status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, inquiry: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update inquiry.' });
  }
});

// ADMIN ONLY: delete an inquiry
app.delete('/api/admin/inquiries/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('inquiries').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete inquiry.' });
  }
});

app.listen(PORT, () => {
  console.log(`Property Kare backend running on port ${PORT}`);
});
