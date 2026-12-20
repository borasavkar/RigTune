'use strict';
// Kütüphanedeki hangi oyunların şu an açık olduğunu bulur (yalnızca Windows; macOS ve Linux'ta null döner).
// Süreç listesi tasklist ile alınır (yalnızca ad ve PID). Adı bir oyunun klasöründeki exe dosyalarından biriyle (probe.exes)
// eşleşen yeni süreçlerin tam yolu bir kez sorulur ve oyunun klasörüyle karşılaştırılır; böylece başka bir programın aynı
// adlı exe'si (ör. launcher.exe) oyunla karıştırılmaz. Yol okunamazsa (korumalı süreç) ad yalnızca tek bir oyuna aitse kabul edilir.
const { execFile } = require('child_process');
const path = require('path');
const { pkgOf } = require('./detect/amd-settings');

const run = (file, args, timeout = 8000) => new Promise((res) => {
  execFile(file, args, { windowsHide: true, timeout, maxBuffer: 8 << 20 }, (err, out) => res(err ? null : String(out)));
});

// tasklist /fo csv /nh: "ad.exe","PID","Oturum","Oturum#","Bellek"
function parseTasklist(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^"([^"]+)","(\d+)"/.exec(line);
    if (m) out.push({ name: m[1].toLowerCase(), pid: +m[2] });
  }
  return out;
}

async function listProcs() {
  const out = await run('tasklist.exe', ['/fo', 'csv', '/nh']);
  return out == null ? null : parseTasklist(out);
}

async function procPaths(pids) {
  if (!pids.length) return {};
  const cmd = `Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | ForEach-Object { "$($_.Id)|$($_.Path)" }`;
  const out = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', cmd]);
  const res = {};
  for (const line of String(out || '').split(/\r?\n/)) {
    const m = /^(\d+)\|(.*)$/.exec(line.trim());
    if (m) res[+m[1]] = m[2] || null;
  }
  return res;
}

const norm = p => path.normalize(p).toLowerCase().replace(/[\\/]+$/, '') + path.sep;

// Çalışan exe'nin yolu hangi oyuna ait: oyunun klasörü ya da (Xbox / Microsoft Store) paket adı. Xbox oyunu XboxGames\…\Content
// altında kuruludur ama WindowsApps\<paket>_<sürüm>_… yolundan çalışır (20 Aralık 2026: BG3 açıkken algılanmıyordu).
function gameOfPath(full, games) {
  const f = norm(full);
  const hit = games.filter(g => g.installDir && f.startsWith(norm(g.installDir))).sort((a, b) => b.installDir.length - a.installDir.length)[0];
  if (hit) return hit.id;
  const k = pkgOf(full);
  const x = k && games.find(g => g.pkg && String(g.pkg).toLowerCase() === k.name);
  return x ? x.id : null;
}

// Adrenalin uygulaması (RadeonSoftware.exe) açık mı; son süreç listesinden. FPS'i o ölçer. null: henüz bilinmiyor.
let adrenalin = null;
const adrenalinOn = () => adrenalin;

// pidCache: PID → oyun kimliği ya da null (oyuna ait değil); çağrılar arasında saklanır, ölen süreçler silinir.
async function runningGames(games, probes, pidCache) {
  if (process.platform !== 'win32') return null;
  const byName = new Map();
  for (const g of games) {
    const p = probes[g.id];
    if (!g.installDir || !p || !p.exes) continue;
    for (const e of p.exes) {
      const n = path.basename(e).toLowerCase();
      if (!byName.has(n)) byName.set(n, new Set());
      byName.get(n).add(g.id);
    }
  }
  const procs = await listProcs();
  if (!procs) return null;
  adrenalin = procs.some(p => p.name === 'radeonsoftware.exe');
  const alive = new Set(procs.map(p => p.pid));
  for (const pid of [...pidCache.keys()]) if (!alive.has(pid)) pidCache.delete(pid);
  const cand = procs.filter(p => byName.has(p.name));
  const fresh = cand.filter(p => !pidCache.has(p.pid));
  if (fresh.length) {
    const paths = await procPaths(fresh.map(p => p.pid));
    for (const p of fresh) {
      const full = paths[p.pid];
      let id = null;
      if (full) id = gameOfPath(full, games); else {
        const ids = byName.get(p.name);
        id = ids.size === 1 ? [...ids][0] : null;
      }
      pidCache.set(p.pid, id);
    }
  }
  const out = new Set();
  for (const p of cand) { const id = pidCache.get(p.pid); if (id) out.add(id); }
  return out;
}

// Süreç yaşıyor mu? Yeni süreç başlatmadan sorulur (sinyal 0); erişim reddedilirse (hile koruması) süreç vardır.
function isAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

module.exports = { adrenalinOn, gameOfPath, isAlive, runningGames, parseTasklist, listProcs };
