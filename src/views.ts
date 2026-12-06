import type { Feeding, Diaper, StatsData } from "./db";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDatetime(dt: string | null): string {
  if (!dt) return "—";
  return dt.slice(0, 16).replace("T", " ");
}

function calcDuration(started: string, ended: string | null): string {
  if (!ended) return "";
  const diff = new Date(ended).getTime() - new Date(started).getTime();
  if (diff <= 0) return "";
  const totalSecs = Math.floor(diff / 1000);
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function fmtTime(dt: string): string {
  return dt.slice(11, 16);
}

const CSS = `
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 16px;
  line-height: 1.5;
  color: #1a1a1a;
  background: #f2f4f6;
}
.container {
  max-width: 640px;
  margin: 0 auto;
  padding: 0 1rem 3rem;
}
header {
  background: #fff;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 1.5rem;
}
.header-inner {
  max-width: 640px;
  margin: 0 auto;
  padding: .75rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
header h1 { font-size: 1.2rem; margin: 0; }
.username-input {
  width: 7rem;
  padding: .3rem .5rem;
  border: 1px solid #e0e0e0;
  border-radius: 5px;
  font-size: .8rem;
  font-family: inherit;
  background: #f8f9fa;
  text-align: center;
  flex-shrink: 0;
}
.username-input:focus { outline: none; border-color: #3b82f6; }
.header-right { display: flex; align-items: center; gap: .4rem; }
.settings-btn {
  background: none;
  border: 1px solid transparent;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
  padding: .25rem .3rem;
  min-height: auto;
  color: #6b7280;
  line-height: 1;
  flex-shrink: 0;
}
.settings-btn:hover { color: #374151; background: #f3f4f6; }
.settings-panel { border-top: 1px solid #e0e0e0; background: #fff; }
.settings-inner {
  max-width: 640px;
  margin: 0 auto;
  padding: .6rem 1rem;
}
.settings-label { font-size: .78rem; font-weight: 600; color: #374151; display: block; margin-bottom: .4rem; }
.record-user { font-size: .65rem; color: #9ca3af; }

/* Actions section */
.actions-section {
  display: grid;
  grid-template-columns: 3rem 1fr 1fr 1fr;
  gap: .75rem;
  margin-bottom: 1rem;
  align-items: stretch;
}
.breast-milk-group {
  grid-column: 2 / 4;
  display: flex;
  flex-direction: column;
  gap: .5rem;
  min-width: 0;
}
.breast-pair {
  display: flex;
  gap: .75rem;
  flex: 1;
}
.breast-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .2rem;
  padding: 1.25rem .75rem;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  min-height: 110px;
  width: 100%;
  font-family: inherit;
  transition: border-color .15s, background .15s;
}
.breast-btn:hover { border-color: #3b82f6; background: #eff6ff; }
.breast-btn.active { border-color: #10b981; background: #ecfdf5; }
.breast-btn.active:hover { border-color: #059669; }
.breast-icon { font-size: 1.75rem; line-height: 1; }
.breast-label { font-size: 1rem; font-weight: 700; }
.breast-timer {
  font-size: 1.25rem;
  font-weight: 700;
  color: #10b981;
  font-variant-numeric: tabular-nums;
  letter-spacing: .05em;
  min-height: 1.75rem;
}
.breast-status { font-size: .8rem; color: #6b7280; }
.breast-btn.active .breast-status { color: #065f46; font-weight: 500; }
.breast-col { display: flex; flex-direction: column; gap: .4rem; min-width: 0; }
.breast-col .breast-btn { flex: 1; }
.milk-col { display: flex; flex-direction: column; gap: .4rem; min-width: 0; }
.milk-btn { flex-direction: row; gap: .6rem; min-height: 56px; padding: .75rem 1rem; }
.cancel-btn {
  border: 1px solid #fca5a5;
  border-radius: 6px;
  background: #fff5f5;
  color: #dc2626;
  font-size: .75rem;
  font-weight: 500;
  padding: .3rem .5rem;
  cursor: pointer;
  font-family: inherit;
  min-height: 30px;
  transition: background .1s;
}
.cancel-btn:hover { background: #fee2e2; }
.diaper-col { display: flex; flex-direction: column; gap: .4rem; min-width: 0; }
.diaper-btn {
  flex: 1;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  font-family: inherit;
  font-size: .78rem;
  font-weight: 600;
  padding: .35rem .4rem;
  transition: border-color .15s, background .15s;
  width: 100%;
}
.diaper-btn:hover { border-color: #a78bfa; background: #f5f3ff; }
.milk-record-form {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: .75rem;
}
.bottle-info { font-size: .75rem; color: #555; flex-shrink: 0; }
.bottle-amount { font-size: .7rem; color: #888; }
.bottle-content { display: flex; flex-direction: column; justify-content: center; flex-shrink: 0; gap: .05rem; }

/* Forms */
.form-row { display: flex; gap: .75rem; flex-wrap: wrap; }
.form-field { display: flex; flex-direction: column; gap: .2rem; flex: 1; min-width: 120px; }
label { font-size: .78rem; color: #555; font-weight: 500; }
input[type="datetime-local"],
textarea {
  padding: .45rem .6rem;
  border: 1px solid #ccc;
  border-radius: 5px;
  font-size: .9rem;
  font-family: inherit;
  width: 100%;
  background: #fff;
}
input[type="datetime-local"]:focus,
textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59,130,246,.15);
}
textarea { resize: vertical; min-height: 56px; }
select {
  padding: .45rem .6rem;
  border: 1px solid #ccc;
  border-radius: 5px;
  font-size: .9rem;
  font-family: inherit;
  width: 100%;
  background: #fff;
}
select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59,130,246,.15);
}
.form-actions { margin-top: .75rem; display: flex; gap: .5rem; flex-wrap: wrap; }
button {
  padding: .45rem .9rem;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: .875rem;
  font-family: inherit;
  font-weight: 500;
  min-height: 38px;
  transition: background .1s;
}
.btn-primary   { background: #3b82f6; color: #fff; }
.btn-primary:hover   { background: #2563eb; }
.btn-danger    { background: #ef4444; color: #fff; }
.btn-danger:hover    { background: #dc2626; }
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-secondary:hover { background: #d1d5db; }
.btn-sm { padding: .3rem .65rem; font-size: .8rem; min-height: 32px; }

/* Feeding timeline */
#feedings-list { display: flex; flex-direction: column; gap: .5rem; }
.tl-row {
  display: grid;
  grid-template-columns: 3rem 1fr 1fr 1fr;
  column-gap: .75rem;
  align-items: stretch;
}
.tl-time {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: .2rem;
}
.tl-node {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: #e5e7eb;
  color: #555;
  font-size: .58rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  letter-spacing: -.02em;
}
.tl-line {
  flex: 1;
  width: 2px;
  background: #e5e7eb;
  margin-top: .2rem;
}
.tl-row:last-child .tl-line { display: none; }
.tl-cell { min-width: 0; overflow: hidden; }
.tl-cell-span2 { grid-column: span 2; min-width: 0; overflow: hidden; }
.tl-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: .5rem .65rem;
  cursor: pointer;
  transition: background .1s, border-color .1s;
}
.tl-card:hover { background: #eff6ff; border-color: #93c5fd; }
.tl-card-row {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: .4rem;
}
.tl-card-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .1rem;
  flex: 1;
  min-width: 0;
}
.feeding-duration {
  font-size: .9rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #1a1a1a;
}
.tl-actions { display: flex; justify-content: flex-end; margin-top: .2rem; }
.diaper-type { font-size: .875rem; font-weight: 600; }
.tl-edit-form {
  grid-column: 2 / -1;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: .75rem;
}
.empty { color: #999; font-size: .9rem; text-align: center; padding: 2rem 0; }
/* Stats modal */
.stats-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  z-index: 100;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.stats-modal {
  background: #fff;
  width: 100%;
  max-width: 640px;
  max-height: 85vh;
  border-radius: 16px 16px 0 0;
  overflow-y: auto;
  padding: 1rem 1rem 2rem;
  -webkit-overflow-scrolling: touch;
}
.stats-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: .75rem;
}
.stats-modal-header h2 { font-size: 1.1rem; margin: 0; }
.stats-close-btn {
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #6b7280;
  padding: .25rem .4rem;
  border-radius: 4px;
  min-height: auto;
  line-height: 1;
}
.stats-close-btn:hover { color: #374151; background: #f3f4f6; }
.stats-period-tabs { display: flex; gap: .4rem; margin-bottom: 1rem; }
.stats-tab {
  flex: 1;
  padding: .4rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #f3f4f6;
  color: #374151;
  cursor: pointer;
  font-size: .85rem;
  font-family: inherit;
  font-weight: 500;
  transition: background .1s;
  min-height: auto;
}
.stats-tab:hover { background: #e5e7eb; }
.stats-tab.active { background: #3b82f6; color: #fff; border-color: #3b82f6; }
.chart-section { margin-bottom: 1.25rem; }
.chart-title { font-size: .82rem; font-weight: 600; color: #374151; margin-bottom: .4rem; }
.chart-wrap { position: relative; height: 200px; }
.chart-wrap-sm { height: 160px; }
`;

const SCRIPT = `
function getUsername() { return localStorage.getItem('nursetime_user') || ''; }
function saveUsername(val) { localStorage.setItem('nursetime_user', val); }
function getMilkMin() { return Number(localStorage.getItem('nursetime_milk_min') || '10'); }
function getMilkMax() { return Number(localStorage.getItem('nursetime_milk_max') || '240'); }
function saveMilkMin(v) { localStorage.setItem('nursetime_milk_min', v); _rebuildMilkSelects(); }
function saveMilkMax(v) { localStorage.setItem('nursetime_milk_max', v); _rebuildMilkSelects(); }
function toggleSettings() {
  const p = document.getElementById('settings-panel');
  p.style.display = p.style.display === 'none' ? '' : 'none';
}
function _buildMilkOpts(sel, min, max) {
  const cur = sel.value;
  sel.innerHTML = '';
  for (let ml = min; ml <= max; ml += 10) {
    const o = document.createElement('option');
    o.value = String(ml); o.textContent = ml + 'ml';
    if (String(ml) === cur) o.selected = true;
    sel.appendChild(o);
  }
  if (!sel.value && sel.options.length) sel.options[0].selected = true;
}
function _rebuildMilkSelects() {
  const min = getMilkMin(), max = getMilkMax();
  const regSel = document.getElementById('milk-amount-select');
  if (regSel) _buildMilkOpts(regSel, min, max);
  document.querySelectorAll('select[name="amount_ml"]').forEach(s => _buildMilkOpts(s, min, max));
}
document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('username-input');
  if (el) el.value = getUsername();
  const curMin = getMilkMin(), curMax = getMilkMax();
  const minSel = document.getElementById('milk-min-select');
  const maxSel = document.getElementById('milk-max-select');
  if (minSel && maxSel) {
    for (let ml = 10; ml <= 500; ml += 10) {
      minSel.add(new Option(ml + 'ml', ml, false, ml === curMin));
      maxSel.add(new Option(ml + 'ml', ml, false, ml === curMax));
    }
  }
  _rebuildMilkSelects();
});
document.addEventListener('htmx:afterSettle', _rebuildMilkSelects);

const _state = { left: null, right: null, milk: null };

function toggleBreast(side) {
  _state[side] ? _stopBreast(side) : _startBreast(side);
}

function _startBreast(side) {
  const startTime = new Date();
  const ivId = setInterval(() => _tick(side), 1000);
  _state[side] = { startTime, ivId };
  document.getElementById('btn-' + side).classList.add('active');
  document.getElementById('status-' + side).textContent = '授乳終了';
  document.getElementById('cancel-' + side).style.display = '';
  _tick(side);
}

function _stopBreast(side) {
  const { startTime, ivId } = _state[side];
  clearInterval(ivId);
  _state[side] = null;
  document.getElementById('btn-' + side).classList.remove('active');
  document.getElementById('timer-' + side).textContent = '';
  document.getElementById('status-' + side).textContent = '開始';
  document.getElementById('cancel-' + side).style.display = 'none';
  htmx.ajax('POST', '/feedings', {
    target: '#feedings-list',
    swap: 'afterbegin',
    values: {
      started_at: _dtStr(startTime),
      ended_at: _dtStr(new Date()),
      memo: side === 'left' ? '左' : '右',
      user: getUsername()
    }
  });
}

function _tick(side) {
  const elapsed = Date.now() - _state[side].startTime.getTime();
  const m = Math.floor(elapsed / 60000);
  const s = Math.floor((elapsed % 60000) / 1000);
  document.getElementById('timer-' + side).textContent =
    String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function _dtStr(d) {
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate()) +
    'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

function recordDiaper(type) {
  htmx.ajax('POST', '/diapers', {
    target: '#feedings-list',
    swap: 'afterbegin',
    values: { changed_at: _dtStr(new Date()), type, user: getUsername() }
  });
}
function recordEvent(memo) {
  htmx.ajax('POST', '/feedings', {
    target: '#feedings-list',
    swap: 'afterbegin',
    values: { started_at: _dtStr(new Date()), memo, user: getUsername() }
  });
}

function cancelBreast(side) {
  clearInterval(_state[side].ivId);
  _state[side] = null;
  document.getElementById('btn-' + side).classList.remove('active');
  document.getElementById('timer-' + side).textContent = '';
  document.getElementById('status-' + side).textContent = '開始';
  document.getElementById('cancel-' + side).style.display = 'none';
}

function toggleMilk() {
  _state.milk ? _showMilkForm() : _startMilk();
}
function _startMilk() {
  const startTime = new Date();
  const ivId = setInterval(() => _tick('milk'), 1000);
  _state.milk = { startTime, ivId };
  document.getElementById('btn-milk').classList.add('active');
  document.getElementById('status-milk').textContent = '終了';
  document.getElementById('cancel-milk').style.display = '';
  _tick('milk');
}
function _showMilkForm() {
  clearInterval(_state.milk.ivId);
  _state.milk.ivId = null;
  _state.milk.endTime = new Date();
  document.getElementById('btn-milk').classList.remove('active');
  document.getElementById('timer-milk').textContent = '';
  document.getElementById('cancel-milk').style.display = 'none';
  document.getElementById('milk-btn-area').style.display = 'none';
  document.getElementById('milk-form-area').style.display = '';
}
function _confirmMilk() {
  const { startTime, endTime } = _state.milk;
  const bottleType = document.getElementById('milk-type-select').value;
  const amountMl = document.getElementById('milk-amount-select').value;
  _state.milk = null;
  document.getElementById('milk-btn-area').style.display = '';
  document.getElementById('milk-form-area').style.display = 'none';
  document.getElementById('status-milk').textContent = '開始';
  htmx.ajax('POST', '/feedings', {
    target: '#feedings-list',
    swap: 'afterbegin',
    values: { started_at: _dtStr(startTime), ended_at: _dtStr(endTime), memo: 'ミルク', bottle_type: bottleType, amount_ml: amountMl, user: getUsername() }
  });
}
function _resumeMilk() {
  const startTime = _state.milk.startTime;
  const ivId = setInterval(() => _tick('milk'), 1000);
  _state.milk = { startTime, ivId };
  document.getElementById('btn-milk').classList.add('active');
  document.getElementById('status-milk').textContent = '終了';
  document.getElementById('cancel-milk').style.display = '';
  document.getElementById('milk-btn-area').style.display = '';
  document.getElementById('milk-form-area').style.display = 'none';
  _tick('milk');
}
function cancelMilk() {
  if (_state.milk && _state.milk.ivId) clearInterval(_state.milk.ivId);
  _state.milk = null;
  document.getElementById('btn-milk').classList.remove('active');
  document.getElementById('timer-milk').textContent = '';
  document.getElementById('status-milk').textContent = '開始';
  document.getElementById('cancel-milk').style.display = 'none';
  document.getElementById('milk-btn-area').style.display = '';
  document.getElementById('milk-form-area').style.display = 'none';
}
function setStatsTab(btn) {
  document.querySelectorAll('.stats-tab').forEach(function(b) { b.classList.remove('active'); });
  btn.classList.add('active');
}
function _ensureChartJs(cb) {
  if (typeof Chart !== 'undefined') { cb(); return; }
  var s = document.getElementById('chartjs-script');
  if (s) s.addEventListener('load', cb, { once: true });
}
window._statsChartInstances = [];
function _initStatsCharts() {
  var el = document.getElementById('_stats_json');
  if (!el) return;
  _ensureChartJs(function() {
    window._statsChartInstances.forEach(function(c) { try { c.destroy(); } catch(e) {} });
    window._statsChartInstances = [];
    var d = JSON.parse(el.textContent);
    function makeChart(id, config) {
      var canvas = document.getElementById(id);
      if (!canvas) return;
      window._statsChartInstances.push(new Chart(canvas, config));
    }
    var allDates = Array.from(new Set(
      d.dailyFeedings.map(function(r) { return r.date; }).concat(
        d.dailyDiapers.map(function(r) { return r.date; }))
    )).sort();
    if (allDates.length > 0) {
      var fm = {}, um = {}, om = {};
      d.dailyFeedings.forEach(function(r) { fm[r.date] = r.count; });
      d.dailyDiapers.forEach(function(r) { um[r.date] = r.unchi; om[r.date] = r.oshikko; });
      makeChart('chart-daily', {
        type: 'bar',
        data: {
          labels: allDates,
          datasets: [
            { type: 'line', label: '授乳', data: allDates.map(function(dt) { return fm[dt]||0; }),
              borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,.1)',
              fill: false, tension: .3, pointRadius: 3, order: 0 },
            { label: 'おしっこ', data: allDates.map(function(dt) { return om[dt]||0; }),
              backgroundColor: '#7dd3fc', stack: 'diapers', order: 1 },
            { label: 'うんち', data: allDates.map(function(dt) { return um[dt]||0; }),
              backgroundColor: '#f59e0b', stack: 'diapers', order: 1 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
          scales: {
            x: { ticks: { font: { size: 10 } } },
            y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } } }
          }
        }
      });
    }
    if (d.feedingTypes.length > 0) {
      makeChart('chart-types', {
        type: 'doughnut',
        data: {
          labels: d.feedingTypes.map(function(r) { return r.label; }),
          datasets: [{ data: d.feedingTypes.map(function(r) { return r.count; }),
            backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899'] }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'right', labels: { font: { size: 11 }, boxWidth: 12 } } }
        }
      });
    }
    makeChart('chart-hourly', {
      type: 'bar',
      data: {
        labels: d.hourlyFeedings.map(function(r) { return r.hour + '時'; }),
        datasets: [{ label: '授乳回数', data: d.hourlyFeedings.map(function(r) { return r.count; }), backgroundColor: '#8b5cf6', borderRadius: 3 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { font: { size: 9 } } },
          y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } } }
        }
      }
    });
    if (d.userCounts.length > 0) {
      makeChart('chart-user', {
        type: 'bar',
        data: {
          labels: d.userCounts.map(function(r) { return r.user; }),
          datasets: [
            { label: '授乳', data: d.userCounts.map(function(r) { return r.feedings; }), backgroundColor: '#3b82f6', borderRadius: 3 },
            { label: 'おむつ替え', data: d.userCounts.map(function(r) { return r.diapers; }), backgroundColor: '#f59e0b', borderRadius: 3 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
          scales: {
            x: { ticks: { font: { size: 11 } } },
            y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } } }
          }
        }
      });
    }
  });
}
document.addEventListener('htmx:afterSettle', _initStatsCharts);
`;

export function layout(body: string): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nursetime</title>
  <script src="/htmx.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.6/dist/chart.umd.min.js" defer id="chartjs-script"></script>
  <style>${CSS}</style>
</head>
<body>
  <header>
    <div class="header-inner">
      <h1>🍼 Nursetime</h1>
      <div class="header-right">
        <input type="text" id="username-input" class="username-input" placeholder="ユーザ名" oninput="saveUsername(this.value)" maxlength="20" autocomplete="off">
        <button type="button" class="settings-btn" hx-get="/stats" hx-target="#stats-modal-container" hx-swap="innerHTML" title="統計">📊</button>
        <button type="button" class="settings-btn" onclick="toggleSettings()" title="設定">⚙️</button>
      </div>
    </div>
    <div id="settings-panel" class="settings-panel" style="display:none">
      <div class="settings-inner">
        <span class="settings-label">ミルク量の範囲</span>
        <div class="form-row">
          <div class="form-field">
            <label>最小量</label>
            <select id="milk-min-select" onchange="saveMilkMin(this.value)"></select>
          </div>
          <div class="form-field">
            <label>最大量</label>
            <select id="milk-max-select" onchange="saveMilkMax(this.value)"></select>
          </div>
        </div>
      </div>
    </div>
  </header>
  <div class="container">${body}</div>
  <div id="stats-modal-container"></div>
  <script>${SCRIPT}</script>
</body>
</html>`;
}

export function breastButtons(): string {
  return `
<div class="actions-section">
  <div></div>
  <div class="breast-milk-group">
    <div class="breast-pair">
      <div class="breast-col">
        <button class="breast-btn" id="btn-left" onclick="toggleBreast('left')" type="button">
          <span class="breast-icon">🤱</span>
          <span class="breast-label">母乳左</span>
          <span class="breast-timer" id="timer-left"></span>
          <span class="breast-status" id="status-left">開始</span>
        </button>
        <button class="cancel-btn" id="cancel-left" onclick="cancelBreast('left')" type="button" style="display:none">キャンセル</button>
      </div>
      <div class="breast-col">
        <button class="breast-btn" id="btn-right" onclick="toggleBreast('right')" type="button">
          <span class="breast-icon">🤱</span>
          <span class="breast-label">母乳右</span>
          <span class="breast-timer" id="timer-right"></span>
          <span class="breast-status" id="status-right">開始</span>
        </button>
        <button class="cancel-btn" id="cancel-right" onclick="cancelBreast('right')" type="button" style="display:none">キャンセル</button>
      </div>
    </div>
    <div class="milk-col">
      <div id="milk-btn-area">
        <button class="breast-btn milk-btn" id="btn-milk" onclick="toggleMilk()" type="button">
          <span class="breast-icon">🍼</span>
          <span class="breast-label">哺乳瓶</span>
          <span class="breast-timer" id="timer-milk"></span>
          <span class="breast-status" id="status-milk">開始</span>
        </button>
        <button class="cancel-btn" id="cancel-milk" onclick="cancelMilk()" type="button" style="display:none">キャンセル</button>
      </div>
      <div id="milk-form-area" class="milk-record-form" style="display:none">
        <div class="form-row">
          <div class="form-field">
            <label>種類</label>
            <select id="milk-type-select">
              <option value="母乳">母乳</option>
              <option value="ミルク" selected>ミルク</option>
            </select>
          </div>
          <div class="form-field">
            <label>量</label>
            <select id="milk-amount-select"></select>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-primary btn-sm" onclick="_confirmMilk()">記録する</button>
          <button type="button" class="btn-secondary btn-sm" onclick="_resumeMilk()">続ける</button>
        </div>
      </div>
    </div>
  </div>
  <div class="diaper-col">
    <button class="diaper-btn" onclick="recordDiaper('\u3046\u3093\u3061')" type="button">💩 \u3046\u3093\u3061</button>
    <button class="diaper-btn" onclick="recordDiaper('\u304a\u3057\u3063\u3053')" type="button">💧 \u304a\u3057\u3063\u3053</button>
    <button class="diaper-btn" onclick="recordDiaper('\u4e21\u65b9')" type="button">💩💧 \u4e21\u65b9</button>
    <button class="diaper-btn" onclick="recordEvent('\u3052\u3063\u3077')" type="button">💨 \u3052\u3063\u3077</button>
    <button class="diaper-btn" onclick="recordEvent('嘔吐')" type="button">🤮 嘔吐</button>
  </div>
</div>`;
}

export function feedingItem(f: Feeding): string {
  const isMilk = f.memo === "ミルク";
  const isLeft = f.memo === "左";
  const isEvent = f.memo !== null && f.memo !== "左" && f.memo !== "右" && f.memo !== "ミルク";
  const duration = calcDuration(f.started_at, f.ended_at);
  const card = `<div class="tl-card"
      hx-get="/feedings/${f.id}/edit"
      hx-target="#feeding-${f.id}"
      hx-swap="outerHTML"
      role="button"
      tabindex="0"
      title="クリックして編集"
      onkeydown="if(event.key==='Enter'||event.key===' ')this.click()">
      <div class="tl-card-row">
        ${isMilk ? '<span style="font-size:1rem;flex-shrink:0">🍼</span>' : ''}
      ${isMilk && f.bottle_type ? `<div class="bottle-content"><div class="bottle-info">${esc(f.bottle_type)}</div>${f.amount_ml ? `<div class="bottle-amount">${f.amount_ml}ml</div>` : ''}</div>` : ''}
        <div class="tl-card-info">
          ${isEvent ? `<span class="feeding-duration">${esc(f.memo!)}</span>` : `<span class="feeding-duration">${duration || "—"}</span>`}
          ${f.user ? `<span class="record-user">${esc(f.user)}</span>` : ""}
        </div>
        <button class="btn-sm btn-danger"
          onclick="event.stopPropagation()"
          hx-delete="/feedings/${f.id}"
          hx-target="#feeding-${f.id}"
          hx-swap="outerHTML"
          hx-confirm="この記録を削除しますか？">✕</button>
      </div>
    </div>`;
  if (isMilk) {
    return `
<div class="tl-row" id="feeding-${f.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(f.started_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-cell-span2">${card}</div>
  <div class="tl-cell"></div>
</div>`;
  }
  if (isEvent) {
    return `
<div class="tl-row" id="feeding-${f.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(f.started_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-cell"></div>
  <div class="tl-cell"></div>
  <div class="tl-cell">${card}</div>
</div>`;
  }
  return `
<div class="tl-row" id="feeding-${f.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(f.started_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-cell">${isLeft ? card : ""}</div>
  <div class="tl-cell">${isLeft ? "" : card}</div>
  <div class="tl-cell"></div>
</div>`;
}

function milkAmountOptions(selected: number | null): string {
  let html = "";
  for (let ml = 10; ml <= 500; ml += 10) {
    html += `<option value="${ml}"${selected === ml ? " selected" : ""}>${ml}ml</option>`;
  }
  return html;
}

export function feedingEditForm(f: Feeding): string {
  const isMilk = f.memo === "ミルク";
  return `
<div class="tl-row" id="feeding-${f.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(f.started_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-edit-form">
    <form hx-put="/feedings/${f.id}"
      hx-target="#feeding-${f.id}"
      hx-swap="outerHTML">
      <div class="form-row">
        <div class="form-field">
          <label>開始時刻 *</label>
          <input type="datetime-local" name="started_at" value="${f.started_at.slice(0, 16)}" required>
        </div>
        <div class="form-field">
          <label>終了時刻</label>
          <input type="datetime-local" name="ended_at" value="${f.ended_at ? f.ended_at.slice(0, 16) : ""}">
        </div>
      </div>
      ${isMilk ? `
      <div class="form-row" style="margin-top:.5rem">
        <div class="form-field">
          <label>種類</label>
          <select name="bottle_type">
            <option value="\u6bcd\u4e73"${f.bottle_type === "\u6bcd\u4e73" ? " selected" : ""}>母乳</option>
            <option value="\u30df\u30eb\u30af"${f.bottle_type !== "\u6bcd\u4e73" ? " selected" : ""}>ミルク</option>
          </select>
        </div>
        <div class="form-field">
          <label>量</label>
          <select name="amount_ml">${milkAmountOptions(f.amount_ml)}</select>
        </div>
      </div>
      <input type="hidden" name="memo" value="\u30df\u30eb\u30af">` : `
      <div class="form-field" style="margin-top:.5rem">
        <label>メモ</label>
        <textarea name="memo">${f.memo ? esc(f.memo) : ""}</textarea>
      </div>`}
      <div class="form-actions">
        <button type="submit" class="btn-primary btn-sm">保存</button>
        <button type="button" class="btn-secondary btn-sm"
          hx-get="/feedings/${f.id}"
          hx-target="#feeding-${f.id}"
          hx-swap="outerHTML">キャンセル</button>
      </div>
    </form>
  </div>
</div>`;
}


export function diaperItem(d: Diaper): string {
  return `
<div class="tl-row" id="diaper-${d.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(d.changed_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-cell"></div>
  <div class="tl-cell"></div>
  <div class="tl-cell">
    <div class="tl-card"
      hx-get="/diapers/${d.id}/edit"
      hx-target="#diaper-${d.id}"
      hx-swap="outerHTML"
      role="button"
      tabindex="0"
      title="クリックして編集"
      onkeydown="if(event.key==='Enter'||event.key===' ')this.click()">
      <div class="tl-card-row">
        <div class="tl-card-info">
          <span class="diaper-type">${esc(d.type)}</span>
          ${d.user ? `<span class="record-user">👤 ${esc(d.user)}</span>` : ""}
        </div>
        <button class="btn-sm btn-danger"
          onclick="event.stopPropagation()"
          hx-delete="/diapers/${d.id}"
          hx-target="#diaper-${d.id}"
          hx-swap="outerHTML"
          hx-confirm="この記録を削除しますか？">✕</button>
      </div>
    </div>
  </div>
</div>`;
}

export function diaperEditForm(d: Diaper): string {
  return `
<div class="tl-row" id="diaper-${d.id}">
  <div class="tl-time">
    <div class="tl-node">${fmtTime(d.changed_at)}</div>
    <div class="tl-line"></div>
  </div>
  <div class="tl-edit-form">
    <form hx-put="/diapers/${d.id}"
      hx-target="#diaper-${d.id}"
      hx-swap="outerHTML">
      <div class="form-row">
        <div class="form-field">
          <label>時刻 *</label>
          <input type="datetime-local" name="changed_at" value="${d.changed_at.slice(0, 16)}" required>
        </div>
        <div class="form-field">
          <label>種類</label>
          <select name="type">
            <option value="うんち"${d.type === "うんち" ? " selected" : ""}>💩 うんち</option>
            <option value="おしっこ"${d.type === "おしっこ" ? " selected" : ""}>💧 おしっこ</option>
            <option value="両方"${d.type === "両方" ? " selected" : ""}>🔄 両方</option>
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button type="submit" class="btn-primary btn-sm">保存</button>
        <button type="button" class="btn-secondary btn-sm"
          hx-get="/diapers/${d.id}"
          hx-target="#diaper-${d.id}"
          hx-swap="outerHTML">キャンセル</button>
      </div>
    </form>
  </div>
</div>`;
}

export function allRecords(feedingItems: Feeding[], diaperItems: Diaper[]): string {
  type Row = { time: string; html: string };
  const rows: Row[] = [
    ...feedingItems.map(f => ({ time: f.started_at, html: feedingItem(f) })),
    ...diaperItems.map(d => ({ time: d.changed_at, html: diaperItem(d) })),
  ];
  rows.sort((a, b) => b.time.localeCompare(a.time));
  if (rows.length === 0) {
    return `<p class="empty">まだ記録がありません。</p>`;
  }
  return rows.map(r => r.html).join("");
}

function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/<\//g, "<\\/");
}

export function statsChartsHtml(period: number, data: StatsData): string {
  const hasDailyData = data.dailyFeedings.length > 0 || data.dailyDiapers.length > 0;
  const hasTypeData = data.feedingTypes.length > 0;
  const hasUsers = data.userCounts.length > 0;
  if (!hasDailyData && !hasTypeData) {
    return `<p class="empty">この期間のデータはありません。</p>`;
  }
  return `
<script id="_stats_json" type="application/json">${safeJson(data)}<\/script>
${hasDailyData ? `
<div class="chart-section">
  <div class="chart-title">日別 授乳・おむつ回数</div>
  <div class="chart-wrap"><canvas id="chart-daily"></canvas></div>
</div>` : ""}
${hasTypeData ? `
<div class="chart-section">
  <div class="chart-title">授乳種別 内訳</div>
  <div class="chart-wrap chart-wrap-sm"><canvas id="chart-types"></canvas></div>
</div>` : ""}
<div class="chart-section">
  <div class="chart-title">時間帯別 授乳数</div>
  <div class="chart-wrap"><canvas id="chart-hourly"></canvas></div>
</div>
${hasUsers ? `
<div class="chart-section">
  <div class="chart-title">ユーザ別 作業量</div>
  <div class="chart-wrap"><canvas id="chart-user"></canvas></div>
</div>` : ""}`;
}

export function statsPanel(period: number, data: StatsData): string {
  return `
<div class="stats-overlay" id="stats-overlay" onclick="if(event.target===this)document.getElementById('stats-overlay').remove()">
  <div class="stats-modal">
    <div class="stats-modal-header">
      <h2>📊 統計</h2>
      <button type="button" class="stats-close-btn" onclick="document.getElementById('stats-overlay').remove()" title="閉じる">✕</button>
    </div>
    <div class="stats-period-tabs">
      <button type="button" class="stats-tab${period === 7 ? " active" : ""}" hx-get="/stats/charts?period=7" hx-target="#stats-charts-area" hx-swap="innerHTML" onclick="setStatsTab(this)">7日</button>
      <button type="button" class="stats-tab${period === 30 ? " active" : ""}" hx-get="/stats/charts?period=30" hx-target="#stats-charts-area" hx-swap="innerHTML" onclick="setStatsTab(this)">30日</button>
      <button type="button" class="stats-tab${period === 0 ? " active" : ""}" hx-get="/stats/charts?period=0" hx-target="#stats-charts-area" hx-swap="innerHTML" onclick="setStatsTab(this)">全期間</button>
    </div>
    <div id="stats-charts-area">
      ${statsChartsHtml(period, data)}
    </div>
  </div>
</div>`;
}
