// No Sugar 30 — front-end logic

const state = { plan: null, grocery: null, instructions: null, log: {}, current: todayISO(), groceryWeek: 1, charts: {} };

function todayISO() {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d - tz).toISOString().slice(0, 10);
}
function isWeekend(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.getDay() === 0 || d.getDay() === 6;
}
function fmtDate(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

async function api(path, opts = {}) {
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  return r.json();
}

async function load() {
  state.plan = await api('/api/plan');
  state.grocery = await api('/api/grocery');
  state.instructions = await api('/api/instructions');
  state.log = await api('/api/log');
  state.groceryWeek = currentWeekNumber();
  renderHeader();
  renderToday();
  renderPlan();
  renderGrocery();
  renderProgress();
}

function currentWeekNumber() {
  const today = todayISO();
  for (const w of state.plan.weeks) {
    if (w.dates.includes(today)) return w.week;
    if (today < w.dates[0]) return w.week;
  }
  return state.plan.weeks.length;
}

function mealCard(meal, mealLabel, emoji) {
  if (!meal) return '';
  const hasInstructions = !!(state.instructions && state.instructions[meal.name.toLowerCase()]);
  return `
    <div class="bg-slate-800/40 rounded-xl p-3 ${hasInstructions ? 'cursor-pointer hover:bg-slate-800 active:bg-slate-700' : ''}" 
         ${hasInstructions ? `data-meal='${JSON.stringify(meal).replace(/'/g, '&#39;')}' data-emoji="${emoji}" data-label="${mealLabel}" onclick="openMealModal(this)"` : ''}>
      <div class="flex items-start justify-between gap-2">
        <div class="flex-1">
          <div class="text-[11px] uppercase tracking-wide text-slate-400">${emoji} ${mealLabel} ${hasInstructions ? '<span class="text-slate-500">· tap for recipe</span>' : ''}</div>
          <div class="text-sm font-medium">${meal.name}</div>
          <div class="text-xs text-slate-400 mt-0.5">${meal.portion || ''}</div>
          ${meal.note ? `<div class="text-[11px] text-slate-500 mt-1 italic">${meal.note}</div>` : ''}
        </div>
        <div class="text-right text-[11px] leading-tight shrink-0">
          <div class="text-emerald-300 font-mono">${meal.kcal || '—'} kcal</div>
          <div class="text-slate-400 font-mono">P${meal.p ?? '–'} C${meal.c ?? '–'} F${meal.f ?? '–'}</div>
          ${hasInstructions ? '<div class="text-slate-600 mt-1">📖</div>' : ''}
        </div>
      </div>
    </div>`;
}

function openMealModal(el) {
  const meal = JSON.parse(el.dataset.meal);
  const emoji = el.dataset.emoji;
  const label = el.dataset.label;
  const inst = state.instructions[meal.name.toLowerCase()];
  if (!inst) return;

  document.getElementById('modalEmoji').textContent = emoji;
  document.getElementById('modalTitle').textContent = meal.name;
  const meta = [];
  if (inst.prep) meta.push(`⏱ Prep ${inst.prep} min`);
  if (inst.cook) meta.push(`🔥 Cook ${inst.cook} min`);
  document.getElementById('modalMeta').textContent = meta.join('  ·  ');
  document.getElementById('modalPortion').textContent = meal.portion ? '🛒 ' + meal.portion : '';
  document.getElementById('modalNote').textContent = meal.note || '';

  const steps = document.getElementById('modalSteps');
  steps.innerHTML = (inst.steps || []).map((s, i) =>
    `<li class="flex gap-3"><span class="text-emerald-400 font-mono shrink-0">${i + 1}.</span><span>${s}</span></li>`
  ).join('');

  document.getElementById('mealModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalBackdrop').addEventListener('click', closeModal);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function closeModal() {
  document.getElementById('mealModal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ---- Tabs ----
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('bg-emerald-600');
      b.classList.add('bg-slate-800');
    });
    btn.classList.remove('bg-slate-800');
    btn.classList.add('bg-emerald-600');
    document.querySelectorAll('[data-pane]').forEach(p => p.classList.add('hidden'));
    document.querySelector(`[data-pane="${tab}"]`).classList.remove('hidden');
    if (tab === 'progress') renderProgress();
  });
});

// ---- Header progress ----
function renderHeader() {
  const start = state.plan.challenge.startDate;
  const end = state.plan.challenge.endDate;
  document.getElementById('subtitle').textContent =
    `${fmtDate(start)} – ${fmtDate(end)} · 30 weekdays`;

  let done = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const w of state.plan.weeks) {
    for (const d of w.days) {
      const entry = state.log[d.date];
      if (entry && entry.sugarFree === 'yes') {
        done++;
        streak++;
        bestStreak = Math.max(bestStreak, streak);
      } else if (entry && entry.sugarFree === 'no') {
        streak = 0;
      }
    }
  }
  const pct = Math.round((done / 30) * 100);
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressText').textContent = `Day ${done} of 30 · ${pct}%`;
  document.getElementById('streakText').textContent = `🔥 ${streak} streak · best ${bestStreak}`;
}

// ---- Today pane ----
const dateInput = document.getElementById('dateInput');
dateInput.value = state.current;
dateInput.addEventListener('change', () => {
  state.current = dateInput.value || todayISO();
  renderToday();
});

function findPlannedDay(iso) {
  for (const w of state.plan.weeks) {
    for (const d of w.days) if (d.date === iso) return d;
  }
  return null;
}

function renderToday() {
  const iso = state.current;
  document.getElementById('todayHeader').textContent = fmtDate(iso);
  const planned = findPlannedDay(iso);
  const weekend = isWeekend(iso);
  const badge = document.getElementById('dayKindBadge');
  const meals = document.getElementById('todayMeals');

  if (planned) {
    const dayTotal = (planned.breakfast?.kcal || 0) + (planned.lunch?.kcal || 0) + (planned.dinner?.kcal || 0);
    badge.textContent = `💪 Strict weekday · ~${dayTotal} kcal/serving (you)`;
    badge.className = 'text-xs inline-block px-2 py-1 rounded-full mb-3 bg-emerald-700/40 text-emerald-200';
    meals.innerHTML =
      mealCard(planned.breakfast, 'Breakfast', '🍳') +
      mealCard(planned.lunch,     'Lunch',     '🥗') +
      mealCard(planned.dinner,    'Dinner',    '🍽');
  } else if (weekend) {
    badge.textContent = '🌴 Weekend — mindful, log what you ate';
    badge.className = 'text-xs inline-block px-2 py-1 rounded-full mb-3 bg-amber-700/40 text-amber-200';
    meals.innerHTML = `<div class="text-slate-400 text-sm">No prescribed plan. Aim for protein + veg, skip desserts/soda. Log meals in notes below.</div>`;
  } else {
    badge.textContent = 'Outside challenge window';
    badge.className = 'text-xs inline-block px-2 py-1 rounded-full mb-3 bg-slate-700/40 text-slate-300';
    meals.innerHTML = `<div class="text-slate-400 text-sm">Not part of the 30-day plan — still feel free to log notes.</div>`;
  }

  // Hydrate inputs
  const entry = state.log[iso] || {};
  document.getElementById('weight').value = entry.weight ?? '';
  document.getElementById('water').value = entry.water ?? 0;
  document.getElementById('waterVal').textContent = entry.water ?? 0;
  document.getElementById('notes').value = entry.notes ?? '';

  document.querySelectorAll('.sugar-btn').forEach(b => {
    b.classList.remove('active-yes', 'active-no', 'active-na');
  });
  const val = entry.sugarFree ?? '';
  const target = document.querySelector(`.sugar-btn[data-sugar="${val}"]`);
  if (target) target.classList.add(val === 'yes' ? 'active-yes' : val === 'no' ? 'active-no' : 'active-na');

  document.getElementById('savedAt').textContent = entry.updatedAt
    ? `Saved ${new Date(entry.updatedAt).toLocaleString()}`
    : 'Not saved yet';
}

// ---- Inputs ----
let _selectedSugar = '';
document.querySelectorAll('.sugar-btn').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.sugar-btn').forEach(x => x.classList.remove('active-yes', 'active-no', 'active-na'));
    _selectedSugar = b.dataset.sugar;
    b.classList.add(_selectedSugar === 'yes' ? 'active-yes' : _selectedSugar === 'no' ? 'active-no' : 'active-na');
  });
});

const water = document.getElementById('water');
const waterVal = document.getElementById('waterVal');
water.addEventListener('input', () => waterVal.textContent = water.value);
document.querySelectorAll('[data-water]').forEach(b => {
  b.addEventListener('click', () => {
    const delta = parseInt(b.dataset.water, 10);
    water.value = Math.max(0, Math.min(16, parseInt(water.value, 10) + delta));
    waterVal.textContent = water.value;
  });
});

document.getElementById('saveBtn').addEventListener('click', async () => {
  const iso = state.current;
  const entry = state.log[iso] || {};
  const payload = {
    date: iso,
    sugarFree: _selectedSugar || entry.sugarFree || '',
    weight: parseFloat(document.getElementById('weight').value) || null,
    water: parseInt(document.getElementById('water').value, 10) || 0,
    notes: document.getElementById('notes').value,
  };
  const r = await api('/api/log', { method: 'POST', body: JSON.stringify(payload) });
  if (r.ok) {
    state.log[iso] = r.day;
    document.getElementById('savedAt').textContent = `Saved ${new Date(r.day.updatedAt).toLocaleString()}`;
    renderHeader();
    renderProgress();
    flashSaved();
  }
});

function flashSaved() {
  const btn = document.getElementById('saveBtn');
  const original = btn.textContent;
  btn.textContent = '✓ Saved';
  btn.classList.add('bg-emerald-500');
  setTimeout(() => { btn.textContent = original; btn.classList.remove('bg-emerald-500'); }, 1200);
}

// ---- Plan pane ----
function renderPlan() {
  const c = document.getElementById('planContainer');
  c.innerHTML = state.plan.weeks.map(w => `
    <div class="bg-slate-900 rounded-2xl p-4 border border-slate-800">
      <h3 class="font-semibold mb-3">Week ${w.week} · ${fmtDate(w.dates[0])} – ${fmtDate(w.dates[4])}</h3>
      <div class="space-y-2 text-sm">
        ${w.days.map(d => {
          const total = (d.breakfast?.kcal||0)+(d.lunch?.kcal||0)+(d.dinner?.kcal||0);
          const flag = state.log[d.date]?.sugarFree === 'yes' ? '· ✅' : state.log[d.date]?.sugarFree === 'no' ? '· ❌' : '';
          return `
          <button class="w-full text-left bg-slate-800/60 hover:bg-slate-800 rounded-xl p-3 jump" data-date="${d.date}">
            <div class="flex justify-between">
              <div class="text-xs text-slate-400">${d.day} · ${fmtDate(d.date)} ${flag}</div>
              <div class="text-[11px] text-emerald-300 font-mono">${total} kcal</div>
            </div>
            <div class="mt-1">🍳 ${d.breakfast?.name || ''}</div>
            <div>🥗 ${d.lunch?.name || ''}</div>
            <div>🍽 ${d.dinner?.name || ''}</div>
          </button>`;
        }).join('')}
      </div>
    </div>
  `).join('');
  c.querySelectorAll('.jump').forEach(b => {
    b.addEventListener('click', () => {
      state.current = b.dataset.date;
      dateInput.value = state.current;
      document.querySelector('.tab-btn[data-tab="today"]').click();
      renderToday();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// ---- Grocery pane (weekly, store-routed) ----
const STORE_META = {
  heb:       { label: 'H-E-B (primary)',          color: 'bg-red-700/30 text-red-200',       icon: '🛒' },
  costco:    { label: 'Costco (bulk frozen)',     color: 'bg-blue-700/30 text-blue-200',     icon: '📦' },
  amazon_wf: { label: 'Amazon / Whole Foods',     color: 'bg-amber-700/30 text-amber-200',   icon: '📮' },
  pantry:    { label: 'Pantry / already have',    color: 'bg-slate-700/40 text-slate-300',   icon: '🧂' },
};

function renderGrocery() {
  const c = document.getElementById('groceryContainer');
  const weeks = Object.keys(state.grocery.weeks).map(Number).sort((a,b)=>a-b);
  const curr = state.groceryWeek;
  const week = state.grocery.weeks[curr];

  const tabs = `
    <div class="bg-slate-900 rounded-2xl p-3 border border-slate-800">
      <div class="flex gap-1 flex-wrap">
        ${weeks.map(w => `
          <button class="grocery-week-btn px-3 py-1.5 rounded-lg text-sm ${w === curr ? 'bg-emerald-600' : 'bg-slate-800'}" data-week="${w}">W${w}</button>
        `).join('')}
      </div>
      <div class="text-xs text-slate-400 mt-2">${week.title}</div>
      <div class="text-[11px] text-slate-500 mt-1">${week.summary || ''}</div>
      <div class="flex gap-2 mt-3 flex-wrap">
        <button id="copyHebBtn" class="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-sm font-medium">📋 Copy HEB list</button>
        <button id="openHebBtn" class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-medium">🛒 Copy + Open HEB →</button>
        <button id="copyAllBtn" class="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm">📋 Copy ALL stores</button>
      </div>
      <div id="copyToast" class="text-[11px] text-emerald-300 mt-2 h-4"></div>
    </div>
  `;

  const sections = Object.entries(week.lists).map(([store, items]) => {
    if (!items || items.length === 0) return '';
    const meta = STORE_META[store] || { label: store, color: 'bg-slate-700', icon: '🛍' };
    if (store === 'pantry') {
      return `
        <div class="bg-slate-900 rounded-2xl p-4 border border-slate-800">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-xs px-2 py-1 rounded-full ${meta.color}">${meta.icon} ${meta.label}</span>
          </div>
          <ul class="text-sm text-slate-300 list-disc list-inside space-y-0.5">
            ${items.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>`;
    }
    return `
      <div class="bg-slate-900 rounded-2xl p-4 border border-slate-800">
        <div class="flex items-center gap-2 mb-3">
          <span class="text-xs px-2 py-1 rounded-full ${meta.color}">${meta.icon} ${meta.label}</span>
          <span class="text-[11px] text-slate-500">${items.length} items</span>
        </div>
        <div class="space-y-1.5 text-sm">
          ${items.map(i => `
            <label class="flex items-start gap-2">
              <input type="checkbox" class="mt-1 accent-emerald-500" data-grocery="w${curr}::${store}::${(i.item || '').replace(/"/g,'&quot;')}" />
              <div class="flex-1">
                <div class="flex items-baseline gap-2">
                  <span class="font-medium">${i.item}</span>
                  <span class="text-xs text-emerald-300 font-mono">${i.qty}</span>
                </div>
                <div class="text-[11px] text-slate-400">${i.for || ''}</div>
                ${store === 'heb' ? `<a class="text-[11px] text-sky-400 underline" target="_blank" rel="noopener" href="https://www.heb.com/search/?q=${encodeURIComponent(i.item)}">search HEB →</a>` : ''}
                ${store === 'costco' ? `<a class="text-[11px] text-sky-400 underline" target="_blank" rel="noopener" href="https://www.costco.com/CatalogSearch?keyword=${encodeURIComponent(i.item)}">search Costco →</a>` : ''}
                ${store === 'amazon_wf' ? `<a class="text-[11px] text-sky-400 underline" target="_blank" rel="noopener" href="https://www.amazon.com/s?k=${encodeURIComponent(i.item)}">search Amazon →</a>` : ''}
              </div>
            </label>
          `).join('')}
        </div>
      </div>`;
  }).join('');

  c.innerHTML = tabs + sections;

  c.querySelectorAll('.grocery-week-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.groceryWeek = parseInt(b.dataset.week, 10);
      renderGrocery();
    });
  });

  c.querySelectorAll('input[data-grocery]').forEach(cb => {
    const key = 'g:' + cb.dataset.grocery;
    if (localStorage.getItem(key) === '1') cb.checked = true;
    cb.addEventListener('change', () => {
      localStorage.setItem(key, cb.checked ? '1' : '0');
    });
  });

  // --- HEB copy / open buttons ---
  const buildListText = (storeKey) => {
    const items = (week.lists[storeKey] || []).filter(i => i && i.item);
    return items.map(i => `${i.item} — ${i.qty}`).join('\n');
  };
  const buildAllText = () => {
    return Object.entries(week.lists).map(([store, items]) => {
      if (store === 'pantry' || !items.length) return '';
      const label = (STORE_META[store]?.label || store).toUpperCase();
      const body = items.filter(i => i && i.item).map(i => `${i.item} — ${i.qty}`).join('\n');
      return `# ${label}\n${body}`;
    }).filter(Boolean).join('\n\n');
  };

  const toast = (msg) => {
    const t = document.getElementById('copyToast');
    if (!t) return;
    t.textContent = msg;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { t.textContent = ''; }, 2500);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for older browsers / non-https
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      return ok;
    }
  };

  const copyBtn = document.getElementById('copyHebBtn');
  copyBtn?.addEventListener('click', async () => {
    const text = buildListText('heb');
    const ok = await copyToClipboard(text);
    toast(ok ? `✓ Copied ${text.split('\n').length} HEB items` : '⚠️ Copy failed — long-press to copy manually');
  });

  const openBtn = document.getElementById('openHebBtn');
  openBtn?.addEventListener('click', async () => {
    const text = buildListText('heb');
    await copyToClipboard(text);
    toast('✓ Copied — paste into HEB list page');
    window.open('https://www.heb.com/shopping-list', '_blank', 'noopener');
  });

  const copyAllBtn = document.getElementById('copyAllBtn');
  copyAllBtn?.addEventListener('click', async () => {
    const text = buildAllText();
    const ok = await copyToClipboard(text);
    toast(ok ? '✓ Copied full week (all stores)' : '⚠️ Copy failed');
  });
}

// ---- Progress pane ----
function renderProgress() {
  // Weight chart
  const dates = Object.keys(state.log).sort();
  const weightPoints = dates
    .filter(d => state.log[d].weight != null)
    .map(d => ({ x: d, y: state.log[d].weight }));

  const ctxW = document.getElementById('weightChart');
  if (state.charts.weight) state.charts.weight.destroy();
  state.charts.weight = new Chart(ctxW, {
    type: 'line',
    data: {
      labels: weightPoints.map(p => fmtDate(p.x)),
      datasets: [{
        label: 'Weight (lbs)',
        data: weightPoints.map(p => p.y),
        borderColor: '#34d399',
        backgroundColor: 'rgba(52,211,153,0.15)',
        tension: 0.25,
        fill: true,
        pointRadius: 4,
      }]
    },
    options: {
      plugins: { legend: { labels: { color: '#cbd5e1' } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
      },
    }
  });

  // Water chart — last 14 days
  const last14 = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    last14.push({ iso, water: state.log[iso]?.water || 0 });
  }
  const ctxWater = document.getElementById('waterChart');
  if (state.charts.water) state.charts.water.destroy();
  state.charts.water = new Chart(ctxWater, {
    type: 'bar',
    data: {
      labels: last14.map(p => fmtDate(p.iso)),
      datasets: [{
        label: 'Cups',
        data: last14.map(p => p.water),
        backgroundColor: '#38bdf8',
      }]
    },
    options: {
      plugins: { legend: { labels: { color: '#cbd5e1' } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' }, beginAtZero: true },
      },
    }
  });

  // Calendar
  const grid = document.getElementById('calendarGrid');
  const start = new Date(state.plan.challenge.startDate + 'T12:00:00');
  const end = new Date(state.plan.challenge.endDate + 'T12:00:00');
  // Pad to start on Monday
  const first = new Date(start);
  while (first.getDay() !== 1) first.setDate(first.getDate() - 1);
  const cells = [];
  cells.push(...['M','T','W','T','F','S','S'].map(d => `<div class="text-slate-500">${d}</div>`));
  const cursor = new Date(first);
  while (cursor <= end || cursor.getDay() !== 1) {
    const iso = cursor.toISOString().slice(0, 10);
    const inRange = cursor >= start && cursor <= end;
    const wk = isWeekend(iso);
    const entry = state.log[iso];
    let cls = 'bg-slate-900 border border-slate-800 text-slate-500';
    if (inRange && wk) cls = 'bg-slate-900 border border-slate-700 text-slate-400';
    if (inRange && !wk) cls = 'bg-slate-700 text-slate-200';
    if (inRange && !wk && entry?.sugarFree === 'yes') cls = 'bg-emerald-500 text-slate-900 font-semibold';
    if (inRange && !wk && entry?.sugarFree === 'no')  cls = 'bg-rose-500 text-white font-semibold';
    cells.push(`<button class="rounded-md py-1.5 ${cls} jump-cell" data-date="${iso}">${cursor.getDate()}</button>`);
    cursor.setDate(cursor.getDate() + 1);
    if (cells.length > 7 * 12) break;
  }
  grid.innerHTML = cells.join('');
  grid.querySelectorAll('.jump-cell').forEach(b => {
    b.addEventListener('click', () => {
      state.current = b.dataset.date;
      dateInput.value = state.current;
      document.querySelector('.tab-btn[data-tab="today"]').click();
      renderToday();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

load();
