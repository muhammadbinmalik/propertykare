let allInquiries = [];

async function loadInquiries(){
  try {
    const res = await authedFetch('/api/admin/inquiries');
    const data = await res.json();
    allInquiries = data.inquiries || [];
    renderTable();
  } catch(err){
    document.getElementById('tableWrap').innerHTML =
      `<p class="empty-state">Could not load inquiries. ${escapeHtml(err.message)}</p>`;
  }
}

function renderTable(){
  const status = document.getElementById('filterStatus').value;
  let rows = allInquiries.filter(i => !status || i.status === status);

  const newCount = allInquiries.filter(i => i.status === 'New').length;
  document.getElementById('inquiryCount').textContent =
    `${allInquiries.length} total · ${newCount} new`;

  const wrap = document.getElementById('tableWrap');

  if(rows.length === 0){
    wrap.innerHTML = `<p class="empty-state">No inquiries yet. They'll show up here as soon as someone submits the contact form.</p>`;
    return;
  }

  const tableRows = rows.map(i => `
    <tr class="${i.status === 'New' ? 'new-row' : ''}">
      <td><strong>${escapeHtml(i.name)}</strong></td>
      <td><a href="tel:${escapeHtml(i.phone)}" style="color:var(--brick);font-weight:600;">${escapeHtml(i.phone)}</a></td>
      <td>${escapeHtml(i.interest || '—')}</td>
      <td style="max-width:260px;">${escapeHtml(i.message || '—')}</td>
      <td style="white-space:nowrap;">${timeAgo(i.created_at)}</td>
      <td>
        <select onchange="updateStatus(${i.id}, this.value)" style="padding:5px 8px;font-size:0.78rem;border:1px solid #C9BFAE;">
          <option value="New" ${i.status === 'New' ? 'selected' : ''}>New</option>
          <option value="Contacted" ${i.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
          <option value="Closed" ${i.status === 'Closed' ? 'selected' : ''}>Closed</option>
        </select>
      </td>
      <td>
        <button class="btn btn-sm btn-danger" onclick="deleteInquiry(${i.id})">Delete</button>
      </td>
    </tr>
  `).join('');

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Phone</th>
          <th>Interested In</th>
          <th>Message</th>
          <th>Received</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>${tableRows}</tbody>
    </table>
  `;
}

document.getElementById('filterStatus').addEventListener('change', renderTable);

async function updateStatus(id, status){
  try {
    const res = await authedFetch(`/api/admin/inquiries/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    if(!res.ok){
      const data = await res.json();
      throw new Error(data.error || 'Could not update status.');
    }
    const inquiry = allInquiries.find(i => i.id === id);
    if(inquiry) inquiry.status = status;
    renderTable();
  } catch(err){
    alert(err.message);
    await loadInquiries();
  }
}

async function deleteInquiry(id){
  if(!confirm('Delete this inquiry? This cannot be undone.')) return;
  try {
    const res = await authedFetch(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
    if(!res.ok){
      const data = await res.json();
      throw new Error(data.error || 'Could not delete inquiry.');
    }
    await loadInquiries();
  } catch(err){
    alert(err.message);
  }
}

loadInquiries();
// Refresh automatically every 60 seconds so new inquiries show up without a manual reload
setInterval(loadInquiries, 60000);
