// ============================================================
// WellCare — app.js  |  ES6+ Single-Page Application Logic
// ============================================================

const API_BASE = '../api';

// ── State ────────────────────────────────────────────────────
let allPatients    = [];
let currentFilter  = 'all';
let searchQuery    = '';
let activeNav      = 'dashboard';

// ── Initialise ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderDate();
  setFilter('all', false);      // set pill UI without fetching
  setNavActive('nav-dashboard');
  fetchPatients();

  // Form listeners
  document.getElementById('admitForm').addEventListener('submit', handleAdmitSubmit);
  document.getElementById('recordForm').addEventListener('submit', handleRecordSubmit);

  // Search: also fetch on Enter
  document.getElementById('searchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') fetchPatients();
  });
});

// ── Date Heading ─────────────────────────────────────────────
function renderDate() {
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('currentDate').textContent =
    new Date().toLocaleDateString('en-IN', opts);
}

// ══════════════════════════════════════════════════════════════
//  API LAYER
// ══════════════════════════════════════════════════════════════

async function fetchPatients() {
  showLoading(true);
  try {
    const params = new URLSearchParams();
    if (searchQuery)              params.set('search', searchQuery);
    if (currentFilter !== 'all') params.set('status', currentFilter);

    const res  = await fetch(`${API_BASE}/get_patients.php?${params}`);
    const json = await res.json();

    if (json.success) {
      allPatients = json.data || [];
      renderAll();
    } else {
      showEmptyState(json.message || 'Failed to load patients.');
    }
  } catch (err) {
    showEmptyState('Cannot reach the server. Make sure XAMPP Apache is running.');
    console.error('[WellCare] fetchPatients:', err);
  } finally {
    showLoading(false);
  }
}

async function handleAdmitSubmit(e) {
  e.preventDefault();
  const btn    = document.getElementById('admitBtn');
  const errEl  = document.getElementById('admitError');
  errEl.classList.add('hidden');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Admitting…';

  try {
    const fd  = new FormData(e.target);
    const res = await fetch(`${API_BASE}/admit_patient.php`, { method: 'POST', body: fd });
    const json = await res.json();

    if (json.success) {
      closeAdmitModal();
      e.target.reset();
      resetDropZone();
      await fetchPatients();
      showToast('✅ ' + json.message, 'success');
    } else {
      errEl.textContent = json.message;
      errEl.classList.remove('hidden');
    }
  } catch (err) {
    errEl.textContent = 'Network error. Please check your connection.';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-plus text-xs"></i> Admit Patient';
  }
}

async function dischargePatient(id, name) {
  if (!confirm(`Discharge patient "${name}"?\n\nThis will record today's date as the discharge date.`)) return;
  try {
    const fd = new FormData();
    fd.append('id', id);
    const res  = await fetch(`${API_BASE}/discharge_patient.php`, { method: 'POST', body: fd });
    const json = await res.json();
    if (json.success) {
      showToast('🏥 ' + json.message, 'success');
      fetchPatients();
    } else {
      showToast('⚠️ ' + json.message, 'error');
    }
  } catch (err) {
    showToast('⚠️ Network error. Please try again.', 'error');
  }
}

async function handleRecordSubmit(e) {
  e.preventDefault();
  const errEl = document.getElementById('recordError');
  errEl.classList.add('hidden');
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Saving…';

  try {
    const fd  = new FormData(e.target);
    const res = await fetch(`${API_BASE}/add_medical_record.php`, { method: 'POST', body: fd });
    const json = await res.json();

    if (json.success) {
      closeRecordModal();
      e.target.reset();
      showToast('📋 ' + json.message, 'success');
      fetchPatients();
    } else {
      errEl.textContent = json.message;
      errEl.classList.remove('hidden');
    }
  } catch (err) {
    errEl.textContent = 'Network error. Please check your connection.';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-file-medical text-xs"></i> Save Medical Record';
  }
}

// ══════════════════════════════════════════════════════════════
//  RENDER ENGINE
// ══════════════════════════════════════════════════════════════

function renderAll() {
  renderStats();
  renderTable();
  renderCards();
}

// ── Stats ─────────────────────────────────────────────────────
function renderStats() {
  const total      = allPatients.length;
  const admitted   = allPatients.filter(p => p.status === 'Admitted').length;
  const discharged = allPatients.filter(p => p.status === 'Discharged').length;
  const rooms      = new Set(
    allPatients.filter(p => p.status === 'Admitted').map(p => p.room_number)
  ).size;

  animateCount('statTotal',      total);
  animateCount('statAdmitted',   admitted);
  animateCount('statDischarged', discharged);
  animateCount('statRooms',      rooms);
}

function animateCount(id, target) {
  const el    = document.getElementById(id);
  const start = parseInt(el.textContent) || 0;
  const diff  = target - start;
  const dur   = 400;
  const startT= performance.now();
  function step(now) {
    const t = Math.min((now - startT) / dur, 1);
    el.textContent = Math.round(start + diff * easeOut(t));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
const easeOut = t => 1 - Math.pow(1 - t, 3);

// ── Desktop Table ─────────────────────────────────────────────
function renderTable() {
  const tbody = document.getElementById('tableBody');
  if (!allPatients.length) { checkEmpty(); return; }

  document.getElementById('emptyState').classList.add('hidden');

  tbody.innerHTML = allPatients.map(p => {
    const avatar  = avatarHTML(p.avatar_url, p.name, 'w-9 h-9 rounded-xl object-cover');
    const badge   = statusBadge(p.status);
    const admitted = fmtDate(p.admission_date);

    const actions = p.status === 'Admitted'
      ? `<button onclick="dischargePatient(${p.id},'${esc(p.name)}')"
                 class="px-3 py-1.5 rounded-xl text-xs font-600 bg-coral text-coralText hover:bg-red-100 transition-all mr-1.5"
                 title="Discharge patient">
           <i class="fas fa-arrow-right-from-bracket mr-1"></i>Discharge
         </button>
         <button onclick="openRecordModal(${p.id},'${esc(p.name)}')"
                 class="px-3 py-1.5 rounded-xl text-xs font-600 bg-lavender text-purple-600 hover:bg-purple-100 transition-all mr-1.5"
                 title="Add medical record">
           <i class="fas fa-file-medical mr-1"></i>Record
         </button>`
      : `<span class="text-xs text-gray-300 font-500">—</span>`;

    const detailsBtn = `<button onclick="openDetailsModal(${p.id})"
            class="px-3 py-1.5 rounded-xl text-xs font-600 bg-cream text-gray-500 hover:bg-gray-100 transition-all"
            title="View details"><i class="fas fa-eye"></i></button>`;

    return `<tr class="tr-hover border-b border-taupe last:border-0 transition-colors">
      <td class="px-6 py-3.5">
        <div class="flex items-center gap-3">
          ${avatar}
          <div>
            <p class="font-600 text-gray-800 text-sm">${esc(p.name)}</p>
            <p class="text-[11px] text-gray-400 font-500">${esc(p.contact)}</p>
          </div>
        </div>
      </td>
      <td class="px-4 py-3.5 text-sm text-gray-600 font-500">${p.age} · ${esc(p.gender)}</td>
      <td class="px-4 py-3.5">
        <span class="px-2.5 py-1 rounded-xl bg-lavender text-purple-700 text-xs font-700">#${p.room_number}</span>
      </td>
      <td class="px-4 py-3.5 text-xs text-gray-400 font-500">${admitted}</td>
      <td class="px-4 py-3.5">${badge}</td>
      <td class="px-4 py-3.5">
        <div class="flex items-center gap-1 flex-wrap">
          ${actions}${detailsBtn}
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── Mobile Cards ──────────────────────────────────────────────
function renderCards() {
  const grid = document.getElementById('cardsView');
  if (!allPatients.length) { grid.innerHTML = ''; return; }

  grid.innerHTML = allPatients.map(p => {
    const avatar  = avatarHTML(p.avatar_url, p.name, 'w-12 h-12 rounded-2xl object-cover shrink-0');
    const badge   = statusBadge(p.status);

    const dischargeBtn = p.status === 'Admitted'
      ? `<button onclick="dischargePatient(${p.id},'${esc(p.name)}')"
                 class="flex-1 py-2 rounded-xl text-xs font-700 bg-coral text-coralText hover:bg-red-100 transition-all">
           <i class="fas fa-arrow-right-from-bracket mr-1"></i>Discharge
         </button>
         <button onclick="openRecordModal(${p.id},'${esc(p.name)}')"
                 class="flex-1 py-2 rounded-xl text-xs font-700 bg-lavender text-purple-600 hover:bg-purple-100 transition-all">
           <i class="fas fa-file-medical mr-1"></i>Record
         </button>`
      : `<span class="text-xs text-gray-300 font-500 px-2">Discharged on ${fmtDate(p.discharge_date)}</span>`;

    return `<div class="mobile-card bg-white border border-taupe rounded-2xl p-4 shadow-sm">
      <div class="flex items-center gap-3 mb-3">
        ${avatar}
        <div class="flex-1 min-w-0">
          <p class="font-700 text-gray-800 text-sm truncate">${esc(p.name)}</p>
          <p class="text-[11px] text-gray-400 font-500">${p.age} · ${esc(p.gender)} · Room <strong>#${p.room_number}</strong></p>
        </div>
        ${badge}
      </div>
      <div class="text-[11px] text-gray-400 mb-3 font-500">
        <i class="fas fa-calendar-days mr-1"></i>Admitted: ${fmtDate(p.admission_date)}
        <span class="mx-2 text-gray-200">|</span>
        <i class="fas fa-phone mr-1"></i>${esc(p.contact)}
      </div>
      <div class="flex gap-2 flex-wrap">
        ${dischargeBtn}
        <button onclick="openDetailsModal(${p.id})"
                class="py-2 px-3 rounded-xl text-xs font-700 bg-cream text-gray-500 hover:bg-gray-100 transition-all">
          <i class="fas fa-eye"></i>
        </button>
      </div>
    </div>`;
  }).join('');
}

// ── Patient Details Modal ─────────────────────────────────────
function openDetailsModal(id) {
  const p = allPatients.find(x => x.id === id);
  if (!p) return;

  const avatar = avatarHTML(p.avatar_url, p.name, 'w-20 h-20 rounded-2xl object-cover border-2 border-taupe');
  const records = (p.medical_records || []);

  const timeline = records.length
    ? records.map(r => `
        <div class="pl-5 border-l-2 border-taupe relative">
          <div class="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-apricot border-2 border-white shadow-sm"></div>
          <p class="text-[10px] text-gray-400 font-600 mb-0.5">${fmtDate(r.date)} · ${esc(r.doctor_name)}</p>
          <p class="text-sm font-700 text-gray-800">${esc(r.diagnosis)}</p>
          <p class="text-xs text-gray-500 mt-0.5"><span class="font-600">Tx:</span> ${esc(r.treatment)}</p>
          ${r.notes ? `<p class="text-xs text-gray-400 mt-1 italic">${esc(r.notes)}</p>` : ''}
        </div>`).join('')
    : `<p class="text-xs text-gray-300 italic">No medical records on file.</p>`;

  document.getElementById('detailsBox').innerHTML = `
    <div class="sticky top-0 bg-white rounded-t-3xl px-6 py-4 border-b border-taupe flex items-center justify-between z-10">
      <h3 class="text-base font-700 text-gray-800">Patient Profile</h3>
      <button onclick="closeDetailsModal()"
              class="w-8 h-8 rounded-xl bg-cream hover:bg-gray-100 flex items-center justify-center transition-colors">
        <i class="fas fa-xmark text-gray-400"></i>
      </button>
    </div>
    <div class="px-6 py-5">
      <!-- Profile row -->
      <div class="flex items-center gap-4 mb-6">
        ${avatar}
        <div>
          <h4 class="text-lg font-800 text-gray-800">${esc(p.name)}</h4>
          <p class="text-sm text-gray-400 font-500">${p.age} yrs · ${esc(p.gender)}</p>
          <div class="mt-1">${statusBadge(p.status)}</div>
        </div>
      </div>

      <!-- Info grid -->
      <div class="grid grid-cols-2 gap-3 mb-5 text-sm">
        ${infoChip('fa-phone',          'Contact',   p.contact)}
        ${infoChip('fa-door-open',      'Room',      '#' + p.room_number)}
        ${infoChip('fa-calendar-check', 'Admitted',  fmtDate(p.admission_date))}
        ${infoChip('fa-calendar-xmark', 'Discharged',p.discharge_date ? fmtDate(p.discharge_date) : '—')}
      </div>

      <!-- Medical History -->
      <div class="flex items-center justify-between mb-3">
        <p class="text-xs font-700 text-gray-400 uppercase tracking-widest">Medical History</p>
        ${p.status === 'Admitted'
          ? `<button onclick="closeDetailsModal();openRecordModal(${p.id},'${esc(p.name)}')"
                     class="text-xs font-700 text-purple-500 hover:text-purple-700 transition-colors">
               <i class="fas fa-plus mr-1"></i>Add Record
             </button>`
          : ''}
      </div>
      <div class="space-y-4">${timeline}</div>
    </div>`;

  showModal('detailsModal');
}

function infoChip(icon, label, value) {
  return `<div class="bg-cream rounded-2xl px-4 py-3 border border-taupe">
    <p class="text-[10px] font-700 text-gray-400 uppercase tracking-widest mb-1">
      <i class="fas ${icon} mr-1"></i>${label}
    </p>
    <p class="text-sm font-600 text-gray-700 truncate">${esc(String(value))}</p>
  </div>`;
}

// ══════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════

function avatarHTML(url, name, classes) {
  if (url) {
    return `<img src="../${url}" alt="${esc(name)}" class="${classes}"
                 onerror="this.replaceWith(avatarFallback('${esc(name)}','${classes}'))" />`;
  }
  return avatarFallbackEl(name, classes);
}

function avatarFallbackEl(name, classes) {
  const initials = name.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const colours  = ['#FFDAB9','#E6E6FA','#E0FFF0','#FFD8CC','#d4f0ff'];
  const bg       = colours[name.charCodeAt(0) % colours.length];
  const el = document.createElement('div');
  el.className   = classes + ' flex items-center justify-center font-700 text-sm text-gray-600 shrink-0';
  el.style.cssText = `background:${bg};border:1px solid #EBE5DC;`;
  el.textContent = initials;
  return el;
}

// Called from img onerror attribute – returns an element and replaces the img
window.avatarFallback = function(name, classes) {
  return avatarFallbackEl(name, classes);
};

function statusBadge(status) {
  return status === 'Admitted'
    ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-700
                    bg-mint text-mintText border border-mint">
         <span class="w-1.5 h-1.5 rounded-full bg-mintText"></span>Admitted
       </span>`
    : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-700
                    bg-coral text-coralText border border-coral">
         <span class="w-1.5 h-1.5 rounded-full bg-coralText"></span>Discharged
       </span>`;
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return isNaN(d) ? dateStr : d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

// ══════════════════════════════════════════════════════════════
//  FILTERING & SEARCH
// ══════════════════════════════════════════════════════════════

function setFilter(value, fetch = true) {
  currentFilter = value;
  document.querySelectorAll('.filter-pill').forEach(el => el.classList.remove('pill-active'));
  const active = document.getElementById(`pill-${value}`);
  if (active) active.classList.add('pill-active');
  if (fetch) fetchPatients();
}

function onSearch(value) {
  searchQuery = value.trim();
  // Debounce
  clearTimeout(window._searchTimer);
  window._searchTimer = setTimeout(fetchPatients, 380);
}

function setView(filter) {
  setFilter(filter);
  const map = { all: 'nav-dashboard', Admitted: 'nav-admitted', Discharged: 'nav-discharged' };
  setNavActive(map[filter] || 'nav-dashboard');
  closeSidebar();
}

function setNavActive(id) {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.remove('nav-item-active');
    el.classList.add('text-gray-500');
  });
  const el = document.getElementById(id);
  if (el) { el.classList.add('nav-item-active'); el.classList.remove('text-gray-500'); }
}

// ══════════════════════════════════════════════════════════════
//  UI STATE HELPERS
// ══════════════════════════════════════════════════════════════

function showLoading(show) {
  document.getElementById('loadingState').classList.toggle('hidden', !show);
  document.getElementById('tableView').classList.toggle('hidden',  show);
  document.getElementById('cardsView').classList.toggle('hidden',  show);
  if (show) document.getElementById('emptyState').classList.add('hidden');
}

function checkEmpty() {
  const empty = document.getElementById('emptyState');
  if (!allPatients.length) {
    empty.classList.remove('hidden');
    document.getElementById('emptyMsg').textContent =
      searchQuery ? `No results for "${searchQuery}"` : 'No patients found';
  } else {
    empty.classList.add('hidden');
  }
}

function showEmptyState(msg) {
  showLoading(false);
  document.getElementById('emptyState').classList.remove('hidden');
  document.getElementById('emptyMsg').textContent = msg;
  document.getElementById('tableBody').innerHTML = '';
  document.getElementById('cardsView').innerHTML = '';
}

// ── Toast ─────────────────────────────────────────────────────
let _toastTimer;
function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-2xl shadow-lg
    text-sm font-600 text-white pointer-events-none flex items-center gap-2 whitespace-nowrap
    ${type === 'success' ? 'bg-mintText' : 'bg-coralText'}`;
  el.style.opacity = '1';
  el.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(8px)';
  }, 3500);
}

// ── Modals ────────────────────────────────────────────────────
function showModal(id)  { document.getElementById(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function hideModal(id)  { document.getElementById(id).classList.add('hidden');    document.body.style.overflow = ''; }

function openAdmitModal()   { showModal('admitModal'); }
function closeAdmitModal()  { hideModal('admitModal'); document.getElementById('admitError').classList.add('hidden'); }

function openRecordModal(id, name) {
  document.getElementById('recordPatientId').value = id;
  document.getElementById('recordPatientName').textContent = name;
  document.getElementById('recordError').classList.add('hidden');
  document.getElementById('recordForm').reset();
  document.getElementById('recordPatientId').value = id;
  showModal('recordModal');
}
function closeRecordModal() { hideModal('recordModal'); }

function openDetailsModal(id) { showModal('detailsModal'); openDetailsModal._id = id; /* rendered inline above */ }
function closeDetailsModal()  { hideModal('detailsModal'); }

// ── Sidebar (mobile) ──────────────────────────────────────────
function openSidebar() {
  document.getElementById('sidebar').classList.remove('-translate-x-full');
  document.getElementById('mobileOverlay').classList.remove('hidden');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.add('-translate-x-full');
  document.getElementById('mobileOverlay').classList.add('hidden');
}

// ══════════════════════════════════════════════════════════════
//  AVATAR DRAG & DROP
// ══════════════════════════════════════════════════════════════

function previewAvatar(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  const url  = URL.createObjectURL(file);
  document.getElementById('avatarPreview').src  = url;
  document.getElementById('previewFilename').textContent = file.name;
  document.getElementById('dropPlaceholder').classList.add('hidden');
  document.getElementById('dropPreview').classList.remove('hidden');
  document.getElementById('dropPreview').classList.add('flex');
}

function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('dropZone').classList.add('drop-active');
}
function handleDragLeave(e) {
  document.getElementById('dropZone').classList.remove('drop-active');
}
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('dropZone').classList.remove('drop-active');
  const file = e.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) {
    const input = document.getElementById('avatarInput');
    const dt    = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    previewAvatar(input);
  }
}

function resetDropZone() {
  document.getElementById('dropPlaceholder').classList.remove('hidden');
  document.getElementById('dropPreview').classList.add('hidden');
  document.getElementById('dropPreview').classList.remove('flex');
  document.getElementById('avatarPreview').src = '';
  document.getElementById('avatarInput').value = '';
}
