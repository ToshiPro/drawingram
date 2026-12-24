// ================= SUITE (0.18): game selection, themes, shared parts of the newer games =================
// Runs inside the block of game3.tpl.html, so it shares S (save of the current profile), PR, $, esc, fmt, show, open, close...
// A game registers itself in GAMES: { key, name, logo(), art, bg, info(), home() , leave?, persist?, layout? }. 'draw' is the original app.
let GM = null; // game on screen: null = selection page
const GAMES = [];
const ICON = {
  gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9.89 4.39L10.24 1.75L13.76 1.75L14.11 4.39L15.89 5.13L18.00 3.51L20.49 6.00L18.87 8.11L19.61 9.89L22.25 10.24L22.25 13.76L19.61 14.11L18.87 15.89L20.49 18.00L18.00 20.49L15.89 18.87L14.11 19.61L13.76 22.25L10.24 22.25L9.89 19.61L8.11 18.87L6.00 20.49L3.51 18.00L5.13 15.89L4.39 14.11L1.75 13.76L1.75 10.24L4.39 9.89L5.13 8.11L3.51 6.00L6.00 3.51L8.11 5.13ZM12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z"/></svg>',
  theme: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 2-2 0-1.500-1-1.600-1-2.800 0-1 .8-1.700 2-1.700h2.500A3.500 3.500 0 0 0 21 11c0-4.600-4-8-9-8z"/><circle cx="7.500" cy="11.500" r=".6"/><circle cx="10.500" cy="7.500" r=".6"/><circle cx="15.500" cy="7.800" r=".6"/></svg>' };
// The four coloured dark themes have their own mut: the common grey had a contrast of 1.5 to 2.5 on their cards at the top of a page (now 2.7 to 3.7; the ink itself reaches 2.8 to 4.8 there)
// ---- themes, light to dark. ink = text, key = buttons, card = panels, ac = accent; board* = the sudoku sheet
const LT = { dark: 0, ink: '#23262E', mut: '#5B606C', hair: 'rgba(20,24,34,.13)', pop: '#FFFFFF', onac: '#FFFFFF', board: '#FFFFFF', line: '#2A2D36', thin: '#A4A8B2', dig: '#15171C', own: '#1746B0' };
const DK = { dark: 1, ink: '#DDD8CC', mut: '#A19D94', hair: 'rgba(255,255,255,.13)', pop: '#2A2A2C', onac: '#1A1917', board: '#1A1917', line: '#8C877C', thin: '#3F3D39', dig: '#DDD8CC', own: '#8DB6DE' }; // off-white and dim lines: plain white glared on dark sheets (owner, 0.21.3)
const THEMES = [
  ['Paper', LT, '#FDFBF5', '#EBE3D3', 'rgba(255,255,255,.80)', 'rgba(72,56,24,.10)', '#A85B12'], ['Sky', LT, '#F0F8FF', '#BCDCF8', 'rgba(255,255,255,.72)', 'rgba(20,70,130,.12)', '#1D5FC4'], ['Mint', LT, '#F0FCF5', '#B5E3CD', 'rgba(255,255,255,.72)', 'rgba(10,90,60,.13)', '#0F7350'], ['Blossom', LT, '#FFF5F7', '#F5C6D6', 'rgba(255,255,255,.72)', 'rgba(140,20,70,.11)', '#B3265F'],
  ['Lavender', LT, '#F7F3FF', '#CFC2F2', 'rgba(255,255,255,.70)', 'rgba(70,40,150,.12)', '#6238B8'], ['Sunrise', LT, '#FFF0CF', '#F9B79C', 'rgba(255,255,255,.66)', 'rgba(150,60,10,.13)', '#B0390F'],
  ['Lagoon', DK, '#2E7C8C', '#173A57', 'rgba(255,255,255,.11)', 'rgba(255,255,255,.15)', '#7BE0D2', { board: '#11303D', thin: '#28505F', line: '#7FA3AC', mut: '#C5D8DC' }], ['Dusk', DK, '#7A4A7C', '#2A2757', 'rgba(255,255,255,.11)', 'rgba(255,255,255,.15)', '#FFB48A', { board: '#2A2140', thin: '#493D66', line: '#9A8CB4', mut: '#D2C3D6' }], ['Forest', DK, '#2F5F48', '#10231D', 'rgba(255,255,255,.10)', 'rgba(255,255,255,.14)', '#BFE07A', { board: '#15291F', thin: '#2C4A3A', line: '#7F9E8C', mut: '#BDD0C2' }], ['Slate', DK, '#454B5A', '#22252E', 'rgba(255,255,255,.09)', 'rgba(255,255,255,.13)', '#8FC1FF', { board: '#2A2E37', thin: '#474D5A', line: '#8F96A4', mut: '#BBBFC9' }],
  ['Night', DK, '#23262F', '#0F1015', 'rgba(255,255,255,.08)', 'rgba(255,255,255,.12)', '#F2B33D', { board: '#1C1B22', thin: '#3D3B47', line: '#8A8695' }], ['Black', DK, '#000000', '#000000', 'rgba(255,255,255,.10)', 'rgba(255,255,255,.14)', '#CFC9BB']
].map(([name, base, a, b, card, key, ac, sheet]) => ({ ...base, ...sheet, name, a, b, card, key, ac, bg: `linear-gradient(168deg,${a},${b})` }));
const TH = () => THEMES[S.opts.theme] || THEMES[1];
function applyTheme() { const t = TH(), st = document.body.style, on = !!GM && GM !== 'draw'; // the names overlap those of the nonogram pages (--card, --mut), so they only exist while a themed game is open
  const V = { tbg: t.bg }; for (const k of ['ink', 'mut', 'hair', 'pop', 'onac', 'card', 'key', 'ac', 'dig']) V[k] = t[k]; for (const k in V) on ? st.setProperty('--' + k, V[k]) : st.removeProperty('--' + k); document.body.classList.toggle('th', on); document.body.classList.toggle('lightth', on && !t.dark); if (on) { setBar(t.a, t.b); document.documentElement.style.colorScheme = t.dark ? 'dark' : 'light'; } else document.documentElement.style.colorScheme = 'dark'; }
function openThemes() { const paint = () => { $('ths').innerHTML = THEMES.map((t, i) => `<button data-i="${i}" class="${t === TH() ? 'on' : ''}" style="background:${t.bg};color:${t.ink}">${tx(t.name, FRTH[i])}</button>`).join(''); $('ths').querySelectorAll('button').forEach(b => b.onclick = () => { S.opts.theme = +b.dataset.i; save(); applyTheme(); paint(); const g = game(); if (g && g.layout) g.layout(); if (!$('ghome').classList.contains('hide') || !$('glist').classList.contains('hide')) refresh(); }); }; paint(); open('themeOv'); }
$('themeOv').onclick = e => { if (e.target === $('themeOv')) close('themeOv'); };
const hereGames = () => GAMES.filter(g => !g.only || g.only()); // a game can be reserved to a profile (only)
const game = () => GAMES.find(g => g.key === GM);
// ---- French for Ludo: the static words of the shared dialogs, swapped when they open. tx(en, fr) does the same for text made in code
const deFr = n => (/^[aeiouyhàâéèêëîïôöûüœæ]/i.test(n) ? 'd\'' : 'de ') + n;
const tx = (en, fr) => GM === 'ludo' ? fr : en;
const FRW = { 'Settings': 'Réglages', 'Progress': 'Progression', 'Done': 'OK', 'Who\'s playing?': 'Qui joue\u00a0?', 'Add profile': 'Ajouter un profil' }, FRTH = ['Papier', 'Ciel', 'Menthe', 'Fleurs', 'Lavande', 'Aube', 'Lagune', 'Crépuscule', 'Forêt', 'Ardoise', 'Nuit', 'Noir'];
function trLudo(...ids) { for (const id of ids) { const w = document.createTreeWalker($(id), NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const t = (n.en ?? n.nodeValue).trim(); if (FRW[t]) { n.en = t; n.nodeValue = tx(t, FRW[t]); } } } }
const vis = id => !$(id).classList.contains('hide');
// ---- profile chip, same on every page
const chipHTML = () => { const p = curProf(); return `<span class="av" style="background:${p.c}">${esc(p.name[0] || '?').toUpperCase()}</span>${esc(p.name)}`; };
const heroHTML = logo => `<div class="hero"><div class="lg">${logo}</div><button class="gear" data-act="theme" aria-label="Theme">${ICON.theme.replace('<svg', '<svg fill="none" stroke="currentColor" stroke-width="2"')}</button><button class="chip" data-act="prof">${chipHTML()}</button><button class="gear" data-act="gear" aria-label="Settings">${ICON.gear}</button></div>`;
const placeBanner = (el, first) => { if ($('updBanner').parentNode !== el) first ? el.insertBefore($('updBanner'), first) : el.appendChild($('updBanner')); };
document.querySelectorAll('[data-act=theme]').forEach(b => { if (!b.innerHTML) b.innerHTML = ICON.theme; }); document.querySelectorAll('.gtop [data-act=gear]').forEach(b => { b.innerHTML = ICON.gear; });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'prof') { renderProfiles(); open('profOv'); } else if (a === 'gear') openSettings(); else if (a === 'theme') openThemes(); else if (a === 'hub') goHub(); else if (a === 'leave') leaveGame(); else if (a === 'pause') pauseGame(); });
// ---- selection page
function goHub() { GM = null; backStack = []; listView = null; show('hub'); applyTheme(); setBar('#17181D'); renderHub(); }
function renderHub() { placeBanner($('hubUpd')); $('hub').querySelector('[data-act=prof]').innerHTML = chipHTML(); $('hub').querySelector('[data-act=gear]').innerHTML = ICON.gear;
  $('gcards').style.setProperty('--n', hereGames().length); $('gcards').innerHTML = hereGames().map(g => `<button class="gcard" data-g="${g.key}" aria-label="${g.name}" style="background:${g.bg}">${g.art}<div class="gt">${g.logo()}<div class="gp">${g.info()}</div></div></button>`).join('');
  $('gcards').querySelectorAll('.gcard').forEach(b => b.onclick = () => openGame(b.dataset.g)); }
function openGame(k) { if (k === 'gold') { flush(); location.href = 'gold.html'; return; } if (!hereGames().some(g => g.key === k)) { goHub(); return; } GM = k; if (k === 'draw') { applyTheme(); goHome(); return; } applyTheme(); showGHome(); }
function showGHome() { GVIEW = null; show('ghome'); applyTheme(); $('ghome').scrollTop = 0; game().home($('ghomeB')); }
// level lists of the newer games: view = function that fills the page
let GVIEW = null;
function openGList(fn, focus) { GVIEW = fn; show('glist'); applyTheme(); $('glist').scrollTop = 0; fn($('glistB')); if (focus) { const el = $('glistB').querySelector(`[data-id="${CSS.escape(focus)}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' }); } }
$('glistBack').onclick = showGHome;
function suiteRefresh() { if (vis('hub')) renderHub(); else if (vis('ghome')) game().home($('ghomeB')); else if (vis('glist') && GVIEW) { const y = $('glist').scrollTop; GVIEW($('glistB')); $('glist').scrollTop = y; } }
const playing = () => { const g = game(); return !!(g && g.screen && vis(g.screen)); };
function suitePersist() { if (playing()) game().persist(); }
function leaveGame() { const g = game(); g.persist(); g.leave(); }
function pauseGame() { const g = game(); g.persist(); g.stop && g.stop(); $('pzCheck').classList.toggle('hide', !g.check); const r = $('gPause').querySelector('[data-pz=re]'); r.textContent = 'Restart'; r.dataset.arm = ''; r.classList.toggle('hide', !g.restart); open('gPause'); }
$('gPause').onclick = e => { const g = game(), b = e.target.closest('[data-pz]'), k = b ? b.dataset.pz : e.target === $('gPause') ? 'go' : ''; if (!k) return;
  if (k === 're' && !b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap again to restart'; return; } close('gPause'); if (k === 're') g.restart(); if (k === 'set') { openSettings(); return; } if (k === 'out') leaveGame(); if (k === 'check') g.check(); };
// started or solved level: same card as in Drawingram (continue / play again / erase)
let gcard = null;
function openGCard(c) { gcard = c; $('gcT').textContent = c.title; c.draw($('gcCv')); $('gcI').innerHTML = c.info; $('gcGo').textContent = c.cur ? 'Continue' : 'Play again'; const e = $('gcErase'); e.textContent = 'Erase progress'; e.dataset.arm = ''; open('gCard'); }
$('gcGo').onclick = () => { close('gCard'); gcard.go(); };
$('gcErase').onclick = () => { const e = $('gcErase'); if (!e.dataset.arm) { e.dataset.arm = 1; e.textContent = 'Tap again to erase'; return; } gcard.erase(); save(); close('gCard'); refresh(); };
$('gCard').onclick = e => { if (e.target === $('gCard')) close('gCard'); };
function winGame(t, note, stats, ok) { $('gwT').textContent = t; $('gwN').innerHTML = note; $('gwS').innerHTML = stats.map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join(''); $('gwOk').onclick = () => { close('gWin'); ok(); }; open('gWin'); }
// clock of a level: counts only while its page is visible and nothing covers it
let clockLast = 0; setInterval(() => { const g = game(), n = Date.now(), dt = Math.min(1500, n - clockLast); clockLast = n; if (!playing() || document.hidden || vis('gPause') || vis('gWin') || vis('setOv')) return; g.tick(dt / 1000); }, 500);
// ---- backup: every save of every profile as one text
const backupKeys = () => Object.keys(localStorage).filter(k => k.startsWith('drawingram.'));
$('bkCopy').onclick = async () => { suitePersist(); flush(); const o = {}; for (const k of backupKeys()) o[k] = localStorage.getItem(k); const t = JSON.stringify({ app: 'drawingram-backup', v: VER.v, at: Date.now(), d: o }), b = $('bkCopy'); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {} b.textContent = ok ? 'Backup copied. Paste it in a note' : 'Copy failed'; setTimeout(() => { b.textContent = 'Copy a backup of all saves'; }, 5000); };
$('bkPaste').onclick = () => { $('bkTxt').value = ''; $('bkMsg').textContent = ''; open('bkOv'); };
$('bkCancel').onclick = () => close('bkOv');
$('bkGo').onclick = () => { let j = null; try { j = JSON.parse($('bkTxt').value.trim()); } catch (e) {} const ks = j && j.app === 'drawingram-backup' && j.d ? Object.keys(j.d).filter(k => k.startsWith('drawingram.') && typeof j.d[k] === 'string') : []; let good = ks.includes(PKEY); try { ks.forEach(k => JSON.parse(j.d[k])); } catch (e) { good = false; }
  if (!good) { $('bkMsg').textContent = 'This is not a complete backup. Copy the whole text and paste it again.'; return; } const b = $('bkGo'); if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap again: replaces the saves on this device'; return; }
  clearTimeout(saveT); NOSAVE = true; const old = {}; for (const k of backupKeys()) old[k] = localStorage.getItem(k); try { for (const k in old) localStorage.removeItem(k); ks.forEach(k => localStorage.setItem(k, j.d[k])); location.reload(); } catch (e) { for (const k of backupKeys()) localStorage.removeItem(k); for (const k in old) localStorage.setItem(k, old[k]); NOSAVE = false; $('bkMsg').textContent = 'Not enough room to restore. Nothing was changed.'; } };
// ---- the same saves on every device (sync/sync.js)
SY.version = VER.v; SY.hooks.busy = k => k === null || k === skey() ? playing() || vis('play') : false;
SY.hooks.applied = (k, v) => { if (k === PKEY) { PR.list = v.list; if (!PR.list.some(x => x.id === PR.cur)) switchProfile(PR.list[0].id); } else if (k === skey()) { clearTimeout(saveT); if (playing() || vis('play')) NOSAVE = true; else { S = load(); normOpts(); } } }; // a level is open: the page is loaded again, nothing may be written before
SY.onchange = () => { if (NOSAVE) { location.reload(); return; } applyFont(); profChanged(); if (vis('syOv')) syPaint(); };
const synced = o => SY.sync(o).then(c => { if (c) SY.onchange(); });
let hidAt = 0; document.addEventListener('visibilitychange', () => { if (!SY.on || NOSAVE) return; if (document.hidden) { hidAt = Date.now(); suitePersist(); flush(); synced({ keepalive: 1 }); } else if (Date.now() - hidAt > 4000) synced({ force: 1 }); });
const syAgo = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }); };
function syPaint(m) { const on = SY.on; $('syMsg').textContent = m || (on ? (SY.st.err ? SY.st.err + '. ' : '') + (SY.st.at ? 'Last sync: ' + syAgo(SY.st.at) + '.' : 'Not synced yet.') + ' Enter this code on your other devices, once on each.' : 'Enter your code, once on each device. The saves of all games and profiles are then the same everywhere.'); const c = $('syCode'); c.readOnly = on; if (on) c.value = SY.show(); $('syOff').classList.toggle('hide', !on); $('syGo').textContent = on ? 'Sync now' : 'Connect'; $('syBtn').textContent = on ? 'Sync between devices: on' : 'Sync between devices'; }
$('syBtn').onclick = () => { $('syCode').value = ''; $('syOff').dataset.arm = ''; $('syOff').textContent = 'Turn off here'; syPaint(); open('syOv'); };
$('syClose').onclick = () => close('syOv'); $('syOv').onclick = e => { if (e.target === $('syOv')) close('syOv'); };
$('syOff').onclick = async () => { const b = $('syOff'); if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap again'; return; } await SY.unlink(); $('syCode').value = ''; syPaint('This device no longer syncs. Its saves stay on it.'); };
$('syGo').onclick = async () => { const b = $('syGo'); b.disabled = true; const c = $('syCode').value; try { suitePersist(); flush(); syPaint(SY.on ? 'Syncing' : 'Connecting'); if (SY.on) await synced({ force: 1 }); else { const ch = await SY.link(c); if (ch) SY.onchange(); } syPaint(); } catch (e) { syPaint(e.message + '. Check it and try again.'); $('syCode').value = c; } b.disabled = false; };
syPaint(); if (SY.on) setTimeout(() => synced({ first: 1 }), 300);
// ---- the original game as a card of the selection page
const cells = (rows, pal, s, x0, y0) => rows.map((r, y) => [...r].map((ch, x) => ch === '.' ? '' : `<rect x="${x0 + x * s}" y="${y0 + y * s}" width="${s - 1.5}" height="${s - 1.5}" rx="${s * .2}" fill="${pal[ch]}"/>`).join('')).join('');
GAMES.push({ key: 'draw', name: 'Drawingram', bg: 'linear-gradient(120deg,#2C2E37,#50485F)', logo: () => '<span class="glogo l-draw">' + [...'Drawingram'].map((ch, i) => `<span style="color:${['#FF6B66', '#F7C04F', '#62C97E', '#7FA2FF', '#F7BFCF'][i % 5]}">${ch}</span>`).join('') + '</span>',
  info: () => { const n = Object.keys(S.done).length; return 'Color nonograms<br>' + (n ? n + (n > 1 ? ' grids' : ' grid') + ' painted' : 'Paint by logic'); },
  art: `<svg class="art" viewBox="0 0 300 220" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><rect x="118" y="34" width="162" height="162" rx="8" fill="#F1ECE1"/>${cells(['..rr..rr..', '.rrrrrrrr.', 'rrwrrrrrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rrrrrr..', '...rrrr...', 'yy..rr..yy', 'yyyybbyyyy'], { r: '#E8433F', w: '#FFD9D6', y: '#F2B33D', b: '#3FA65A' }, 15.6, 121, 37)}<g font-family="Oswald,sans-serif" font-weight="600" font-size="13" text-anchor="middle">${['4', '8', '9', '9', '10', '8', '6', '4', '2', '2'].map((t, i) => `<circle cx="105" cy="${44.500 + i * 15.6}" r="7.500" fill="#E8433F"/><text x="105" y="${49 + i * 15.6}" fill="#fff" font-size="10.500">${t}</text>`).join('')}</g></svg>` });
