import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ARTIFACTS_DIR = process.env.ARTIFACTS_DIR || 'artifacts';
const OUTPUT_DIR = process.env.OUTPUT_DIR || 'merged-reports';
const REPO = process.env.GITHUB_REPOSITORY || 'dpgpqa/maestro-mobile-qa-pipeline';
const BRANCH = process.env.GITHUB_REF_NAME || 'main';
const SHA = process.env.GITHUB_SHA || 'local00';
const SHORT_SHA = SHA.slice(0, 7);
const RUN_ID = process.env.GITHUB_RUN_ID || 'local';
const ACTOR = process.env.GITHUB_ACTOR || 'local';

function findFiles(dir, ext) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...findFiles(full, ext));
    else if (entry.name.endsWith(ext)) results.push(full);
  }
  return results;
}

function parseJunitDir(dirPath) {
  const summary = { total: 0, passed: 0, failed: 0, durationSec: 0, cases: [] };
  for (const filePath of findFiles(dirPath, '.xml').sort()) {
    const xml = fs.readFileSync(filePath, 'utf8');
    const tcRegex = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
    let match;
    while ((match = tcRegex.exec(xml)) !== null) {
      const attrs = match[1] || '';
      const body = match[2] || '';
      const nameMatch = attrs.match(/\bname="([^"]+)"/);
      const timeMatch = attrs.match(/\btime="([^"]+)"/);
      const statusMatch = attrs.match(/\bstatus="([^"]+)"/);
      const isFailed =
        /<failure\b|<error\b/.test(body) ||
        (statusMatch && statusMatch[1].toUpperCase() === 'ERROR');
      const sec = Number(timeMatch ? timeMatch[1] : 0) || 0;
      summary.total += 1;
      if (isFailed) summary.failed += 1;
      else summary.passed += 1;
      summary.durationSec += sec;
      summary.cases.push({
        name: nameMatch ? nameMatch[1] : 'Maestro Flow',
        state: isFailed ? 'failed' : 'passed',
        durationSec: sec,
      });
    }
  }
  return summary;
}

function collectVideos(sourceDir, platform) {
  const files = findFiles(sourceDir, '.mp4').sort();
  if (files.length === 0) return [];
  const destDir = path.join(OUTPUT_DIR, 'videos', platform);
  fs.mkdirSync(destDir, { recursive: true });
  return files.map((src) => {
    const name = path.basename(src);
    fs.copyFileSync(src, path.join(destDir, name));
    const label = name
      .replace(/\.mp4$/, '')
      .replace(/^\d+-/, '')
      .replace(/-/g, ' ')
      .replace(/^\w/, (c) => c.toUpperCase());
    return {
      platform: platform === 'ios' ? 'iOS' : 'Android',
      platformKey: platform,
      name,
      label,
      relPath: `./videos/${platform}/${name}`,
    };
  });
}

function fmtSec(sec) {
  if (!sec || sec <= 0) return '—';
  if (sec < 60) return `${sec.toFixed(1)}s`;
  return `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`;
}

const android = parseJunitDir(path.join(ARTIFACTS_DIR, 'android'));
const ios = parseJunitDir(path.join(ARTIFACTS_DIR, 'ios'));

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
const videos = [
  ...collectVideos(path.join(ARTIFACTS_DIR, 'android'), 'android'),
  ...collectVideos(path.join(ARTIFACTS_DIR, 'ios'), 'ios'),
];

const platforms = [
  {
    title: 'Android Maestro Flows',
    subtitle: 'Android Emulator · API 34 · com.wdiodemoapp',
    accent: '#10b981',
    data: android,
  },
  {
    title: 'iOS Maestro Flows',
    subtitle: 'iOS Simulator · Xcode 16 · org.wdiodemoapp',
    accent: '#38bdf8',
    data: ios,
  },
];

const totals = {
  total: android.total + ios.total,
  passed: android.passed + ios.passed,
  failed: android.failed + ios.failed,
  durationSec: android.durationSec + ios.durationSec,
};

const passRate = totals.total > 0 ? ((totals.passed / totals.total) * 100).toFixed(1) : '100.0';
const allGreen = totals.failed === 0;
const updatedUtc = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

const allCases = [
  ...android.cases.map((c) => ({ ...c, platform: 'Android' })),
  ...ios.cases.map((c) => ({ ...c, platform: 'iOS' })),
];

const cardsHtml = platforms
  .map(({ title, subtitle, accent, data }) => {
    const pct = data.total > 0 ? Math.round((data.passed / data.total) * 100) : 100;
    const isPass = data.failed === 0;
    const pillClass = isPass ? 'pill-pass' : 'pill-fail';
    const badge =
      data.total > 0 ? `${data.passed}/${data.total} ${isPass ? 'PASS' : 'FAIL'}` : 'PENDING';
    return `
      <div class="card suite-card">
        <div class="suite-top">
          <div>
            <h3 class="suite-name">${title}</h3>
            <p class="suite-sub">${subtitle}</p>
          </div>
          <span class="pill ${pillClass}">${badge}</span>
        </div>
        <div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${isPass ? accent : '#f43f5e'}"></div></div>
          <div class="suite-meta">
            <span class="mono">Duración: ${fmtSec(data.durationSec)}</span>
            <span class="mono">${pct}% pass</span>
          </div>
        </div>
      </div>`;
  })
  .join('\n');

const rowsHtml = allCases
  .map(
    (c) => `
      <tr>
        <td>${c.name}</td>
        <td><span class="tag">${c.platform}</span></td>
        <td><span class="pill ${c.state === 'passed' ? 'pill-pass' : 'pill-fail'}">${c.state}</span></td>
        <td class="mono right">${fmtSec(c.durationSec)}</td>
      </tr>`
  )
  .join('\n');

const videosHtml = videos
  .map(
    (v) => `
      <div class="card video-card" data-platform="${v.platformKey}">
        <video controls preload="metadata" playsinline>
          <source src="${v.relPath}#t=0.5" type="video/mp4" />
        </video>
        <div class="video-meta">
          <div class="video-head">
            <span class="video-title" title="${v.label}">${v.label}</span>
            <span class="tag">${v.platform}</span>
          </div>
          <p class="video-file mono" title="${v.name}">${v.name}</p>
        </div>
      </div>`
  )
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Maestro Mobile QA Hub — Android &amp; iOS</title>
  <style>
    :root {
      --bg: #0b1120; --surface: #111827; --surface-2: #1e293b;
      --border: rgba(148,163,184,0.16); --text: #f1f5f9; --muted: #94a3b8;
      --success: #10b981; --error: #f43f5e; --link: #60a5fa;
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif; background: radial-gradient(circle at top left, rgba(16,185,129,0.12), transparent 36%), var(--bg); color: var(--text); }
    .container { max-width: 1140px; margin: 0 auto; padding: 28px 20px 48px; display: flex; flex-direction: column; gap: 24px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 20px; }
    .header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; padding: 24px; }
    .badges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
    .pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
    .pill-pass { background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); }
    .pill-fail { background: rgba(244,63,94,0.15); color: #fb7185; border: 1px solid rgba(244,63,94,0.3); }
    .pill-neutral { background: var(--surface-2); color: var(--muted); border: 1px solid var(--border); }
    h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
    .subtitle { margin: 6px 0 0; font-size: 13px; color: var(--muted); }
    .subtitle a { color: var(--link); text-decoration: none; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 14px; }
    .kpi-card { position: relative; overflow: hidden; }
    .kpi-label { margin: 0; font-size: 12px; color: var(--muted); }
    .kpi-val { margin: 6px 0 4px; font-size: 28px; font-weight: 700; }
    .kpi-sub { margin: 0; font-size: 12px; color: var(--muted); }
    .kpi-bar { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; }
    .suite-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
    .suite-card { display: flex; flex-direction: column; justify-content: space-between; gap: 18px; }
    .suite-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .suite-name { margin: 0; font-size: 15px; font-weight: 600; }
    .suite-sub { margin: 2px 0 0; font-size: 12px; color: var(--muted); }
    .progress-track { width: 100%; height: 6px; border-radius: 9999px; background: var(--surface-2); overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 9999px; }
    .suite-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); margin-top: 8px; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 520px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 600; font-size: 12px; }
    .right { text-align: right; }
    .tag { padding: 2px 8px; border-radius: 6px; background: var(--surface-2); font-size: 12px; color: var(--muted); white-space: nowrap; }
    .video-head-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .filter-group { display: flex; gap: 8px; flex-wrap: wrap; }
    .filter-btn { background: var(--surface-2); color: var(--muted); border: 1px solid var(--border); border-radius: 8px; padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .filter-btn.active { background: #10b981; color: #052e16; border-color: #10b981; }
    .video-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
    .video-card { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
    .video-card video { width: 100%; max-height: 360px; background: #020617; border-bottom: 1px solid var(--border); object-fit: contain; }
    .video-meta { padding: 14px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .video-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .video-title { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .video-file { margin: 0; font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  </style>
</head>
<body>
  <main class="container">
    <header class="card header">
      <div>
        <div class="badges">
          <span class="pill ${allGreen ? 'pill-pass' : 'pill-fail'}">${allGreen ? 'Pipeline Passing' : 'Failures Detected'}</span>
          <span class="pill pill-neutral">Maestro YAML</span>
          <span class="pill pill-neutral">Android &amp; iOS</span>
          <span class="pill pill-neutral">AI-Assisted QA</span>
        </div>
        <h1>Maestro Mobile QA Hub — Android &amp; iOS</h1>
        <p class="subtitle">
          Run <a class="mono" href="https://github.com/${REPO}/actions/runs/${RUN_ID}">#${RUN_ID}</a> &bull;
          Commit <a class="mono" href="https://github.com/${REPO}/commit/${SHA}">${SHORT_SHA}</a> &bull;
          Branch <span class="mono">${BRANCH}</span> &bull;
          ${updatedUtc}
        </p>
      </div>
    </header>

    <section class="kpi-grid">
      <div class="card kpi-card">
        <p class="kpi-label">Total Flows</p>
        <p class="kpi-val mono">${totals.total}</p>
        <p class="kpi-sub">Android + iOS ejecutados</p>
        <div class="kpi-bar" style="background:#38bdf8"></div>
      </div>
      <div class="card kpi-card">
        <p class="kpi-label">Pass Rate</p>
        <p class="kpi-val mono" style="color:${allGreen ? '#34d399' : '#fb7185'}">${passRate}%</p>
        <p class="kpi-sub">${totals.passed} passed</p>
        <div class="kpi-bar" style="background:${allGreen ? '#10b981' : '#f43f5e'}"></div>
      </div>
      <div class="card kpi-card">
        <p class="kpi-label">Fallidos</p>
        <p class="kpi-val mono">${totals.failed}</p>
        <p class="kpi-sub">Cross-platform parity</p>
        <div class="kpi-bar" style="background:#64748b"></div>
      </div>
      <div class="card kpi-card">
        <p class="kpi-label">Duración Total</p>
        <p class="kpi-val mono">${fmtSec(totals.durationSec)}</p>
        <p class="kpi-sub">Autor: ${ACTOR}</p>
        <div class="kpi-bar" style="background:#a78bfa"></div>
      </div>
    </section>

    <section class="suite-grid">
      ${cardsHtml}
    </section>

    <section class="card">
      <h2 style="margin:0 0 12px;font-size:15px;">Detalle de Flows Ejecutados</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Flow</th><th>Plataforma</th><th>Estado</th><th class="right">Duración</th></tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="4" style="color:var(--muted)">Sin resultados aún — ejecuta el pipeline CI.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>
    <section class="card">
      <div class="video-head-bar">
        <div>
          <h2 style="margin:0;font-size:15px;">Evidencia en Video (Android &amp; iOS)</h2>
          <p style="margin:2px 0 0;font-size:12px;color:var(--muted);">${videos.length} grabaciones capturadas automáticamente en CI</p>
        </div>
        <div class="filter-group">
          <button class="filter-btn active" onclick="filterVideos('all', this)">Todos (${videos.length})</button>
          <button class="filter-btn" onclick="filterVideos('android', this)">Android (${videos.filter((v) => v.platformKey === 'android').length})</button>
          <button class="filter-btn" onclick="filterVideos('ios', this)">iOS (${videos.filter((v) => v.platformKey === 'ios').length})</button>
        </div>
      </div>
      <div class="video-grid">
        ${videosHtml || '<p style="color:var(--muted);font-size:13px;margin:0;">Sin videos en esta corrida.</p>'}
      </div>
    </section>
  </main>
  <script>
    function filterVideos(platform, btn) {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.video-card').forEach((card) => {
        card.style.display = platform === 'all' || card.dataset.platform === platform ? 'flex' : 'none';
      });
    }
  </script>
</body>
</html>`;

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUTPUT_DIR, 'index.html'), html, 'utf8');
console.log(
  `Generated ${path.join(OUTPUT_DIR, 'index.html')} (${totals.total} flows, ${passRate}% pass rate)`
);
