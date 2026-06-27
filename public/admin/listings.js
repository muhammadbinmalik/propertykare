let allListings = [];

async function loadListings(){
  try {
    const res = await authedFetch('/api/admin/listings');
    const data = await res.json();
    allListings = data.listings || [];
    renderTable();
  } catch(err){
    document.getElementById('tableWrap').innerHTML =
      `<p class="empty-state">Could not load listings. ${escapeHtml(err.message)}</p>`;
  }
}

function renderTable(){
  const office = document.getElementById('filterOffice').value;
  const type = document.getElementById('filterType').value;
  const status = document.getElementById('filterStatus').value;

  let rows = allListings.filter(l => {
    if(office && l.office !== office) return false;
    if(type && l.listing_type !== type) return false;
    if(status && l.status !== status) return false;
    return true;
  });

  const wrap = document.getElementById('tableWrap');

  if(rows.length === 0){
    wrap.innerHTML = `<p class="empty-state">No listings match these filters yet.</p>`;
    return;
  }

  const tableRows = rows.map(l => `
    <tr>
      <td><strong>${escapeHtml(l.title)}</strong><br><span style="color:var(--ink-soft);font-size:0.8rem;">${escapeHtml(l.area || '')}</span></td>
      <td>${escapeHtml(l.office)}</td>
      <td><span class="badge badge-${l.listing_type.toLowerCase()}">${escapeHtml(l.listing_type)}</span></td>
      <td>${l.price ? 'PKR ' + escapeHtml(l.price) : '<span style="color:var(--ink-soft)">On request</span>'}</td>
      <td><span class="badge badge-${l.status.toLowerCase()}">${escapeHtml(l.status)}</span></td>
      <td>
        <div class="row-actions">
          <button class="btn btn-sm" onclick="editListing(${l.id})">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteListing(${l.id})">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Office</th>
          <th>Type</th>
          <th>Price</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  `;
}

['filterOffice', 'filterType', 'filterStatus'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderTable);
});

// ---------- Modal: add / edit ----------
const modalOverlay = document.getElementById('modalOverlay');
const listingForm = document.getElementById('listingForm');
const formError = document.getElementById('formError');

document.getElementById('addListingBtn').addEventListener('click', () => {
  openModal('Add Listing');
});

function openModal(title, listing = null){
  document.getElementById('modalTitle').textContent = title;
  formError.classList.remove('show');
  listingForm.reset();
  document.getElementById('listingId').value = '';

  if(listing){
    document.getElementById('listingId').value = listing.id;
    document.getElementById('office').value = listing.office;
    document.getElementById('listing_type').value = listing.listing_type;
    document.getElementById('title').value = listing.title;
    document.getElementById('price').value = listing.price || '';
    document.getElementById('area').value = listing.area || '';
    document.getElementById('beds').value = listing.beds || '';
    document.getElementById('baths').value = listing.baths || '';
    document.getElementById('size').value = listing.size || '';
    document.getElementById('description').value = listing.description || '';
    document.getElementById('photo_url_1').value = listing.photo_url_1 || '';
    document.getElementById('photo_url_2').value = listing.photo_url_2 || '';
    document.getElementById('photo_url_3').value = listing.photo_url_3 || '';
    document.getElementById('status').value = listing.status;
  }

  modalOverlay.classList.add('show');
}

function closeModal(){
  modalOverlay.classList.remove('show');
}

function editListing(id){
  const listing = allListings.find(l => l.id === id);
  if(listing) openModal('Edit Listing', listing);
}

listingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById('saveBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';
  formError.classList.remove('show');

  const id = document.getElementById('listingId').value;
  const payload = {
    office: document.getElementById('office').value,
    listing_type: document.getElementById('listing_type').value,
    title: document.getElementById('title').value,
    price: document.getElementById('price').value,
    area: document.getElementById('area').value,
    beds: document.getElementById('beds').value,
    baths: document.getElementById('baths').value,
    size: document.getElementById('size').value,
    description: document.getElementById('description').value,
    photo_url_1: document.getElementById('photo_url_1').value,
    photo_url_2: document.getElementById('photo_url_2').value,
    photo_url_3: document.getElementById('photo_url_3').value,
    status: document.getElementById('status').value,
  };

  try {
    const url = id ? `/api/admin/listings/${id}` : '/api/admin/listings';
    const method = id ? 'PUT' : 'POST';
    const res = await authedFetch(url, { method, body: JSON.stringify(payload) });
    const data = await res.json();

    if(!res.ok) throw new Error(data.error || 'Could not save listing.');

    closeModal();
    await loadListings();
  } catch(err){
    formError.textContent = err.message;
    formError.classList.add('show');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Listing';
  }
});

async function deleteListing(id){
  const listing = allListings.find(l => l.id === id);
  if(!confirm(`Delete "${listing ? listing.title : 'this listing'}"? This cannot be undone.`)) return;

  try {
    const res = await authedFetch(`/api/admin/listings/${id}`, { method: 'DELETE' });
    if(!res.ok){
      const data = await res.json();
      throw new Error(data.error || 'Could not delete listing.');
    }
    await loadListings();
  } catch(err){
    alert(err.message);
  }
}

loadListings();
