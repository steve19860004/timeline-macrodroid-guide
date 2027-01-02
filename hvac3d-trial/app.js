// 翻頁、控制列、目錄
const boot = () => {
  const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches, body = document.body, N = BOOK.length, TR = window.TRIAL;
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch { } }, read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const LOCK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const SVG = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">${d}</svg>`;
  // P：直的手機版面；D：有側邊目錄的電腦版面
  const P = matchMedia('(orientation:portrait) and (max-width:999px)'), D = matchMedia('(min-width:1180px) and (min-height:561px)');
  let st = null, cur = -1, aim = null, tLoad = 0, tScroll = 0, rpage = -1;
  try { st = makeStage($('stage'), $('cv'), $('labels')); $('msg').hidden = true; } catch (e) { $('msg').textContent = '這台裝置的瀏覽器開不了 3D 畫面，下面的說明還是可以看。換 Chrome 或 Safari 最新版再試一次。'; $('tools').hidden = true; console.error(e); }

  // 章節、目錄、卡片
  const first = CH.map((c, i) => BOOK.findIndex(b => b.ch === i)), size = CH.map((c, i) => BOOK.filter(b => b.ch === i).length);
  $('chips').innerHTML = CH.map((c, i) => `<button data-c="${i}">${c}</button>`).join('');
  $('items').innerHTML = CH.map((c, i) => `<h3>${c}</h3>` + BOOK.map((b, n) => b.ch === i ? `<a href="#${b.id}" data-n="${n}"><span>${n + 1}</span>${b.t}</a>` : '').join('')).join('');
  // 試用版：目錄照完整版排，沒開放的主題只列名稱
  if (TR) $('items').innerHTML = TR.toc.map(([c, l]) => `<h3>${c}</h3>` + l.map(([id, t]) => { const n = BOOK.findIndex(b => b.id === id); return n < 0 ? `<button class="lk" data-lock="${id}"><span>${LOCK}</span>${t}<i>完整版</i></button>` : `<a href="#${id}" data-n="${n}"><span>${n + 1}</span>${t}</a>`; }).join('')).join('') + `<h3>完整版</h3><a href="#full" data-n="${N - 1}"><span>＋</span>完整版有什麼</a>`;
  const table = t => `<table><thead><tr>${t[0].map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  // 會碰到電容的主題，最上面先提醒
  const DZ = BOOK.some(b => b.id === 'discharge') ? ['inverter', 'motor', 'start', 'exam3', 'openin', 'openpx', 'openfj', 'openout'] : [];
  const deck = $('deck'), qn = id => QS.filter(q => q.pg === id).length;
  deck.innerHTML = BOOK.map((b, n) => `<article class="card"><div class="paper"><button class="gp" aria-label="展開或收合說明" tabindex="-1"></button><div class="hd"><h2>${b.t}</h2><button class="rd" data-read aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg><span>朗讀</span></button></div><p class="no"><span>${CH[b.ch]}${TR ? '' : ` ${n - first[b.ch] + 1} / ${size[b.ch]}`}</span>${TAG[b.id] ? `<span>丙級：${TAG[b.id].map(i => ITEM[i]).join('、')}</span>` : ''}</p><div class="cs"></div>${DZ.includes(b.id) ? '<a class="dz" href="#discharge">電容斷電後還有電，先放電再碰<span>怎麼放</span></a>' : ''}<p class="lead">${b.k}</p>${b.steps || b.drill ? `<div class="lesbtn">${b.steps ? `<button data-les="tour" data-n0="${n}"><b>一步一步看</b><span>${b.steps.length} 步</span></button>` : ''}${b.drill ? `<button data-les="drill" data-n0="${n}"><b>換你判斷</b><span>${b.drill.n} 題情境</span></button>` : ''}</div>` : ''}${b.f ? `<div class="figs">${b.f.map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>` : ''}<ul>${b.p.map(x => `<li>${x}</li>`).join('')}</ul>${b.tb ? table(b.tb) : ''}${b.n ? `<div class="warn"><b>現場提醒</b>${b.n}</div>` : ''}${b.x || ''}${qn(b.id) ? `<button class="more" data-quiz="${b.id}"><span>練這一頁的題目</span><span>${qn(b.id) > 20 ? '20 題，每次不同' : qn(b.id) + ' 題'}</span></button>` : ''}</div></article>`).join('');
  const cards = [...deck.children], left = n => cards[n].offsetLeft - cards[0].offsetLeft;

  const bx = BOOK.map((b, n) => { const d = document.createElement('div'); d.className = 'cx'; if (b.ctl) cards[n].querySelector('.cs').append(d); return d; });
  // 目前這頁的控制列該放哪裡
  const place = () => { if (cur < 0) return; const out = $('ctls').firstElementChild, n = bx.indexOf(out), up = !P.matches || body.classList.contains('full'); if (out && (!up || n !== cur)) cards[n].querySelector('.cs').append(out); if (up && BOOK[cur].ctl && n !== cur) $('ctls').append(bx[cur]); };
  const drawCtl = b => {
    const box = bx[BOOK.indexOf(b)]; box.textContent = '';
    const live = [], sync = () => { const v = st ? st.v : {}; live.forEach(([k, d]) => { if (k.show) d.hidden = !k.show(v); if (k.alt) { const o = k.alt(v) || k.opt; d.querySelectorAll('.seg button').forEach((q, i) => { q.textContent = o[i]; }); } }); };
    (b.ctl || []).forEach(k => {
      const d = document.createElement('div'); d.className = 'ctl' + (!k.opt || k.opt.length < 3 ? ' in' : '');
      if (k.opt) {
        d.innerHTML = `<b>${k.name}</b><div class="seg" role="group" aria-label="${k.name}">${k.opt.map((o, i) => `<button data-i="${i}" aria-pressed="${i === k.v}">${o}</button>`).join('')}</div>`;
        d.addEventListener('click', e => { const q = e.target.closest('button'); if (!q || !st) return; st.v[k.id] = +q.dataset.i; d.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === q)); sync(); });
      } else {
        const id = 'r-' + k.id; d.innerHTML = `<label for="${id}"><b>${k.name}</b></label><input type="range" id="${id}" min="${k.min}" max="${k.max}" step="${k.step}" value="${k.v}"><output for="${id}">${k.fmt(k.v)}</output>`;
        const q = d.querySelector('input'), fill = () => q.style.setProperty('--p', (q.value - k.min) / (k.max - k.min) * 100 + '%'); fill();
        q.addEventListener('input', () => { if (st) st.v[k.id] = +q.value; d.querySelector('output').textContent = k.fmt(+q.value); fill(); });
      }
      box.append(d); live.push([k, d]);
    });
    live.forEach(([k, d]) => { if (k.show) d.hidden = !k.show(Object.fromEntries(b.ctl.map(q => [q.id, q.v]))); });
  };
  BOOK.forEach(drawCtl);

  // 3D 要避開的上下空間：手機往上滑說明時，3D 跟著縮到露出來的那一條
  const room = () => { const c = cards[cur], a = c.firstElementChild; return Math.max(0, a.offsetTop - c.offsetTop); };
  const pad = () => {
    if (!st || cur < 0) return; const key = BOOK[cur].key; st.air = P.matches ? 1.03 : 1.1;
    if (body.classList.contains('les')) { st.pad = P.matches ? [key ? 28 : 6, 52] : [58, 14]; return; }
    if (!P.matches || body.classList.contains('full')) { const k = $('ctls'); st.pad = P.matches ? [64, 54] : [58, k.firstElementChild && !body.classList.contains('full') ? k.offsetHeight + 28 : 14]; body.classList.remove('up'); return; }
    const r = room(), v = Math.min(r, cards[cur].scrollTop); st.pad = [key ? 28 : 6, 20 + Math.max(46, v + 6)]; body.classList.toggle('up', v > r * .55);
  };
  // 換到第 n 頁：文字馬上換，3D 稍等一下再載，連按才不會卡
  const show = n => {
    if (n === cur) return; const start = cur < 0; cur = n; const b = BOOK[n];
    cards.forEach((c, i) => { c.inert = i !== n; }); document.title = b.t + '｜冷凍空調 3D 圖解'; $('cap').textContent = b.t;
    $('no').textContent = `${n + 1} / ${N}`; $('prev').disabled = $('pb').disabled = !n; $('next').disabled = $('nb').disabled = n === N - 1;
    document.querySelectorAll('#items a').forEach(a => +a.dataset.n === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    [...$('chips').children].forEach((c, i) => { if (i === b.ch) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    if (D.matches) inView(); $('nx').textContent = n < N - 1 ? BOOK[n + 1].t : '';
    clearTimeout(tLoad); $('stage').classList.add('swap');
    tLoad = setTimeout(() => { $('key').hidden = !b.key; drawCtl(b); place(); if (st) { pad(); st.load(b); } $('stage').classList.remove('swap'); }, start ? 0 : 130);
    if (rpage >= 0 && rpage !== n) readPage(n);
    save('hvac3d-page', b.id); try { if (location.hash !== '#' + b.id) location.replace('#' + b.id); } catch { }
  };
  const go = (n, jump) => {
    les.end(); if (n < 0 || n >= N || n === cur) return; const far = jump || Math.abs(n - cur) > 1 || still; aim = n; cards[n].scrollTop = 0;
    deck.scrollTo({ left: left(n), behavior: far ? 'instant' : 'smooth' }); show(n);
  };
  // 手指滑完停在哪張卡，就是哪一頁；停歪了會自己對正
  let down = false, tries = 0, sx = 0, sy = 0, sn = 0;
  const wait = ms => { clearTimeout(tScroll); tScroll = setTimeout(settle, ms); };
  const settle = () => {
    if (down) return; const a = aim ?? clamp(Math.round(deck.scrollLeft / left(1)), 0, N - 1), off = Math.abs(deck.scrollLeft - left(a)); aim = null;
    if (off > 2) { aim = a; deck.scrollTo({ left: left(a), behavior: still || tries++ > 1 ? 'instant' : 'smooth' }); wait(400); } else tries = 0;
    if (a !== cur) { cards[a].scrollTop = 0; show(a); }
  };
  deck.addEventListener('scroll', () => wait(90), { passive: true });
  deck.addEventListener('scroll', e => { if (cards[cur] === e.target) pad(); }, { passive: true, capture: true });
  let skip = false;
  deck.addEventListener('touchstart', e => { skip = !!e.target.closest('input'); if (skip) return; down = true; aim = null; sx = e.touches[0].clientX; sy = e.touches[0].clientY; sn = cur; }, { passive: true });
  // 輕輕撥一下也算翻頁，不用滑過半張
  deck.addEventListener('touchend', e => { if (skip) return; down = false; const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy, n = sn + (dx < 0 ? 1 : -1); if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5 && n >= 0 && n < N) { aim = n; if (n !== cur) { cards[n].scrollTop = 0; show(n); } requestAnimationFrame(() => deck.scrollTo({ left: left(n), behavior: still ? 'instant' : 'smooth' })); } wait(500); }, { passive: true });
  deck.addEventListener('touchcancel', () => { down = false; wait(200); }, { passive: true });
  const fit = new ResizeObserver(() => { if (cur >= 0) { aim = cur; deck.scrollTo({ left: left(cur), behavior: 'instant' }); pad(); } }); fit.observe(deck); new ResizeObserver(pad).observe($('ctls'));
  P.addEventListener('change', () => { place(); pad(); });

  // 目錄
  const chap = i => { const a = [...$('items').querySelectorAll('h3')].find(x => x.textContent === CH[i]); if (a) $('list').scrollTo({ top: a.offsetTop - $('list').offsetTop, behavior: still ? 'auto' : 'smooth' }); };
  const inView = () => { const k = $('chips').children[BOOK[cur].ch]; $('chips').scrollLeft = k.offsetLeft - $('chips').offsetLeft - ($('chips').clientWidth - k.offsetWidth) / 2; const a = $('items').querySelector('[aria-current]'); if (a) $('list').scrollTop = Math.max(0, a.offsetTop - $('list').offsetTop - $('list').clientHeight / 2); };
  const toc = on => { $('toc').classList.toggle('on', on); $('shade').hidden = !on; $('open').setAttribute('aria-expanded', on); if (on) { inView(); $('shut').focus({ preventScroll: true }); } else $('open').focus({ preventScroll: true }); };
  $('open').onclick = () => toc(true); $('shut').onclick = $('shade').onclick = () => toc(false);
  body.addEventListener('click', e => { const ch = e.target.closest('[data-c]'); if (ch && ch.parentNode === $('chips')) { chap(+ch.dataset.c); return; } if (e.target.closest('.gp')) { sheet(cards[cur].scrollTop < room() / 2); return; } if (e.target.closest('[data-exam]')) { if ($('toc').classList.contains('on')) toc(false); $('quiz').click(); return; } const rb = e.target.closest('[data-read]'); if (rb) { rpage === cur ? Voice.stop() : readPage(cur); return; } const lb = e.target.closest('[data-les]'); if (lb) { hushPage(); full(false); sheet(false); les.open(BOOK[+lb.dataset.n0], lb.dataset.les, lb); pad(); return; } const kb = e.target.closest('[data-kit]'); if (kb) { if ($('toc').classList.contains('on')) toc(false); les.end(); hushPage(); full(false); kit.open(kb); return; } const qz = e.target.closest('[data-quiz]'); if (qz) { exam.page(qz.dataset.quiz); return; } if (e.target.closest('[data-lock]')) { toc(false); go(N - 1, true); return; } const a = e.target.closest('[data-n]'); if (!a) return; e.preventDefault(); if ($('toc').classList.contains('on')) toc(false); go(+a.dataset.n); });
  $('prev').onclick = $('pb').onclick = () => go(cur - 1); $('next').onclick = $('nb').onclick = () => go(cur + 1);

  // 說明往上滑開、放回原位
  const sheet = on => { if (P.matches) cards[cur].scrollTo({ top: on ? room() : 0, behavior: still ? 'auto' : 'smooth' }); };

  // 畫面工具
  const SP = [1, 2, .5]; let sp = 0;
  const pl = () => { const p = st && st.play; $('play').innerHTML = SVG(p ? '<rect x="6" y="5" width="4.4" height="14" rx="1"/><rect x="13.6" y="5" width="4.4" height="14" rx="1"/>' : '<path d="M8 5v14l11-7z"/>'); $('play').setAttribute('aria-label', p ? '暫停' : '播放'); };
  const full = on => { body.classList.toggle('full', on); place(); pad(); $('full').setAttribute('aria-label', on ? '縮回' : '放大畫面'); };
  if (st) {
    if (still) st.play = false; pl();
    $('play').onclick = () => { st.play = !st.play; pl(); };
    $('speed').onclick = () => { sp = (sp + 1) % 3; st.speed = SP[sp]; $('speed').textContent = (SP[sp] === .5 ? '½' : SP[sp]) + '×'; $('speed').setAttribute('aria-label', `速度 ${SP[sp]} 倍`); };
    $('names').onclick = () => { st.names = !st.names; $('names').setAttribute('aria-pressed', st.names); };
    $('reset').onclick = () => st.reset(); $('full').onclick = () => full(!body.classList.contains('full'));
    if (!read('hvac3d-hint')) { $('hint').hidden = false; const off = () => { $('hint').hidden = true; save('hvac3d-hint', '1'); }; $('stage').addEventListener('pointerdown', e => { if (!e.target.closest('button')) off(); }); setTimeout(off, 9000); }
  }
  addEventListener('keydown', e => { if (!$('exam').hidden || kit.on) return; if (les.on) { les.key(e.key); return; } if (e.key === 'Escape') { if ($('toc').classList.contains('on')) toc(false); else full(false); } if (e.target.closest('input')) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  const exam = initExam({ open: id => { const n = BOOK.findIndex(b => b.id === id); cards[n].scrollTop = 0; go(n, true); }, hold: h => { if (h) hushPage(); if (st) st.hold = h; } });
  const kit = initSheets({ hold: h => { if (st) st.hold = h; } });
  const les = initLesson({ stage: st, done: b => { drawCtl(b); place(); pad(); } });

  // 朗讀這一頁：念到哪一段就標哪一段，可以念完自動翻頁
  const vp = $('vp'); let els = [], auto = read('hvac3d-auto') === '1';
  const ICON = { play: '<path d="M8 5v14l11-7z"/>', pause: '<rect x="6" y="5" width="4.4" height="14" rx="1"/><rect x="13.6" y="5" width="4.4" height="14" rx="1"/>' };
  const mark = i => { els.forEach((e, k) => e.classList.toggle('on', k === i)); const e = els[i], c = cards[rpage]; if (!e || !c) return; const a = e.getBoundingClientRect(), r = c.getBoundingClientRect(); if (i && (a.top < r.top + 62 || a.bottom > r.bottom - 74)) c.scrollTo({ top: c.scrollTop + a.top - r.top - 74, behavior: still ? 'instant' : 'smooth' }); };
  const paintV = s => {
    vp.hidden = !s; body.classList.toggle('say', !!s); cards.forEach((c, n) => { const b = c.querySelector('.rd'), on = !!s && n === rpage; b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? '停止' : '朗讀'; });
    if (!s) { els.forEach(e => e.classList.remove('on')); els = []; rpage = -1; return; }
    mark(s.i); vp.querySelector('[data-v=play]').innerHTML = SVG(s.paused ? ICON.play : ICON.pause); vp.querySelector('[data-v=play]').setAttribute('aria-label', s.paused ? '繼續' : '暫停'); vp.querySelector('[data-v=auto]').setAttribute('aria-pressed', auto);
    const t = s.src === 'none' ? '這個瀏覽器沒有語音，改用 Chrome 開這個網址就能聽' : s.src === 'device' ? '這台裝置沒有台灣男聲，先用內建的語音' : ''; $('vpS').textContent = { tape: { clone: 'AI 師傅聲', own: '師傅錄音' }[s.v] || '男聲錄音', male: '內建男聲', device: '內建語音', none: '' }[s.src] || ''; $('vpT').textContent = t; $('vpT').hidden = !t;
  };
  const readPage = n => { const b = BOOK[n]; els.forEach(e => e.classList.remove('on')); rpage = n; els = pageEls(cards[n]); Voice.play(pageSegs(b), { key: b.id, on: paintV, end: () => { if (auto && n < N - 2 && cur === n) { go(n + 1); readPage(n + 1); } } }); };
  const hushPage = () => { if (rpage >= 0) Voice.stop(); };
  vp.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const k = b.dataset.v; if (k === 'stop') Voice.stop(); if (k === 'play') Voice.toggle(); if (k === 'prev') Voice.step(-1); if (k === 'next') Voice.step(1); if (k === 'auto') { auto = !auto; save('hvac3d-auto', auto ? '1' : '0'); b.setAttribute('aria-pressed', auto); } });
  const fromHash = () => BOOK.findIndex(b => '#' + b.id === location.hash);
  addEventListener('hashchange', () => { const n = fromHash(); if (n >= 0 && n !== cur) go(n, true); });
  let n0 = fromHash(); if (n0 < 0) n0 = BOOK.findIndex(b => b.id === read('hvac3d-page')); n0 = Math.max(0, n0);
  aim = n0; deck.scrollTo({ left: left(n0), behavior: 'instant' }); show(n0); if (st) st.run(); window.stage3d = st; window.lesson = les;
  const ld = $('load'); if (ld) { LD(100); requestAnimationFrame(() => requestAnimationFrame(() => { ld.classList.add('off'); setTimeout(() => ld.remove(), 300); })); }
};
// 等字型載好再開始，錶面和看板的字才會用對
Promise.race([Promise.all([400, 700, 900].map(w => document.fonts.load(w + ' 20px "Noto Sans TC"', '冷凍'))), new Promise(r => setTimeout(r, 1500))]).catch(() => { }).then(boot);
