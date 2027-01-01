// 朗讀：有錄音檔就放錄音檔，沒有就用裝置內建語音，優先選台灣男聲
// 單位和符號改成念得出來的字
const spoken = s => {
  const D = '零一二三四五六七八九', dg = x => [...x].map(c => D[c] ?? c).join('');
  return String(s).replace(/<[^>]+>/g, '').replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/\b(20\d\d)\s*年/g, (_, y) => dg(y) + '年').replace(/打 119/g, '打一一九')
    .replace(/R–S = C–R \+ C–S/g, 'R 到 S，等於 C 到 R，加上 C 到 S').replace(/\b([CRSUVWM])[–-]([CRSUVWM])\b/g, '$1 到 $2').replace(/(\d)–(\d)/g, '$1 到 $2')
    .replace(/\bR(\d{3,4})(yf|[A-Za-z])?/g, (_, n, x) => `R ${dg(n)}${x ? ' ' + x.toUpperCase().split('').join(' ') : ''} `).replace(/\bR(\d{2})\b/g, 'R $1 ')
    .replace(/kgf\/cm²/g, '公斤每平方公分').replace(/kgf·cm/g, '公斤公分').replace(/N·m/g, '牛頓米').replace(/kcal\/h/g, '千卡每小時')
    .replace(/mmHg/g, '毫米汞柱').replace(/cmHg/g, '公分汞柱').replace(/MPa/g, '百萬帕').replace(/kPa/g, '千帕').replace(/\bPa\b/g, '帕').replace(/(\d)\s*kJ/g, '$1 千焦')
    .replace(/±\s*(\d+(?:\.\d+)?)\s*%/g, '正負百分之 $1').replace(/(\d+(?:\.\d+)?)\s*%/g, '百分之 $1').replace(/±/g, '正負')
    .replace(/ − /g, '，減，').replace(/[−-](?=\d)/g, '負 ').replace(/°C|℃/g, '度').replace(/kΩ/g, '千歐姆').replace(/MΩ/g, '百萬歐姆').replace(/[ΩΩ]/g, '歐姆').replace(/[μµ]F/g, '微法拉')
    .replace(/\bDC\s?(?=\d)/g, '直流 ').replace(/\bAC\s?(?=\d)/g, '交流 ').replace(/(\d+)\s*VAC\b/g, '交流 $1 伏特').replace(/(\d)\s*kW\b/g, '$1 千瓦').replace(/(\d)\s*W\b/g, '$1 瓦').replace(/(\d)\s*V\b/g, '$1 伏特').replace(/(\d)\s*A\b/g, '$1 安培').replace(/(\d)\s*K\b/g, '$1 度').replace(/(\d)\s*Hz\b/g, '$1 赫茲').replace(/(\d+)\s*rpm\b/g, '每分鐘 $1 轉')
    .replace(/(\d)\s*mm\b/g, '$1 公厘').replace(/(\d)\s*cm\b/g, '$1 公分').replace(/(\d)\s*kg\b/g, '$1 公斤').replace(/(\d)\s*m\b/g, '$1 公尺').replace(/(\d)\s*g\b/g, '$1 公克')
    .replace(/(\d+)\/(\d+)/g, '$2 分之 $1').replace(/\s*[=＝]\s*/g, ' 等於 ').replace(/\s*[×✕]\s*/g, ' 乘以 ').replace(/\s*÷\s*/g, ' 除以 ').replace(/\s\+\s/g, ' 加 ').replace(/\s*→\s*/g, '，再到').replace(/∞/g, '無限大')
    .replace(/[（）／()]/g, '，').replace(/[「」]/g, '').replace(/，+(?=[，。、；：？！])/g, '').replace(/\s+/g, ' ').trim();
};
const endp = s => /[。？！；]$/.test(s) ? s : s + '。';
// 一頁說明要念的段落，順序和卡片上的元素一樣
const pageSegs = b => {
  const o = [b.t, b.k]; if (b.f) o.push(b.f.map(x => `${x[0]}，${x[1]}`).join('。')); o.push(...b.p);
  if (b.tb) { const h = b.tb[0]; b.tb.slice(1).forEach((r, i) => o.push(h.length === 2 ? (i ? '' : `${h[0]}，${h[1]}。`) + `${r[0]}，${r[1]}` : r.map((c, k) => k ? `${h[k]}，${c}` : `${h[0]} ${c}`).join('，'))); }
  if (b.n) o.push('現場提醒。' + b.n); return o.map(s => endp(spoken(s)));
};
const pageEls = a => { const c = a.querySelector('.paper') || a; return [c.querySelector('h2'), c.querySelector('.lead'), c.querySelector(':scope > .figs'), ...c.querySelectorAll(':scope > ul > li'), ...c.querySelectorAll(':scope > table tbody tr'), c.querySelector(':scope > .warn')].filter(Boolean); };
const tourSegs = b => b.steps.map(s => endp(spoken(s.t)) + endp(spoken(s.s)));
const textHash = a => { let h = 7; for (const c of a.join('\n')) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return h >>> 0; };

const Voice = (() => {
  const syn = typeof window !== 'undefined' ? window.speechSynthesis : null, MALE = /yun-?jhe|zhiwei|雲哲|志威|男/i; let job = null, id = 0, au = null, warm = 0;
  const list = () => { try { return syn ? syn.getVoices() : []; } catch { return []; } };
  const best = () => { const v = list(), tw = v.filter(x => /^(zh|cmn)[-_](tw|hant)/i.test(x.lang)); return tw.find(x => MALE.test(x.name)) || tw[0] || v.find(x => /^(zh|cmn)/i.test(x.lang) && !/hk|yue/i.test(x.lang + x.name)) || null; };
  if (syn) { list(); try { syn.addEventListener('voiceschanged', () => { warm = 1; }); } catch { } }
  const rec = (key, segs) => { const a = key && window.AUDIO && window.AUDIO[key]; return a && a.h === textHash(segs) && a.m.length === segs.length ? a : null; };
  // 長句切短，有些瀏覽器念超過 15 秒會自己斷掉
  const cut = s => { const o = []; let t = ''; for (const p of s.match(/[^，。；：？！]+[，。；：？！]?/g) || [s]) { if (t && t.length + p.length > 48) { o.push(t); t = ''; } t += p; } if (t) o.push(t); return o; };
  const quiet = () => { id++; try { syn && syn.cancel(); } catch { } if (au) { au.onended = au.ontimeupdate = au.onerror = null; au.pause(); } };
  const tell = () => { job && job.on && job.on({ i: job.i, paused: job.paused, src: job.src, v: job.rec && job.rec.v }); };
  const say = () => {
    const j = job, me = id, v = best(); j.src = v && MALE.test(v.name) ? 'male' : 'device'; tell(); let heard = false;
    if (!syn) { j.src = 'none'; tell(); return; }
    const parts = cut(j.segs[j.i]); parts.forEach((p, k) => {
      const u = new SpeechSynthesisUtterance(p); if (v) u.voice = v; u.lang = v ? v.lang.replace('_', '-') : 'zh-TW'; if (v && /zhiwei/i.test(v.name)) u.rate = 1.25; /* 這個聲音原本念得偏慢 */ u.onstart = () => { heard = true; };
      if (k === parts.length - 1) u.onend = () => { if (me === id && job === j && !j.paused) setTimeout(() => { if (me === id && job === j && !j.paused) step(j.i + 1); }, 260); };
      u.onerror = e => { if (me === id && job === j && !heard && !/interrupt|cancel/.test(e.error || '')) { j.src = 'none'; tell(); } }; syn.speak(u);
    });
    setTimeout(() => { if (me === id && job === j && !heard && !j.paused && !list().length) { j.src = 'none'; tell(); } }, 4000);
  };
  const tape = () => {
    const j = job, a = j.rec, me = id; au = au || new Audio(); const url = a.src || `audio/${j.key}.mp3`; j.src = 'tape'; tell();
    au.ontimeupdate = () => { if (me !== id || job !== j) return; if (j.one) { if (j.i < a.m.length - 1 && au.currentTime >= a.m[j.i + 1] - .04) finish(); return; } let k = j.i; while (k < a.m.length - 1 && au.currentTime >= a.m[k + 1] - .05) k++; if (k !== j.i) { j.i = k; tell(); } };
    au.onended = () => { if (me === id && job === j) finish(); }; au.onerror = () => { if (me === id && job === j) { j.rec = null; start(); } };
    const at = () => { au.currentTime = a.m[j.i]; }; if (au.dataset.u !== url) { au.dataset.u = url; au.src = url; au.onloadedmetadata = () => { if (me === id) at(); }; if (!j.i) au.onloadedmetadata = null; } else at();
    const p = au.play(); if (p) p.catch(() => { if (me === id && job === j && !j.paused) { j.rec = null; start(); } });
  };
  const start = () => { quiet(); job.rec ? tape() : say(); };
  const finish = () => { const j = job; quiet(); job = null; j.on && j.on(null); j.end && j.end(); };
  const step = n => { if (!job) return; if (job.one || n >= job.segs.length) return finish(); job.i = Math.max(0, n); job.paused = false; start(); };
  return {
    // o: { key: 錄音檔名稱, on: 狀態改變, end: 全部念完, i: 從第幾段開始, one: 只念這一段 }
    play(segs, o = {}) { quiet(); job = { segs, i: o.i || 0, paused: false, key: o.key, on: o.on, end: o.end, one: o.one, rec: rec(o.key, segs) }; start(); },
    stop() { const j = job; quiet(); job = null; j && j.on && j.on(null); },
    step: d => job && step(job.i + d),
    toggle() { if (!job) return; job.paused = !job.paused; if (job.paused) { id++; try { syn && syn.cancel(); } catch { } if (job.src === 'tape') au.pause(); tell(); } else if (job.rec && au) { quiet(); tape0(); } else start(); },
    get on() { return !!job; }, best, MALE
  };
  // 錄音檔暫停後從原處繼續
  function tape0() { const t = au.currentTime, j = job; tape(); if (t > j.rec.m[j.i]) au.currentTime = t; }
})();
if (typeof module !== 'undefined') module.exports = { spoken, pageSegs, tourSegs, textHash };
