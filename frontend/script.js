/* ═══════════════════════════════════════════════════════════
   SentimentAI Dashboard — script.js
   ═══════════════════════════════════════════════════════════ */

const API = 'http://localhost:5000';

// ── DOM refs — Chat ───────────────────────────────────────
const chatMessages    = document.getElementById('chat-messages');
const chatInput       = document.getElementById('chat-input');
const btnSend         = document.getElementById('btn-send');
const btnClear        = document.getElementById('btn-clear');
const charCountEl     = document.getElementById('char-count');

const statusDot       = document.getElementById('status-dot');
const statusText      = document.getElementById('status-text');

const statTotal       = document.getElementById('stat-total');
const statPos         = document.getElementById('stat-pos');
const statNeg         = document.getElementById('stat-neg');
const statNeu         = document.getElementById('stat-neu');

const resultCard      = document.getElementById('result-card');
const resultEmoji     = document.getElementById('result-emoji');
const resultSentiment = document.getElementById('result-sentiment');
const resultPreview   = document.getElementById('result-text-preview');
const confValue       = document.getElementById('confidence-value');
const confBar         = document.getElementById('confidence-bar');

const probPos         = document.getElementById('prob-pos');
const probNeg         = document.getElementById('prob-neg');

const avgConfBar      = document.getElementById('avg-conf-bar');
const avgConfValue    = document.getElementById('avg-conf-value');

// ── DOM refs — YouTube ────────────────────────────────────
const ytUrlInput       = document.getElementById('yt-url-input');
const ytMaxSelect      = document.getElementById('yt-max-select');
const btnYtAnalyze     = document.getElementById('btn-yt-analyze');

const ytProgressSec    = document.getElementById('yt-progress-section');
const ytProgressLabel  = document.getElementById('yt-progress-label');
const ytProgressFill   = document.getElementById('yt-progress-fill');
const ytStepList       = document.getElementById('yt-step-list');

const ytErrorSec       = document.getElementById('yt-error-section');
const ytErrorText      = document.getElementById('yt-error-text');

const ytReportSec      = document.getElementById('yt-report-section');
const ytThumb          = document.getElementById('yt-thumb');
const ytVideoTitle     = document.getElementById('yt-video-title');
const ytVideoAuthor    = document.getElementById('yt-video-author');
const ytVideoMeta      = document.getElementById('yt-video-meta');

const ytStatTotal      = document.getElementById('yt-stat-total');
const ytStatPos        = document.getElementById('yt-stat-pos');
const ytStatNeg        = document.getElementById('yt-stat-neg');
const ytStatNeu        = document.getElementById('yt-stat-neu');
const ytStatPosPct     = document.getElementById('yt-stat-pos-pct');
const ytStatNegPct     = document.getElementById('yt-stat-neg-pct');
const ytStatNeuPct     = document.getElementById('yt-stat-neu-pct');

const ytTopPositive    = document.getElementById('yt-top-positive');
const ytTopNegative    = document.getElementById('yt-top-negative');

const btnExportCsv     = document.getElementById('btn-export-csv');
const btnExportPdf     = document.getElementById('btn-export-pdf');

// ── Sentiment config ──────────────────────────────────────
const SENTIMENT_META = {
  positive: { emoji: '😊', label: 'Positive', cssClass: 'positive' },
  negative: { emoji: '😞', label: 'Negative', cssClass: 'negative' },
  neutral:  { emoji: '😐', label: 'Neutral',  cssClass: 'neutral'  },
};

const CHART_COLORS = {
  positive: 'rgba(63, 185, 80,  0.85)',
  negative: 'rgba(248, 81, 73,  0.85)',
  neutral:  'rgba(227, 179, 65, 0.85)',
};

// ── Chat charts ───────────────────────────────────────────
let donutChart = null;
let barChart   = null;

// ── YouTube charts ────────────────────────────────────────
let ytDonutChart = null;
let ytConfChart  = null;

// ── Shared state ──────────────────────────────────────────
let recentHistory  = [];      // last 10 for chat bar chart
let ytReportData   = null;    // last YouTube analysis result

// ═══════════════════════════════════════════════════════════
// TAB SWITCHING
// ═══════════════════════════════════════════════════════════

function switchTab(tabId) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.remove('hidden');
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  // Show header stats only on chat tab
  document.getElementById('header-stats').style.display =
    tabId === 'tab-chat' ? 'flex' : 'none';
}

// ═══════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════

function truncate(str, max = 55) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

function fmtPct(val) {
  return (val * 100).toFixed(1) + '%';
}

function pct(count, total) {
  return total ? Math.round((count / total) * 100) + '%' : '0%';
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ═══════════════════════════════════════════════════════════
// CHART BUILDERS — CHAT
// ═══════════════════════════════════════════════════════════

function buildDonutChart() {
  const ctx = document.getElementById('donut-chart').getContext('2d');
  donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Positive', 'Negative', 'Neutral'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: [CHART_COLORS.positive, CHART_COLORS.negative, CHART_COLORS.neutral],
        borderColor: '#1c2333', borderWidth: 3, hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#7d8590', font: { size: 11 }, boxWidth: 10, padding: 10 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } }
      }
    }
  });
}

function buildBarChart() {
  const ctx = document.getElementById('bar-chart').getContext('2d');
  barChart = new Chart(ctx, {
    type: 'bar',
    data: { labels: [], datasets: [{ label: 'Sentiment', data: [], backgroundColor: [], borderRadius: 5, borderSkipped: false }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: { min: -1.3, max: 1.3, ticks: { color: '#7d8590', font: { size: 10 }, callback: v => v === 1 ? '+' : v === -1 ? '−' : '○', stepSize: 1 }, grid: { color: '#30363d' } },
        x: { ticks: { color: '#7d8590', font: { size: 10 } }, grid: { display: false } }
      },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => { const v = ctx.raw; return v > 0 ? ' Positive' : v < 0 ? ' Negative' : ' Neutral'; } } } }
    }
  });
}

// ═══════════════════════════════════════════════════════════
// CHART BUILDERS — YOUTUBE
// ═══════════════════════════════════════════════════════════

function buildYtDonutChart() {
  const ctx = document.getElementById('yt-donut-chart').getContext('2d');
  ytDonutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Positive', 'Negative', 'Neutral'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: [CHART_COLORS.positive, CHART_COLORS.negative, CHART_COLORS.neutral],
        borderColor: '#1c2333', borderWidth: 3, hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#7d8590', font: { size: 11 }, boxWidth: 10, padding: 8 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} comments` } }
      }
    }
  });
}

function buildYtConfChart() {
  const ctx = document.getElementById('yt-conf-chart').getContext('2d');
  ytConfChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Positive', 'Negative', 'Neutral'],
      datasets: [{
        label: 'Avg Confidence %',
        data: [0, 0, 0],
        backgroundColor: [CHART_COLORS.positive, CHART_COLORS.negative, CHART_COLORS.neutral],
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: { min: 0, max: 100, ticks: { color: '#7d8590', font: { size: 10 }, callback: v => v + '%' }, grid: { color: '#30363d' } },
        x: { ticks: { color: '#7d8590', font: { size: 11 } }, grid: { display: false } }
      },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw.toFixed(1)}% avg confidence` } } }
    }
  });
}

// ═══════════════════════════════════════════════════════════
// STATUS INDICATOR
// ═══════════════════════════════════════════════════════════

async function checkHealth() {
  try {
    const res = await fetch(`${API}/health`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Connected';
      return true;
    }
  } catch { /* fall through */ }
  statusDot.className = 'status-dot offline';
  statusText.textContent = 'Offline';
  return false;
}

// ═══════════════════════════════════════════════════════════
// CHAT — TYPING INDICATOR
// ═══════════════════════════════════════════════════════════

function showTyping() {
  const el = document.createElement('div');
  el.className = 'message bot'; el.id = 'typing-indicator';
  el.innerHTML = `
    <div class="typing-indicator">
      <span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>
    </div><div class="message-meta">Analysing…</div>`;
  chatMessages.appendChild(el); scrollToBottom();
}
function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

// ═══════════════════════════════════════════════════════════
// CHAT — RENDERING
// ═══════════════════════════════════════════════════════════

function appendUserMessage(text) {
  const el = document.createElement('div');
  el.className = 'message user';
  el.innerHTML = `
    <div class="message-bubble">${escapeHtml(text)}</div>
    <div class="message-meta">You · ${timeNow()}</div>`;
  chatMessages.appendChild(el); scrollToBottom();
}

function appendResultMessage(text, result) {
  const meta = SENTIMENT_META[result.sentiment] || SENTIMENT_META.neutral;
  const confPct = Math.round(result.confidence * 100);
  const el = document.createElement('div');
  el.className = 'message bot';
  el.innerHTML = `
    <div class="result-bubble ${meta.cssClass}">
      <div class="rb-header">
        <span class="rb-emoji">${meta.emoji}</span>
        <span class="rb-label ${meta.cssClass}">${meta.label}</span>
      </div>
      <div class="rb-conf-bar-track"><div class="rb-conf-bar-fill" style="width:${confPct}%"></div></div>
      <div class="rb-conf-text">Confidence: ${confPct}%</div>
    </div>
    <div class="message-meta">SentimentAI · ${timeNow()}</div>`;
  chatMessages.appendChild(el); scrollToBottom();
}

// ═══════════════════════════════════════════════════════════
// CHAT — ANALYTICS PANEL
// ═══════════════════════════════════════════════════════════

function updateResultCard(text, result) {
  const meta = SENTIMENT_META[result.sentiment] || SENTIMENT_META.neutral;
  const confPct = Math.round(result.confidence * 100);
  resultCard.className = `result-card ${meta.cssClass}`;
  resultEmoji.textContent = meta.emoji;
  resultSentiment.textContent = meta.label;
  resultPreview.textContent = truncate(text);
  confValue.textContent = confPct + '%';
  confBar.style.width = confPct + '%';
  const probs = result.probabilities || {};
  probPos.textContent = probs.positive !== undefined ? fmtPct(probs.positive) : '—';
  probNeg.textContent = probs.negative !== undefined ? fmtPct(probs.negative) : '—';
}

function updateStats(stats) {
  statTotal.textContent = stats.total;
  statPos.textContent   = stats.positive;
  statNeg.textContent   = stats.negative;
  statNeu.textContent   = stats.neutral;
  const avgPct = Math.round((stats.avg_confidence || 0) * 100);
  avgConfBar.style.width = avgPct + '%';
  avgConfValue.textContent = avgPct + '%';
  if (donutChart) {
    donutChart.data.datasets[0].data = [stats.positive, stats.negative, stats.neutral];
    donutChart.update();
  }
}

function updateBarChart(sentiment) {
  if (!barChart) return;
  const scoreMap = { positive: 1, neutral: 0, negative: -1 };
  const colorMap = { positive: CHART_COLORS.positive, negative: CHART_COLORS.negative, neutral: CHART_COLORS.neutral };
  recentHistory.push({ sentiment, score: scoreMap[sentiment] ?? 0 });
  if (recentHistory.length > 10) recentHistory.shift();
  barChart.data.labels = recentHistory.map((_, i) => `#${i + 1}`);
  barChart.data.datasets[0].data = recentHistory.map(h => h.score);
  barChart.data.datasets[0].backgroundColor = recentHistory.map(h => colorMap[h.sentiment]);
  barChart.update();
}

// ═══════════════════════════════════════════════════════════
// CHAT — SEND / CLEAR
// ═══════════════════════════════════════════════════════════

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = ''; charCountEl.textContent = '0';
  charCountEl.parentElement.classList.remove('warn');
  btnSend.disabled = true;
  appendUserMessage(text); showTyping();
  try {
    const res = await fetch(`${API}/predict`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }), signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const result = await res.json();
    removeTyping(); appendResultMessage(text, result);
    updateResultCard(text, result); updateBarChart(result.sentiment);
    const statsRes = await fetch(`${API}/stats`);
    if (statsRes.ok) updateStats(await statsRes.json());
  } catch {
    removeTyping();
    const errEl = document.createElement('div');
    errEl.className = 'message bot';
    errEl.innerHTML = `<div class="message-bubble" style="border:1px solid var(--neg);background:var(--neg-bg);">
      Could not reach the backend. Make sure <code>app.py</code> is running on port 5000.</div>`;
    chatMessages.appendChild(errEl); scrollToBottom();
    statusDot.className = 'status-dot offline'; statusText.textContent = 'Offline';
  }
  btnSend.disabled = false; chatInput.focus();
}

async function clearSession() {
  try { await fetch(`${API}/clear`, { method: 'POST' }); } catch { /* offline */ }
  chatMessages.innerHTML = `
    <div class="message bot">
      <div class="message-bubble">Session cleared. Start a new analysis!</div>
      <div class="message-meta">SentimentAI</div>
    </div>`;
  recentHistory = [];
  resultCard.className = 'result-card';
  resultEmoji.textContent = '❓'; resultSentiment.textContent = 'Awaiting input…';
  resultPreview.textContent = ''; confValue.textContent = '—'; confBar.style.width = '0%';
  probPos.textContent = '—'; probNeg.textContent = '—';
  avgConfBar.style.width = '0%'; avgConfValue.textContent = '—';
  updateStats({ total: 0, positive: 0, negative: 0, neutral: 0, avg_confidence: 0 });
  if (barChart) { barChart.data.labels = []; barChart.data.datasets[0].data = []; barChart.data.datasets[0].backgroundColor = []; barChart.update(); }
}

// ═══════════════════════════════════════════════════════════
// YOUTUBE — PROGRESS HELPERS
// ═══════════════════════════════════════════════════════════

const YT_STEPS = [
  'Validating YouTube URL',
  'Fetching video metadata',
  'Downloading comments',
  'Running sentiment analysis',
  'Generating report',
];

function showYtProgress(stepIndex, pctVal) {
  ytProgressSec.classList.remove('hidden');
  ytErrorSec.classList.add('hidden');
  ytReportSec.classList.add('hidden');

  ytProgressLabel.textContent = YT_STEPS[stepIndex] + '…';
  ytProgressFill.style.width = pctVal + '%';

  ytStepList.innerHTML = YT_STEPS.map((s, i) => {
    const cls = i < stepIndex ? 'done' : i === stepIndex ? 'active' : '';
    const icon = i < stepIndex ? '✓' : i === stepIndex ? '►' : '○';
    return `<div class="yt-step ${cls}"><span class="yt-step-dot"></span>${icon} ${s}</div>`;
  }).join('');
}

function showYtError(msg) {
  ytProgressSec.classList.add('hidden');
  ytReportSec.classList.add('hidden');
  ytErrorSec.classList.remove('hidden');
  ytErrorText.textContent = msg;
}

function hideYtProgress() {
  ytProgressSec.classList.add('hidden');
}

// ═══════════════════════════════════════════════════════════
// YOUTUBE — ANALYZE
// ═══════════════════════════════════════════════════════════

async function analyzeYoutube() {
  const url = ytUrlInput.value.trim();
  if (!url) { ytUrlInput.focus(); return; }

  const maxComments = parseInt(ytMaxSelect.value, 10);
  btnYtAnalyze.disabled = true;
  ytReportSec.classList.add('hidden');
  ytErrorSec.classList.add('hidden');

  // Animated progress steps
  showYtProgress(0, 5);
  await sleep(300);
  showYtProgress(1, 20);
  await sleep(500);
  showYtProgress(2, 35);

  let data;
  try {
    // Step 3 progress update mid-request
    const progressTimer = setTimeout(() => showYtProgress(3, 65), 2000);

    const res = await fetch(`${API}/youtube/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, max_comments: maxComments }),
      signal: AbortSignal.timeout(120000),   // 2-min timeout for large comment sets
    });
    clearTimeout(progressTimer);

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `Server error ${res.status}` }));
      throw new Error(err.error || `Server error ${res.status}`);
    }
    data = await res.json();
  } catch (err) {
    showYtError(err.message || 'Analysis failed. Please try again.');
    btnYtAnalyze.disabled = false;
    return;
  }

  showYtProgress(4, 95);
  await sleep(400);

  hideYtProgress();
  ytReportData = data;
  renderYtReport(data);
  btnYtAnalyze.disabled = false;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ═══════════════════════════════════════════════════════════
// YOUTUBE — RENDER REPORT
// ═══════════════════════════════════════════════════════════

function renderYtReport(data) {
  const { metadata, stats, results, total_comments } = data;

  // Video card
  ytThumb.src = metadata.thumbnail;
  ytThumb.onerror = () => { ytThumb.style.display = 'none'; };
  ytVideoTitle.textContent  = metadata.title;
  ytVideoAuthor.textContent = metadata.author;
  ytVideoMeta.textContent   = `${total_comments} comments analyzed`;

  // Stat cards
  const total = stats.total;
  ytStatTotal.textContent = total;

  ytStatPos.textContent    = stats.positive;
  ytStatPosPct.textContent = pct(stats.positive, total);
  ytStatNeg.textContent    = stats.negative;
  ytStatNegPct.textContent = pct(stats.negative, total);
  ytStatNeu.textContent    = stats.neutral;
  ytStatNeuPct.textContent = pct(stats.neutral, total);

  // Donut chart
  if (!ytDonutChart) buildYtDonutChart();
  ytDonutChart.data.datasets[0].data = [stats.positive, stats.negative, stats.neutral];
  ytDonutChart.update();

  // Confidence bar chart
  if (!ytConfChart) buildYtConfChart();
  const confBySentiment = stats.avg_confidence_by_sentiment || {};
  ytConfChart.data.datasets[0].data = [
    Math.round((confBySentiment.positive || 0) * 100),
    Math.round((confBySentiment.negative || 0) * 100),
    Math.round((confBySentiment.neutral  || 0) * 100),
  ];
  ytConfChart.update();

  // Top comments
  const topPositive = results
    .filter(r => r.sentiment === 'positive')
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  const topNegative = results
    .filter(r => r.sentiment === 'negative')
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  ytTopPositive.innerHTML = topPositive.length
    ? topPositive.map(r => renderCommentItem(r, 'positive')).join('')
    : '<div style="padding:12px;color:var(--text-muted);font-size:12px;">No positive comments found.</div>';

  ytTopNegative.innerHTML = topNegative.length
    ? topNegative.map(r => renderCommentItem(r, 'negative')).join('')
    : '<div style="padding:12px;color:var(--text-muted);font-size:12px;">No negative comments found.</div>';

  ytReportSec.classList.remove('hidden');
  ytReportSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderCommentItem(r, cls) {
  const confPct = Math.round(r.confidence * 100);
  return `
    <div class="yt-comment-item ${cls}">
      <div class="yt-comment-text">${escapeHtml(r.text)}</div>
      <div class="yt-comment-conf">
        <span>${confPct}% confidence</span>
        <div class="yt-mini-bar-track ${cls}">
          <div class="yt-mini-bar-fill" style="width:${confPct}%"></div>
        </div>
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════════════════
// YOUTUBE — EXPORT CSV
// ═══════════════════════════════════════════════════════════

async function exportCSV() {
  if (!ytReportData) return;
  try {
    const res = await fetch(`${API}/youtube/export/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        results:     ytReportData.results,
        video_title: ytReportData.metadata.title,
      }),
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = res.headers.get('Content-Disposition')
      ?.split('filename=')[1]?.replace(/"/g, '')
      || 'sentiment_report.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (err) {
    alert('CSV export failed: ' + err.message);
  }
}

// ═══════════════════════════════════════════════════════════
// YOUTUBE — EXPORT PDF  (browser print window)
// ═══════════════════════════════════════════════════════════

function exportPDF() {
  if (!ytReportData) return;
  const { metadata, stats, results } = ytReportData;
  const total = stats.total;

  const topPos = results.filter(r => r.sentiment === 'positive').sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  const topNeg = results.filter(r => r.sentiment === 'negative').sort((a, b) => b.confidence - a.confidence).slice(0, 5);

  const commentRows = (arr, color) => arr.map((r, i) =>
    `<tr>
      <td style="padding:6px 8px;color:#666;">${i + 1}</td>
      <td style="padding:6px 8px;">${escapeHtml(r.text.slice(0, 120))}${r.text.length > 120 ? '…' : ''}</td>
      <td style="padding:6px 8px;font-weight:600;color:${color};">${Math.round(r.confidence * 100)}%</td>
    </tr>`
  ).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Sentiment Report — ${escapeHtml(metadata.title)}</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; color: #1a1a2e; margin: 0; padding: 32px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .sub { color: #666; font-size: 13px; margin-bottom: 24px; }
    .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .8px; color: #666; margin: 24px 0 10px; border-bottom: 1px solid #e0e0e0; padding-bottom: 4px; }
    .stats { display: flex; gap: 16px; flex-wrap: wrap; }
    .stat-box { border: 1px solid #ddd; border-radius: 8px; padding: 14px 20px; min-width: 120px; text-align: center; }
    .stat-num { font-size: 28px; font-weight: 700; }
    .stat-lbl { font-size: 11px; color: #888; text-transform: uppercase; }
    .stat-pct { font-size: 13px; font-weight: 600; margin-top: 2px; }
    .pos-num { color: #3fb950; } .neg-num { color: #f85149; } .neu-num { color: #e3b341; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; padding: 8px; background: #f5f5f5; font-weight: 600; }
    td { border-bottom: 1px solid #f0f0f0; vertical-align: top; }
    .footer { margin-top: 32px; font-size: 11px; color: #aaa; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <h1>YouTube Sentiment Analysis Report</h1>
  <div class="sub">
    <strong>${escapeHtml(metadata.title)}</strong> · ${escapeHtml(metadata.author)}<br>
    Generated: ${new Date().toLocaleString()} · ${total} comments analyzed
  </div>

  <div class="section-title">Overall Sentiment</div>
  <div class="stats">
    <div class="stat-box">
      <div class="stat-num">${total}</div>
      <div class="stat-lbl">Total Comments</div>
    </div>
    <div class="stat-box">
      <div class="stat-num pos-num">${stats.positive}</div>
      <div class="stat-lbl">Positive</div>
      <div class="stat-pct pos-num">${pct(stats.positive, total)}</div>
    </div>
    <div class="stat-box">
      <div class="stat-num neg-num">${stats.negative}</div>
      <div class="stat-lbl">Negative</div>
      <div class="stat-pct neg-num">${pct(stats.negative, total)}</div>
    </div>
    <div class="stat-box">
      <div class="stat-num neu-num">${stats.neutral}</div>
      <div class="stat-lbl">Neutral</div>
      <div class="stat-pct neu-num">${pct(stats.neutral, total)}</div>
    </div>
    <div class="stat-box">
      <div class="stat-num">${Math.round(stats.avg_confidence * 100)}%</div>
      <div class="stat-lbl">Avg Confidence</div>
    </div>
  </div>

  ${topPos.length ? `
  <div class="section-title">Top Positive Comments</div>
  <table>
    <thead><tr><th>#</th><th>Comment</th><th>Confidence</th></tr></thead>
    <tbody>${commentRows(topPos, '#3fb950')}</tbody>
  </table>` : ''}

  ${topNeg.length ? `
  <div class="section-title">Top Negative Comments</div>
  <table>
    <thead><tr><th>#</th><th>Comment</th><th>Confidence</th></tr></thead>
    <tbody>${commentRows(topNeg, '#f85149')}</tbody>
  </table>` : ''}

  <div class="footer">
    Generated by SentimentAI · Python · Flask · scikit-learn · TF-IDF · Logistic Regression
  </div>
  <script>window.onload = () => { window.print(); }<\/script>
</body>
</html>`;

  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
}

// ═══════════════════════════════════════════════════════════
// EVENT LISTENERS
// ═══════════════════════════════════════════════════════════

// Chat
chatInput.addEventListener('input', () => {
  const len = chatInput.value.length;
  charCountEl.textContent = len;
  charCountEl.parentElement.classList.toggle('warn', len > 450);
});
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
btnSend.addEventListener('click', sendMessage);
btnClear.addEventListener('click', clearSession);

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn =>
  btn.addEventListener('click', () => switchTab(btn.dataset.tab))
);

// YouTube
btnYtAnalyze.addEventListener('click', analyzeYoutube);
ytUrlInput.addEventListener('keydown', e => { if (e.key === 'Enter') analyzeYoutube(); });
btnExportCsv.addEventListener('click', exportCSV);
btnExportPdf.addEventListener('click', exportPDF);

// ═══════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════

(async function init() {
  buildDonutChart();
  buildBarChart();
  await checkHealth();
  setInterval(checkHealth, 10000);
})();
