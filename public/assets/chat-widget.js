// Property Kare live chat widget.
// Injects its own markup so every page just needs one <script> include.

(function(){
  const GREETING = "Hi! I'm the Property Kare assistant. Ask me about listings in Bahadurabad, Korangi, or any of our other areas — I'll do my best to help, or connect you with our team.";
  const STORAGE_KEY = 'pk_chat_history';

  let conversation = [];
  let isOpen = false;
  let isSending = false;

  // ---------- Build markup ----------
  const bubble = document.createElement('button');
  bubble.id = 'pk-chat-bubble';
  bubble.setAttribute('aria-label', 'Open live chat');
  bubble.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
    </svg>
    <span class="pk-chat-dot"></span>
  `;
  document.body.appendChild(bubble);

  const win = document.createElement('div');
  win.id = 'pk-chat-window';
  win.innerHTML = `
    <div id="pk-chat-header">
      <div>
        <div class="pk-chat-title">Property Kare</div>
        <div class="pk-chat-sub">Usually replies instantly</div>
      </div>
      <button id="pk-chat-close" aria-label="Close chat">&times;</button>
    </div>
    <div id="pk-chat-messages"></div>
    <div id="pk-chat-whatsapp-cta">
      <span>Prefer to talk directly?</span>
      <a href="#" target="_blank" rel="noopener">Continue on WhatsApp</a>
    </div>
    <div id="pk-chat-input-row">
      <textarea id="pk-chat-input" rows="1" placeholder="Type a message..."></textarea>
      <button id="pk-chat-send">Send</button>
    </div>
  `;
  document.body.appendChild(win);

  const messagesEl = document.getElementById('pk-chat-messages');
  const inputEl = document.getElementById('pk-chat-input');
  const sendBtn = document.getElementById('pk-chat-send');
  const closeBtn = document.getElementById('pk-chat-close');
  const whatsappCta = document.getElementById('pk-chat-whatsapp-cta');
  const whatsappLink = whatsappCta.querySelector('a');

  // ---------- Helpers ----------
  function escapeHtml(str){
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function addMessage(role, text){
    const div = document.createElement('div');
    div.className = `pk-msg pk-msg-${role === 'user' ? 'user' : 'bot'}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function showTyping(){
    const div = document.createElement('div');
    div.className = 'pk-msg-typing';
    div.id = 'pk-chat-typing-indicator';
    div.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function hideTyping(){
    const el = document.getElementById('pk-chat-typing-indicator');
    if(el) el.remove();
  }

  function showWhatsapp(number, prefillText){
    const defaultNumber = '923002142204';
    const n = number || defaultNumber;
    const text = encodeURIComponent(prefillText || "Hi, I was chatting on the Property Kare website and would like some help.");
    whatsappLink.href = `https://wa.me/${n}?text=${text}`;
    whatsappCta.classList.add('show');
  }

  function saveHistory(){
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(conversation));
    } catch(e){ /* storage unavailable, ignore */ }
  }

  function loadHistory(){
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if(saved) conversation = JSON.parse(saved);
    } catch(e){ conversation = []; }
  }

  // ---------- Open / close ----------
  function openChat(){
    isOpen = true;
    win.classList.add('open');
    bubble.classList.remove('has-greeting');

    if(conversation.length === 0){
      addMessage('assistant', GREETING);
      conversation.push({ role: 'assistant', content: GREETING });
      saveHistory();
    }
    inputEl.focus();
  }

  function closeChat(){
    isOpen = false;
    win.classList.remove('open');
  }

  bubble.addEventListener('click', () => isOpen ? closeChat() : openChat());
  closeBtn.addEventListener('click', closeChat);

  // ---------- Sending messages ----------
  async function sendMessage(){
    const text = inputEl.value.trim();
    if(!text || isSending) return;

    addMessage('user', text);
    conversation.push({ role: 'user', content: text });
    saveHistory();
    inputEl.value = '';
    inputEl.style.height = 'auto';

    isSending = true;
    sendBtn.disabled = true;
    showTyping();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: conversation }),
      });
      const data = await res.json();
      hideTyping();

      if(!res.ok){
        addMessage('assistant', data.error || "Something went wrong. Please try WhatsApp instead.");
        if(data.offerWhatsapp) showWhatsapp(data.whatsappNumber, text);
        return;
      }

      addMessage('assistant', data.reply);
      conversation.push({ role: 'assistant', content: data.reply });
      saveHistory();

      if(data.offerWhatsapp){
        showWhatsapp(data.whatsappNumber, text);
      }
    } catch(err){
      hideTyping();
      addMessage('assistant', "I'm having trouble connecting right now. Please reach us on WhatsApp instead.");
      showWhatsapp(null, text);
    } finally {
      isSending = false;
      sendBtn.disabled = false;
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  inputEl.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' && !e.shiftKey){
      e.preventDefault();
      sendMessage();
    }
  });
  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 100) + 'px';
  });

  // ---------- Init ----------
  loadHistory();
  if(conversation.length > 0){
    conversation.forEach(m => addMessage(m.role === 'user' ? 'user' : 'assistant', m.content));
  } else {
    // Subtle nudge: show the notification dot after a few seconds on first visit
    setTimeout(() => {
      if(!isOpen) bubble.classList.add('has-greeting');
    }, 4000);
  }
})();
