// Shared helper for all admin pages: attaches the saved token to every
// request and bounces back to the login page if the session is invalid.

function getToken(){
  return localStorage.getItem('pk_admin_token');
}

function requireLogin(){
  if(!getToken()){
    window.location.href = 'index.html';
  }
}

async function authedFetch(url, options = {}){
  const token = getToken();
  const headers = Object.assign({}, options.headers, {
    'Authorization': `Bearer ${token}`,
  });
  if(options.body && !headers['Content-Type']){
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, Object.assign({}, options, { headers }));

  if(res.status === 401){
    localStorage.removeItem('pk_admin_token');
    window.location.href = 'index.html';
    throw new Error('Session expired.');
  }

  return res;
}

function logout(){
  localStorage.removeItem('pk_admin_token');
  window.location.href = 'index.html';
}

function escapeHtml(str){
  if(str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function timeAgo(dateStr){
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if(mins < 1) return 'just now';
  if(mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if(hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if(days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

requireLogin();
