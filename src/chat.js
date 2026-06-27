const Anthropic = require('@anthropic-ai/sdk');
const supabase = require('./supabaseClient');

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

// Property Kare's office facts — kept here so the AI never invents addresses,
// phone numbers, or coverage areas. Update this if office details change.
const OFFICE_FACTS = `
PROPERTY KARE — Karachi real estate company, operating since the 1990s.

BAHADURABAD OFFICE (Residential — Buy & Rent)
Address: Shop No. 2, Empire Square, Jamaluddin Afghani Road, Bahadurabad, Karachi
Covers: Bahadurabad, KMCHS, PECHS, KCHS, SMCHS, MACHS, KACHS, KDA Scheme 1, KDA Officers, and adjoining societies
Phone: 021-34127698, 021-34127699, 0300-2508512, 0300-2395264

KORANGI OFFICE (Commercial & Industrial — Buy, Rent, Lease)
Address: LS-1, 1st Floor, Sector 15, Main Korangi Industrial Area Road, Karachi
Covers: All Sectors of Korangi Industrial Area, Korangi Creek Industrial Area, Landhi Industrial Area, Port Qasim Industrial Area, and Mehran Town
Phone — Sale: 0300-2142204 · Rent: 0304-2872118, 0300-8209499 · Mehran Town dedicated line: 0333-2560335
`.trim();

const WHATSAPP_NUMBER = '923002142204'; // Korangi office, default handoff number

async function getActiveListingsSummary(){
  const { data, error } = await supabase
    .from('listings')
    .select('office, listing_type, title, price, beds, baths, size, area, status')
    .eq('status', 'Active')
    .order('created_at', { ascending: false })
    .limit(60); // keep prompt size reasonable

  if (error || !data || data.length === 0) {
    return 'No live listings are loaded right now — encourage the visitor to share what they need so the office can follow up directly.';
  }

  return data.map(l => {
    const bits = [l.office, l.listing_type, l.title];
    if (l.beds) bits.push(`${l.beds} bed`);
    if (l.baths) bits.push(`${l.baths} bath`);
    if (l.size) bits.push(l.size);
    if (l.area) bits.push(l.area);
    if (l.price) bits.push(`PKR ${l.price}`);
    return `- ${bits.join(' | ')}`;
  }).join('\n');
}

function buildSystemPrompt(listingsSummary){
  return `You are the live chat assistant on the Property Kare website, a real estate company in Karachi, Pakistan, operating since the 1990s.

Your job:
1. Answer visitor questions using ONLY the office facts and listings below — never invent prices, addresses, phone numbers, or property details that aren't listed here.
2. Be warm, brief, and direct — this is a chat widget, not an essay. 2-4 sentences per reply unless listing multiple properties.
3. If a visitor's question can't be answered from what's below (exact pricing not listed, negotiation, scheduling a viewing, anything specific to their situation), say so honestly and offer to connect them with the office on WhatsApp.
4. If the visitor seems ready to move forward (wants to view a property, discuss a deal, or you don't have enough information), proactively suggest continuing on WhatsApp.
5. Never make up listings, availability, or commitments on behalf of Property Kare.

OFFICE FACTS:
${OFFICE_FACTS}

CURRENT ACTIVE LISTINGS (live from the database):
${listingsSummary}

When you cannot fully help or the visitor wants to proceed, end your reply by clearly suggesting: "I can connect you directly with our team on WhatsApp for this." Do not fabricate a WhatsApp link yourself — the website will show a WhatsApp button automatically whenever needed.`;
}

/**
 * Sends the conversation to Claude and returns its reply plus whether
 * a WhatsApp handoff should be offered.
 * @param {Array<{role: 'user'|'assistant', content: string}>} messages
 */
async function getChatReply(messages){
  if (!anthropic) {
    return {
      reply: "Our live chat assistant isn't available right now — please reach us directly on WhatsApp or by phone.",
      offerWhatsapp: true,
    };
  }

  const listingsSummary = await getActiveListingsSummary();
  const systemPrompt = buildSystemPrompt(listingsSummary);

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    system: systemPrompt,
    messages: messages.map(m => ({ role: m.role, content: m.content })),
  });

  const reply = response.content
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('\n')
    .trim();

  // Simple heuristic: if Claude's own reply signals a handoff, surface the WhatsApp button.
  const offerWhatsapp = /whatsapp|connect you|our team|call (us|the office)/i.test(reply);

  return { reply, offerWhatsapp };
}

module.exports = { getChatReply, WHATSAPP_NUMBER };
