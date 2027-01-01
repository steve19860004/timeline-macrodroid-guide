// 一步一步看（導覽）、換你判斷（現場情境題）
// 主題加上 steps 就有導覽，加上 drill 就有情境題：
//   steps: [{ t: 標題, s: 說明, v: 場景參數, look: [x, y, z, 放大倍數], cam: [水平角, 仰角] }]
//   drill: { n: 每輪幾題, make: () => [{ q, opts, a: 正確的索引, why, v, look, cam, tool }] }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 選項第一個寫正確答案，出題時再打散
const ask = (q, opts, why, v, look, cam) => { const o = shuffle(opts); return { q, opts: o, a: o.indexOf(opts[0]), why, v, look, cam }; };

const initLesson = ({ stage: st, done }) => {
  const box = document.getElementById('les'), body = document.body, KEY = 'hvac3d-drill';
  const X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const SAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
  let best = {}; try { best = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { }
  let tp = null, mode = '', i = 0, set = [], hit = 0, from = null, talk = false;
  const base = () => Object.fromEntries((tp.ctl || []).map(k => [k.id, k.v]));
  const aim = s => { st.v = { ...base(), ...(s.v || {}) }; st.focus = s.look || null; st.goal = s.cam || tp.cam || null; st.sway = 1; st.z = 1; };

  // 朗讀：打開之後，導覽念完自動跳下一步；情境題先念題目，答完念原因
  const hush = () => Voice.stop();
  const say = (segs, o = {}) => { if (!talk) return; Voice.play(segs, { ...o, on: s => { const n = box.querySelector('.lv'); if (!n) return; const t = s && s.src === 'none' ? '這個瀏覽器沒有語音，改用 Chrome 開這個網址就能聽' : s && s.src === 'device' ? '這台裝置沒有台灣男聲，先用內建的語音' : ''; n.textContent = t; n.hidden = !t; } }); };
  const readTour = () => { const n = i, a = tourSegs(tp); if (!talk) return; say(a, { key: tp.id + '-tour', i: n, one: true, end: () => { if (!talk || mode !== 'tour' || i !== n) return; if (n < tp.steps.length - 1) step(n + 1); else { talk = false; paintSay(); } } }); };
  const readAsk = () => { const c = set[i]; say(c.ans == null ? [endp(spoken(c.q)), ...c.opts.map((o, k) => `${k + 1}，${endp(spoken(/^\d 是/.test(o) ? '第 ' + o[0] + ' 點' + o.slice(1) : o))}`)] : [c.ans === c.a ? '答對了。' : `答案是，${endp(spoken(c.opts[c.a]))}`, endp(spoken(c.why))]); };
  const readNow = () => { if (mode === 'tour') readTour(); else if (mode === 'drill' && set[i]) readAsk(); };
  const paintSay = () => { const b = box.querySelector('.ls'); if (b) { b.setAttribute('aria-pressed', talk); b.querySelector('span').textContent = talk ? '停止朗讀' : '朗讀'; } };

  const frame = (name, mid, foot) => { box.innerHTML = `<header><b>${name}</b><i id="lesN"></i><button class="ls" aria-pressed="false">${SAY}<span>朗讀</span></button><button class="lx" aria-label="結束，回到說明">${X}</button></header><p class="lv" role="status" hidden></p><div class="lm">${mid}</div><div class="lf">${foot}</div>`; };

  const step = n => {
    i = n; const S = tp.steps; aim(S[i]);
    box.querySelectorAll('.lt').forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-hidden', k !== i); });
    box.querySelector('#lesN').textContent = `${i + 1} / ${S.length}`; box.querySelector('.bar u').style.width = (i + 1) / S.length * 100 + '%';
    box.querySelector('[data-l=back]').disabled = !i; box.querySelector('[data-l=go]').textContent = i < S.length - 1 ? '下一步' : tp.drill ? '換你判斷' : '看完了'; readTour();
  };
  const tour = () => {
    mode = 'tour'; frame('一步一步看', `<div class="bar"><u></u></div><div class="stk">${tp.steps.map(s => `<div class="lt"><h3>${s.t}</h3><p>${s.s}</p></div>`).join('')}</div>`, '<button data-l="back">上一步</button><button data-l="go" class="nx">下一步</button>'); paintSay(); step(0);
  };

  const quiz = () => { mode = 'drill'; hush(); set = tp.drill.make(); i = 0; hit = 0; show(); };
  const show = () => {
    const c = set[i], w = Math.max(...c.opts.map(x => x.length)); aim(c); c.got = {};
    frame('換你判斷', `<p class="lq">${c.q}</p>${c.tool ? `<div class="seg lg" role="group" aria-label="${c.tool.name}">${c.tool.opt.map((o, k) => `<button data-t="${k}" aria-pressed="false">${o}<small>沒量</small></button>`).join('')}</div>` : ''}<div class="lo" style="--w:${c.opts.length === 2 ? 150 : w < 6 ? 68 : 225}px">${c.opts.map((o, k) => `<button data-o="${k}">${o}</button>`).join('')}</div>`, '');
    box.querySelector('#lesN').textContent = `${i + 1} / ${set.length}`; box.querySelector('.lm').scrollTop = 0; paintSay(); hush(); readAsk();
  };
  const answer = k => {
    const c = set[i]; if (c.ans != null) return; c.ans = k; const ok = k === c.a; if (ok) hit++; st.v = { ...st.v, ...(c.v || {}), m: st.v.m, open: 1 };
    box.querySelectorAll('[data-o]').forEach((b, n) => { b.disabled = true; b.className = n === c.a ? 'r' : n === k ? 'x' : 'z'; });
    const d = document.createElement('div'); d.className = 'lw'; d.setAttribute('role', 'status'); d.innerHTML = `<b>${ok ? '答對了' : '答案是：' + c.opts[c.a]}</b><p>${c.why}</p>`; box.querySelector('.lm').append(d);
    box.querySelector('.lf').innerHTML = `<button data-l="next" class="nx">${i < set.length - 1 ? '下一題' : '看結果'}</button>`; d.scrollIntoView({ block: 'nearest' }); hush(); readAsk();
  };
  const result = () => {
    hush(); talk = false;
    best[tp.id] = [hit, set.length]; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { }
    aim({}); frame('換你判斷', `<div class="lw r0"><b class="lb0">${set.length} 題對 ${hit} 題</b><p>${hit === set.length ? '全對。題目每次會換，可以再練一輪。' : '答錯的可以再看一次導覽，再回來練。'}</p></div>`, `${tp.steps ? '<button data-l="tour">再看導覽</button>' : ''}<button data-l="again" class="nx">再練一輪</button>`);
  };

  const end = () => { if (!mode) return; hush(); talk = false; mode = ''; box.hidden = true; box.textContent = ''; body.classList.remove('les'); st.focus = null; st.goal = null; st.v = base(); st.reset(); done(tp); if (from) { from.focus({ preventScroll: true }); from = null; } };
  const open = (topic, kind, el) => { if (!st) return; tp = topic; from = el || null; talk = false; body.classList.add('les'); box.hidden = false; kind === 'tour' ? tour() : quiz(); box.focus({ preventScroll: true }); };
  const key = k => { if (k === 'Escape') end(); else if (mode === 'tour') { const b = box.querySelector(k === 'ArrowRight' ? '[data-l=go]' : k === 'ArrowLeft' ? '[data-l=back]' : null); if (b && !b.disabled) b.click(); } };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('lx')) return end();
    if (b.classList.contains('ls')) { talk = !talk; paintSay(); talk ? readNow() : hush(); return; }
    if (b.dataset.t) { const c = set[i], k = +b.dataset.t; st.v.m = k; box.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); b.querySelector('small').textContent = c.tool.read[k]; c.got[k] = 1; return; }
    if (b.dataset.o) return answer(+b.dataset.o);
    const l = b.dataset.l; if (l === 'back') step(i - 1); if (l === 'go') i < tp.steps.length - 1 ? step(i + 1) : tp.drill ? quiz() : end();
    if (l === 'next') { i++; i < set.length ? show() : result(); } if (l === 'again') quiz(); if (l === 'tour') tour();
  });
  return { open, end, key, get on() { return !!mode; }, best: id => best[id] };
};
