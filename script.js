/* ════════════════════════════════════════════════════════════
   PARTY SPLIT  ·  script.js
   ════════════════════════════════════════════════════════════ */

/* ─── STATE ───────────────────────────────────────────────── */
let people = [];  // [{ id, name }]
let items  = [];  // [{ id, name, price, participants:[], payer }]

/* ─── DOM REFS ────────────────────────────────────────────── */
const personInput         = document.getElementById('personInput');
const addPersonBtn        = document.getElementById('addPersonBtn');
const peopleList          = document.getElementById('peopleList');
const peopleCount         = document.getElementById('peopleCount');

const itemNameInput       = document.getElementById('itemNameInput');
const itemPriceInput      = document.getElementById('itemPriceInput');
const addItemBtn          = document.getElementById('addItemBtn');
const itemList            = document.getElementById('itemList');
const itemCount           = document.getElementById('itemCount');
const participantsSection = document.getElementById('participantsSection');
const participantCheckboxes = document.getElementById('participantCheckboxes');
const payerRadios         = document.getElementById('payerRadios');
const addPeopleHint       = document.getElementById('addPeopleHint');

const summaryGrid         = document.getElementById('summaryGrid');
const transactionsWrap    = document.getElementById('transactionsWrap');
const transactionList     = document.getElementById('transactionList');
const totalBadge          = document.getElementById('totalBadge');
const totalAmount         = document.getElementById('totalAmount');
const noItemsHint         = document.getElementById('noItemsHint');

const themeToggle         = document.getElementById('themeToggle');
const themeIcon           = document.getElementById('themeIcon');
const themeLabel          = document.getElementById('themeLabel');
const downloadBtn         = document.getElementById('downloadBtn');
const toast               = document.getElementById('toast');

/* ─── UNIQUE ID HELPER ────────────────────────────────────── */
const uid = () => Math.random().toString(36).slice(2, 9);

/* ─── CURRENCY FORMAT ─────────────────────────────────────── */
const fmt = (n) => `฿${Number(n).toFixed(2)}`;

/* ──────────────────────────────────────────────────────────
   THEME
   ────────────────────────────────────────────────────────── */
function initTheme() {
  const saved = localStorage.getItem('partysplit-theme') || 'dark';
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'light') {
    themeIcon.textContent  = '🌙';
    themeLabel.textContent = 'Dark';
  } else {
    themeIcon.textContent  = '☀️';
    themeLabel.textContent = 'Light';
  }
  localStorage.setItem('partysplit-theme', theme);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* ──────────────────────────────────────────────────────────
   TOAST NOTIFICATIONS
   ────────────────────────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ──────────────────────────────────────────────────────────
   PEOPLE
   ────────────────────────────────────────────────────────── */

/** Render a single person tag in the UI */
function renderPersonTag(person) {
  const initials = person.name.slice(0, 2).toUpperCase();

  const tag = document.createElement('div');
  tag.className = 'person-tag';
  tag.dataset.id = person.id;

  tag.innerHTML = `
    <span class="avatar">${initials}</span>
    <span class="name">${escHtml(person.name)}</span>
    <button class="remove-btn" aria-label="Remove ${escHtml(person.name)}">×</button>
  `;

  tag.querySelector('.remove-btn').addEventListener('click', () => removePerson(person.id));
  peopleList.appendChild(tag);
}

/** Add a new person from the input field */
function addPerson() {
  const name = personInput.value.trim();
  if (!name) { showToast('⚠️ Please enter a name'); return; }
  if (people.find(p => p.name.toLowerCase() === name.toLowerCase())) {
    showToast('⚠️ That name is already added');
    return;
  }

  const person = { id: uid(), name };
  people.push(person);
  renderPersonTag(person);

  personInput.value = '';
  personInput.focus();

  updatePeopleCount();
  updateParticipantControls();
  updateResults();
  showToast(`✅ ${name} added!`);
}

/** Remove a person and all items they are part of */
function removePerson(id) {
  const person = people.find(p => p.id === id);
  if (!person) return;

  // Remove from state
  people = people.filter(p => p.id !== id);

  // Remove items that only had this person as participant
  items = items.filter(item => {
    const remaining = item.participants.filter(pid => pid !== id);
    if (remaining.length === 0) return false;
    item.participants = remaining;
    if (item.payer === id) item.payer = remaining[0];
    return true;
  });

  // Remove tag from DOM
  const tag = peopleList.querySelector(`[data-id="${id}"]`);
  if (tag) {
    tag.style.transform = 'scale(0.8)';
    tag.style.opacity   = '0';
    tag.style.transition = 'all 0.2s ease';
    setTimeout(() => tag.remove(), 200);
  }

  updatePeopleCount();
  renderAllItems();
  updateParticipantControls();
  updateResults();
  showToast(`🗑️ ${person.name} removed`);
}

function updatePeopleCount() {
  peopleCount.textContent = `${people.length} ${people.length === 1 ? 'person' : 'people'}`;
}

/* ──────────────────────────────────────────────────────────
   ITEM PARTICIPANT CONTROLS
   Builds the checkbox grid and payer radio buttons
   ────────────────────────────────────────────────────────── */
function updateParticipantControls() {
  const show = people.length >= 2;

  participantsSection.classList.toggle('hidden', !show);
  addPeopleHint.classList.toggle('hidden', show);

  if (!show) return;

  // Remember current selections
  const prevChecked = getSelectedParticipants();
  const prevPayer   = getSelectedPayer();

  // ── Checkboxes ──
  participantCheckboxes.innerHTML = '';
  people.forEach(person => {
    const label = document.createElement('label');
    label.className = 'check-label';
    label.setAttribute('for', `chk-${person.id}`);

    const cb = document.createElement('input');
    cb.type  = 'checkbox';
    cb.id    = `chk-${person.id}`;
    cb.value = person.id;
    // Pre-select if was selected before (or default: all checked)
    cb.checked = prevChecked.length ? prevChecked.includes(person.id) : true;
    if (cb.checked) label.classList.add('selected');

    cb.addEventListener('change', () => {
      label.classList.toggle('selected', cb.checked);
    });

    label.appendChild(cb);
    label.appendChild(document.createTextNode(person.name));
    participantCheckboxes.appendChild(label);
  });

  // ── Payer radios ──
  payerRadios.innerHTML = '';
  people.forEach((person, idx) => {
    const label = document.createElement('label');
    label.className = 'radio-label';
    label.setAttribute('for', `pay-${person.id}`);

    const rb = document.createElement('input');
    rb.type  = 'radio';
    rb.name  = 'payer';
    rb.id    = `pay-${person.id}`;
    rb.value = person.id;

    // Default to first person
    const shouldSelect = prevPayer ? prevPayer === person.id : idx === 0;
    rb.checked = shouldSelect;
    if (rb.checked) label.classList.add('selected');

    rb.addEventListener('change', () => {
      document.querySelectorAll('.radio-label').forEach(l => l.classList.remove('selected'));
      label.classList.add('selected');
    });

    label.appendChild(rb);
    label.appendChild(document.createTextNode(person.name));
    payerRadios.appendChild(label);
  });
}

function getSelectedParticipants() {
  return [...participantCheckboxes.querySelectorAll('input:checked')].map(cb => cb.value);
}

function getSelectedPayer() {
  const rb = payerRadios.querySelector('input:checked');
  return rb ? rb.value : null;
}

/* ──────────────────────────────────────────────────────────
   ITEMS
   ────────────────────────────────────────────────────────── */

function addItem() {
  const name  = itemNameInput.value.trim();
  const price = parseFloat(itemPriceInput.value);
  const participants = getSelectedParticipants();
  const payer = getSelectedPayer();

  if (!name)          { showToast('⚠️ Item name is required');          return; }
  if (!price || price <= 0) { showToast('⚠️ Enter a valid price');      return; }
  if (!participants.length) { showToast('⚠️ Select at least 1 person'); return; }
  if (!payer)               { showToast('⚠️ Select who paid');          return; }

  const item = { id: uid(), name, price, participants, payer };
  items.push(item);

  renderItemCard(item);
  itemNameInput.value  = '';
  itemPriceInput.value = '';
  itemNameInput.focus();

  updateItemCount();
  updateResults();
  showToast(`🍕 "${name}" added!`);
}

/** Build a single item card DOM element */
function renderItemCard(item) {
  const payerName = personName(item.payer);
  const partNames = item.participants.map(id => personName(id)).join(', ');

  const card = document.createElement('div');
  card.className = 'item-card';
  card.dataset.id = item.id;

  card.innerHTML = `
    <div class="item-card-left">
      <div class="item-name">${escHtml(item.name)}</div>
      <div class="item-meta">
        <span>👤 Paid by <strong>${escHtml(payerName)}</strong></span>
        <span>🔀 Split: ${escHtml(partNames)}</span>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:10px">
      <span class="item-price">${fmt(item.price)}</span>
      <button class="btn-icon" aria-label="Remove item" data-remove="${item.id}">🗑</button>
    </div>
  `;

  card.querySelector('[data-remove]').addEventListener('click', () => removeItem(item.id));
  itemList.appendChild(card);
}

/** Re-render entire item list (used after person removal) */
function renderAllItems() {
  itemList.innerHTML = '';
  items.forEach(renderItemCard);
  updateItemCount();
}

function removeItem(id) {
  items = items.filter(i => i.id !== id);
  const card = itemList.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.style.opacity   = '0';
    card.style.transform = 'translateX(14px)';
    card.style.transition = 'all 0.2s ease';
    setTimeout(() => card.remove(), 200);
  }
  updateItemCount();
  updateResults();
  showToast('🗑️ Item removed');
}

function updateItemCount() {
  itemCount.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
}

/* ──────────────────────────────────────────────────────────
   CALCULATION ENGINE
   ────────────────────────────────────────────────────────── */

/**
 * Build a ledger: { personId: { shouldPay, paid, balance } }
 */
function buildLedger() {
  const ledger = {};

  people.forEach(p => {
    ledger[p.id] = { shouldPay: 0, paid: 0, balance: 0 };
  });

  items.forEach(item => {
    const share = item.price / item.participants.length;

    item.participants.forEach(pid => {
      if (ledger[pid]) ledger[pid].shouldPay += share;
    });

    if (ledger[item.payer]) ledger[item.payer].paid += item.price;
  });

  // balance = paid - shouldPay  (positive = creditor, negative = debtor)
  Object.keys(ledger).forEach(id => {
    ledger[id].balance = ledger[id].paid - ledger[id].shouldPay;
  });

  return ledger;
}

/**
 * Greedy transaction minimization algorithm
 * Sorts people into debtors (-) and creditors (+),
 * then pairs them greedily to settle debts in minimum transactions.
 */
function minimizeTransactions(ledger) {
  const transactions = [];

  // Build mutable arrays
  const debtors   = []; // owe money
  const creditors = []; // owed money

  Object.entries(ledger).forEach(([id, data]) => {
    const bal = round2(data.balance);
    if (bal < -0.005)      debtors.push({ id, amount: -bal });
    else if (bal > 0.005) creditors.push({ id, amount: bal });
  });

  // Sort descending for efficiency
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  let d = 0, c = 0;
  while (d < debtors.length && c < creditors.length) {
    const debtor   = debtors[d];
    const creditor = creditors[c];
    const amount   = Math.min(debtor.amount, creditor.amount);

    if (amount > 0.005) {
      transactions.push({
        from:   debtor.id,
        to:     creditor.id,
        amount: round2(amount)
      });
    }

    debtor.amount   = round2(debtor.amount   - amount);
    creditor.amount = round2(creditor.amount - amount);

    if (debtor.amount   < 0.005) d++;
    if (creditor.amount < 0.005) c++;
  }

  return transactions;
}

const round2 = n => Math.round(n * 100) / 100;

/* ──────────────────────────────────────────────────────────
   RENDER RESULTS
   ────────────────────────────────────────────────────────── */
function updateResults() {
  if (items.length === 0 || people.length === 0) {
    summaryGrid.classList.add('hidden');
    transactionsWrap.classList.add('hidden');
    totalBadge.classList.add('hidden');
    noItemsHint.classList.remove('hidden');
    return;
  }

  noItemsHint.classList.add('hidden');

  const ledger = buildLedger();
  const transactions = minimizeTransactions(ledger);
  const grandTotal = items.reduce((s, i) => s + i.price, 0);

  // ── Summary cards ──
  summaryGrid.innerHTML = '';
  summaryGrid.classList.remove('hidden');

  people.forEach(person => {
    const data    = ledger[person.id] || { shouldPay: 0, paid: 0, balance: 0 };
    const bal     = round2(data.balance);
    const initials = person.name.slice(0, 2).toUpperCase();

    let chipClass, chipText;
    if (bal > 0.005)       { chipClass = 'positive'; chipText = `+${fmt(bal)} 🟢 gets back`; }
    else if (bal < -0.005) { chipClass = 'negative'; chipText = `${fmt(bal)} 🔴 owes`; }
    else                   { chipClass = 'zero';     chipText = '✅ settled'; }

    const card = document.createElement('div');
    card.className = 'summary-card';
    card.innerHTML = `
      <div class="summary-name">
        <span class="summary-avatar">${escHtml(initials)}</span>
        ${escHtml(person.name)}
      </div>
      <div class="summary-row">
        <span>ต้องจ่าย</span>
        <span class="summary-value">${fmt(data.shouldPay)}</span>
      </div>
      <div class="summary-row">
        <span>จ่ายจริง</span>
        <span class="summary-value">${fmt(data.paid)}</span>
      </div>
      <span class="balance-chip ${chipClass}">${chipText}</span>
    `;
    summaryGrid.appendChild(card);
  });

  // ── Transactions ──
  if (transactions.length > 0) {
    transactionsWrap.classList.remove('hidden');
    transactionList.innerHTML = '';

    transactions.forEach(txn => {
      const fromName = personName(txn.from);
      const toName   = personName(txn.to);

      const card = document.createElement('div');
      card.className = 'txn-card';
      card.innerHTML = `
        <span class="txn-from">💸 ${escHtml(fromName)}</span>
        <span class="txn-arrow">→</span>
        <span class="txn-to">${escHtml(toName)}</span>
        <span class="txn-amount">${fmt(txn.amount)}</span>
      `;
      transactionList.appendChild(card);
    });
  } else {
    transactionsWrap.classList.add('hidden');
  }

  // ── Grand Total ──
  totalBadge.classList.remove('hidden');
  totalAmount.textContent = fmt(grandTotal);
}

/* ══════════════════════════════════════════════════════════
   EXPORT — Poster-style 3:4 canvas (750 × 1000 px logical)
   Always fixed size. Content is scaled to fit. Dark always.
   ══════════════════════════════════════════════════════════ */
downloadBtn.addEventListener('click', () => {
  if (items.length === 0) { showToast('⚠️ Nothing to export yet'); return; }
  showToast('📸 Creating poster…');

  try {
    // ── Fixed 3:4 canvas (dark poster, always) ──────────────
    const SCALE = 3;          // High-DPI output (2250 × 3000 px actual)
    const W     = 750;        // logical width
    const H     = 1000;       // logical height  (3:4)
    const PAD   = 36;

    const canvas  = document.createElement('canvas');
    canvas.width  = W * SCALE;
    canvas.height = H * SCALE;
    const ctx     = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    // ── Palette (always dark-mode poster) ──────────────────
    const C = {
      bg:         '#0a0c12',
      bg2:        '#111520',
      surface:    '#161b28',
      surface2:   '#1c2236',
      border:     '#252d44',
      text:       '#eceef6',
      textMuted:  '#5d6580',
      textSub:    '#8890aa',
      accent:     '#2edcb3',
      accentDim:  '#2edcb322',
      accentGlow: '#2edcb355',
      red:        '#ff4f6d',
      redDim:     '#ff4f6d22',
      green:      '#2edcb3',
      greenDim:   '#2edcb322',
      gold:       '#ffb547',
      white:      '#ffffff',
    };

    // ── Build data ──────────────────────────────────────────
    const ledger       = buildLedger();
    const transactions = minimizeTransactions(ledger);
    const grandTotal   = items.reduce((s, i) => s + i.price, 0);

    // ── DRAW HELPERS ────────────────────────────────────────

    /** Rounded rectangle */
    function rr(x, y, w, h, r, fill, stroke, lineW = 1) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y,     x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x,     y + h, r);
      ctx.arcTo(x,     y + h, x,     y,     r);
      ctx.arcTo(x,     y,     x + w, y,     r);
      ctx.closePath();
      if (fill)   { ctx.fillStyle   = fill;  ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.stroke(); }
    }

    /** Draw text (returns measured width) */
    function tx(str, x, y, font, color, align = 'left', baseline = 'alphabetic') {
      ctx.font         = font;
      ctx.fillStyle    = color;
      ctx.textAlign    = align;
      ctx.textBaseline = baseline;
      ctx.fillText(str, x, y);
      return ctx.measureText(str).width;
    }

    /** Circular avatar with initials */
    function avatar(cx, cy, r, initials, bg = C.accent, fg = '#0a0c12') {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      tx(initials, cx, cy + 1, `700 ${Math.round(r * 0.75)}px sans-serif`, fg, 'center', 'middle');
    }

    /** Horizontal divider */
    function divider(y, alpha = 0.18) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = C.border;
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, y);
      ctx.lineTo(W - PAD, y);
      ctx.stroke();
      ctx.restore();
    }

    /** Section label pill */
    function sectionLabel(label, x, y) {
      ctx.font = `600 10px sans-serif`;
      const tw = ctx.measureText(label).width + 20;
      rr(x, y - 13, tw, 20, 10, C.accentDim);
      tx(label, x + tw / 2, y, `700 10px sans-serif`, C.accent, 'center', 'alphabetic');
      return tw;
    }

    // ══════════════════════════════════════════════════════
    // 1. BACKGROUND + DECORATIVE ELEMENTS
    // ══════════════════════════════════════════════════════

    // Base fill
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    // Gradient blob top-left
    const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, 420);
    g1.addColorStop(0,   '#2edcb312');
    g1.addColorStop(0.6, '#2edcb306');
    g1.addColorStop(1,   'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    // Gradient blob bottom-right
    const g2 = ctx.createRadialGradient(W, H, 0, W, H, 500);
    g2.addColorStop(0,   '#ff4f6d10');
    g2.addColorStop(1,   'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Top accent bar (full-width teal strip)
    const accentBar = ctx.createLinearGradient(0, 0, W, 0);
    accentBar.addColorStop(0,   C.accent);
    accentBar.addColorStop(0.5, '#3fffce');
    accentBar.addColorStop(1,   '#2edcb3');
    ctx.fillStyle = accentBar;
    ctx.fillRect(0, 0, W, 5);

    // Subtle dot-grid texture
    ctx.save();
    ctx.globalAlpha = 0.04;
    for (let gx = 0; gx < W; gx += 24) {
      for (let gy = 0; gy < H; gy += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = C.text;
        ctx.fill();
      }
    }
    ctx.restore();

    // Outer frame border
    rr(8, 8, W - 16, H - 16, 16, null, '#2edcb318', 1.5);

    // ══════════════════════════════════════════════════════
    // 2. HEADER
    // ══════════════════════════════════════════════════════

    let y = 38;

    // Logo
    tx('🍻', PAD, y, '28px sans-serif', C.text, 'left', 'middle');
    ctx.font = `800 26px sans-serif`;
    ctx.fillStyle = C.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Party', PAD + 38, y);
    const partyW = ctx.measureText('Party').width;
    ctx.fillStyle = C.accent;
    ctx.fillText('Split', PAD + 38 + partyW + 4, y);

    // Date badge (right)
    const dateStr = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
    ctx.font = `500 11px sans-serif`;
    const dateBadgeW = ctx.measureText(dateStr).width + 18;
    rr(W - PAD - dateBadgeW, y - 12, dateBadgeW, 24, 12, C.surface2);
    tx(dateStr, W - PAD - dateBadgeW / 2, y, '500 11px sans-serif', C.textSub, 'center', 'middle');

    y += 28;
    divider(y, 0.25);
    y += 20;

    // ── Grand total hero ──────────────────────────────────
    tx('รวมทั้งหมด', W / 2, y, '600 10px sans-serif', C.textMuted, 'center', 'alphabetic');
    y += 5;
    tx(fmt(grandTotal), W / 2, y + 46, '800 52px sans-serif', C.accent, 'center', 'alphabetic');
    y += 58;

    // Items count badge
    const iLabel = `${items.length} item${items.length !== 1 ? 's' : ''} · ${people.length} people`;
    ctx.font = `500 11px sans-serif`;
    const iLabelW = ctx.measureText(iLabel).width + 22;
    rr(W / 2 - iLabelW / 2, y, iLabelW, 22, 11, C.surface2);
    tx(iLabel, W / 2, y + 14, '500 11px sans-serif', C.textSub, 'center', 'alphabetic');
    y += 34;

    divider(y, 0.2);
    y += 20;

    // ══════════════════════════════════════════════════════
    // 3. RESULTS GRID  (2-col person cards)
    // ══════════════════════════════════════════════════════

    sectionLabel('💸  หารเรียบร้อย', PAD, y);
    y += 16;

    const COL_GAP = 10;
    const COL_W   = (W - PAD * 2 - COL_GAP) / 2;
    const CARD_H  = 108;

    people.forEach((person, idx) => {
      const col  = idx % 2;
      const row  = Math.floor(idx / 2);
      const cx   = PAD + col * (COL_W + COL_GAP);
      const cy   = y + row * (CARD_H + COL_GAP);

      const data = ledger[person.id] || { shouldPay: 0, paid: 0, balance: 0 };
      const bal  = round2(data.balance);

      // Card background
      rr(cx, cy, COL_W, CARD_H, 12, C.surface, C.border, 1);

      // Left accent stripe based on balance
      const stripeCol = bal > 0.005 ? C.green : bal < -0.005 ? C.red : C.textMuted;
      rr(cx, cy, 3, CARD_H, 2, stripeCol);

      // Avatar
      const init = person.name.slice(0, 2).toUpperCase();
      avatar(cx + 18, cy + 22, 13, init);

      // Name
      const maxNameW = COL_W - 52;
      ctx.font = `600 13px sans-serif`;
      ctx.textBaseline = 'alphabetic';
      let dispName = person.name;
      while (ctx.measureText(dispName).width > maxNameW && dispName.length > 1)
        dispName = dispName.slice(0, -1);
      if (dispName !== person.name) dispName += '…';
      tx(dispName, cx + 36, cy + 27, '600 13px sans-serif', C.text);

      // Should pay / Paid rows
      const dataRows = [
        ['ต้องจ่าย', fmt(data.shouldPay)],
        ['จ่ายจริง',       fmt(data.paid)],
      ];
      dataRows.forEach(([lbl, val], i) => {
        const ry = cy + 48 + i * 19;
        tx(lbl, cx + 12, ry, '400 10.5px sans-serif', C.textMuted);
        tx(val, cx + COL_W - 10, ry, '600 10.5px sans-serif', C.text, 'right');
      });

      // Balance chip
      let chipBg, chipFg, chipTxt;
      if (bal > 0.005)       { chipBg = C.greenDim; chipFg = C.green; chipTxt = `▲ ${fmt(bal)}`; }
      else if (bal < -0.005) { chipBg = C.redDim;   chipFg = C.red;   chipTxt = `▼ ${fmt(Math.abs(bal))}`; }
      else                   { chipBg = C.surface2;  chipFg = C.textMuted; chipTxt = '✓ Even'; }

      ctx.font = `700 10px sans-serif`;
      const chipW = Math.min(COL_W - 20, ctx.measureText(chipTxt).width + 18);
      rr(cx + 10, cy + CARD_H - 24, chipW, 17, 8, chipBg);
      tx(chipTxt, cx + 10 + chipW / 2, cy + CARD_H - 13, '700 10px sans-serif', chipFg, 'center', 'alphabetic');
    });

    const summaryRows = Math.ceil(people.length / 2);
    y += summaryRows * (CARD_H + COL_GAP);
    y += 18;

    // ══════════════════════════════════════════════════════
    // 4. SETTLE UP
    // ══════════════════════════════════════════════════════

    if (transactions.length > 0) {
      divider(y, 0.2);
      y += 18;

      sectionLabel('🔁  หนี้เพื่อนที่ต้องจ่าย', PAD, y);
      y += 14;

      const TXN_H = 46;
      transactions.forEach((txn, i) => {
        const fromName = personName(txn.from);
        const toName   = personName(txn.to);

        // Card
        rr(PAD, y, W - PAD * 2, TXN_H, 11, C.surface, C.border, 1);

        // From avatar + name
        avatar(PAD + 18, y + TXN_H / 2, 11, fromName.slice(0,2).toUpperCase(), C.red + 'cc', C.white);
        tx(fromName, PAD + 34, y + TXN_H / 2 + 4, '600 12px sans-serif', C.red);

        // Arrow
        const fromW = ctx.measureText(fromName).width;
        tx('→', PAD + 34 + fromW + 10, y + TXN_H / 2 + 4, '500 14px sans-serif', C.textMuted);
        const arrowW = ctx.measureText('→').width;

        // To avatar + name
        const toX = PAD + 34 + fromW + arrowW + 22;
        avatar(toX + 8, y + TXN_H / 2, 11, toName.slice(0,2).toUpperCase(), C.green + 'cc', '#0a0c12');
        tx(toName, toX + 24, y + TXN_H / 2 + 4, '600 12px sans-serif', C.green);

        // Amount pill (right)
        const amtStr = fmt(txn.amount);
        ctx.font = `700 13px sans-serif`;
        const amtW = ctx.measureText(amtStr).width + 18;
        rr(W - PAD - amtW - 4, y + TXN_H / 2 - 11, amtW, 22, 11, C.accentDim);
        tx(amtStr, W - PAD - amtW / 2 - 4, y + TXN_H / 2 + 4, '700 13px sans-serif', C.accent, 'center', 'alphabetic');

        y += TXN_H + 8;
      });
    } else {
      // Everyone is settled!
      rr(PAD, y, W - PAD * 2, 44, 11, C.surface, C.border, 1);
      tx('✅  Everyone is already settled!', W / 2, y + 26, '500 12px sans-serif', C.green, 'center', 'alphabetic');
      y += 52;
    }

    // ══════════════════════════════════════════════════════
    // 5. FOOTER
    // ══════════════════════════════════════════════════════

    // Pin footer to bottom of canvas
    const footerY = H - 36;

    divider(footerY - 16, 0.15);
    tx('Generated by PartySplit 🍻', W / 2, footerY, '400 10px sans-serif', C.textMuted, 'center', 'alphabetic');

    // Bottom teal bar
    ctx.fillStyle = accentBar;
    ctx.fillRect(0, H - 4, W, 4);

    // ── Download ────────────────────────────────────────────
    const link = document.createElement('a');
    link.download = `partysplit-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    showToast('✅ Poster downloaded!');
  } catch (err) {
    console.error(err);
    showToast('❌ Export failed. Try again.');
  }
});

/* ──────────────────────────────────────────────────────────
   KEYBOARD SHORTCUTS
   ────────────────────────────────────────────────────────── */
personInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addPerson();
});

addPersonBtn.addEventListener('click', addPerson);
addItemBtn.addEventListener('click', addItem);

itemNameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') itemPriceInput.focus();
});

itemPriceInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addItem();
});

/* ──────────────────────────────────────────────────────────
   HELPERS
   ────────────────────────────────────────────────────────── */
function personName(id) {
  const p = people.find(p => p.id === id);
  return p ? p.name : 'Unknown';
}

/** Prevent XSS by escaping HTML special characters */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ──────────────────────────────────────────────────────────
   INIT
   ────────────────────────────────────────────────────────── */
(function init() {
  initTheme();
  updatePeopleCount();
  updateItemCount();
  updateParticipantControls();
})();