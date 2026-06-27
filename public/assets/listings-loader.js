// Fetches real listings from the backend API and renders them into the
// listing grid, replacing the static placeholder cards. Falls back to
// showing a friendly message if the backend is unreachable, so the page
// never breaks even if the API is briefly down.
//
// Each listings page sets `window.PK_OFFICE` before including this script,
// e.g. <script>window.PK_OFFICE = 'Korangi';</script>

(async function(){
  const office = window.PK_OFFICE;
  const grid = document.getElementById('listingGrid');
  if(!grid || !office) return;

  grid.innerHTML = '<p style="padding:40px;color:var(--ink-soft);grid-column:1/-1;">Loading listings...</p>';

  try {
    const res = await fetch(`/api/listings?office=${encodeURIComponent(office)}`);
    if(!res.ok) throw new Error('Could not load listings right now.');
    const data = await res.json();
    renderListings(data.listings || []);
  } catch(err){
    grid.innerHTML = `<p style="padding:40px;color:var(--ink-soft);grid-column:1/-1;">Listings are temporarily unavailable. Please <a href="contact.html" style="color:var(--brick);font-weight:600;">contact us directly</a> for current availability.</p>`;
  }

  function escapeHtml(str){
    if(str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderListings(listings){
    if(listings.length === 0){
      grid.innerHTML = `<p style="padding:40px;color:var(--ink-soft);grid-column:1/-1;">No listings here just yet — check back soon, or <a href="contact.html" style="color:var(--brick);font-weight:600;">tell us what you're looking for</a> and we'll reach out directly.</p>`;
      return;
    }

    grid.innerHTML = listings.map(l => {
      const typeKey = l.listing_type.toLowerCase(); // sale, rent, lease
      const isResidential = l.office === 'Bahadurabad';
      const tagClass = isResidential ? '' : 'commercial';

      const metaParts = [];
      if(l.beds) metaParts.push(`${escapeHtml(l.beds)} Bed`);
      if(l.baths) metaParts.push(`${escapeHtml(l.baths)} Bath`);
      if(l.size) metaParts.push(escapeHtml(l.size));
      if(l.area) metaParts.push(escapeHtml(l.area));

      const photo = l.photo_url_1
        ? `<img src="${escapeHtml(l.photo_url_1)}" alt="${escapeHtml(l.title)}" style="width:100%;height:100%;object-fit:cover;">`
        : 'Photo coming soon';

      const price = l.price ? `PKR ${escapeHtml(l.price)}` : 'PKR — Price on request';

      return `
        <div class="listing-card" data-type="${typeKey}">
          <div class="listing-photo"><span class="listing-tag ${tagClass}">For ${escapeHtml(l.listing_type)}</span>${photo}</div>
          <div class="listing-body">
            <div class="listing-price">${price}</div>
            <h4>${escapeHtml(l.title)}</h4>
            <div class="listing-meta">${metaParts.map(m => `<span>${m}</span>`).join('')}</div>
            ${l.description ? `<p style="margin-top:10px;font-size:0.85rem;color:var(--ink-soft);">${escapeHtml(l.description)}</p>` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Re-apply whatever filter is currently active (defaults to "all" on first load)
    const activePill = document.querySelector('.filter-pill.active');
    if(activePill && typeof window.applyListingFilter === 'function'){
      window.applyListingFilter(activePill.dataset.filter);
    }
  }
})();
