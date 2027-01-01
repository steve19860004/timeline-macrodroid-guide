// 丙級考照區：分項練習、80 題模擬考、錯題重練、考試資訊
const initExam = guide => {
  const $ = i => document.getElementById(i), box = $('exam'), main = $('exMain'), foot = $('exFoot'), KEY = 'hvac3d-quiz';
  const BY = Object.fromEntries(QS.map(q => [q.id, q])), page = Object.fromEntries(BOOK.map(b => [b.id, b.t]));
  const OFF = QS.filter(q => q.of), OWN = QS.filter(q => !q.of);
  const TR = window.TRIAL, lk = TR ? new Set(TR.notes) : null;
  // 看 3D 的按鈕；試用版沒開放的主題改成一行說明
  const to = q => q.pg && page[q.pg] ? `<button class="to" data-page="${q.pg}">看 3D：${page[q.pg]}</button>` : lk && lk.has(q.id) ? '<p class="mu">這題的重點說明和 3D 在完整版。</p>' : '';
  let S = { r: {}, hist: [], mock: null }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  if (S.mock && S.mock.qs.some(x => !BY[x])) S.mock = null; // 題庫換版後，考到一半的舊卷有題目已刪除就作廢
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mark = (id, ok) => { const r = S.r[id] || [0, 0, 0]; r[ok ? 0 : 1]++; r[2] = ok ? 1 : 0; S.r[id] = r; save(); };
  const wrongs = () => QS.filter(q => S.r[q.id] && !S.r[q.id][2]), known = it => OFF.filter(q => q.it === it && S.r[q.id]?.[2]).length;
  const head = (t, back) => { $('exT').textContent = t; $('exBack').hidden = !back; $('exBack').onclick = back || null; $('exTime').textContent = ''; };
  let tick = 0, ses = null;
  const stop = () => { clearInterval(tick); tick = 0; };

  // 考試日期（116 年度，西元 2027）
  const DT = [{ n: '第一梯', a: [2027, 1, 4], b: [2027, 1, 13], t: [2027, 3, 14] }, { n: '第三梯', a: [2027, 8, 27], b: [2027, 9, 7], t: [2027, 11, 7] }];
  const day = d => Math.round((new Date(d[0], d[1] - 1, d[2]) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 864e5), md = d => `${d[1]} 月 ${d[2]} 日`;
  const when = () => {
    for (const x of DT) {
      const a = day(x.a), b = day(x.b), t = day(x.t);
      if (a > 0) return [`${x.n}報名還有 ${a} 天開始`, `${md(x.a)}到 ${md(x.b)}報名，${md(x.t)}考學科`];
      if (b >= 0) return [b ? `${x.n}報名中，剩 ${b} 天` : `${x.n}報名今天截止`, `${md(x.b)}下午 5 點截止，${md(x.t)}考學科`];
      if (t >= 0) return [t ? `${x.n}學科還有 ${t} 天` : `今天是${x.n}學科`, `${md(x.t)}考學科`];
    }
    return ['116 年度的梯次都考完了', '到報名網站看下一年度的簡章'];
  };

  const dd = s => { const [y, m, d] = s.split('-').map(Number); return `${y} 年 ${m} 月 ${d} 日`; };
  const home = () => {
    hushQ(); stop(); ses = null; head('丙級考照', null); foot.hidden = true; const w = when(), wr = wrongs().length, done = OFF.filter(q => S.r[q.id]).length, ok = OFF.filter(q => S.r[q.id]?.[2]).length, own = OWN.filter(q => S.r[q.id]?.[2]).length, m = S.mock, nx = DT.find(x => day(x.t) > 0), per = nx ? Math.ceil((OFF.length - done) / Math.max(1, day(nx.t) - 7)) : 0;
    const row = it => { const n = OFF.filter(q => q.it === it).length, k = known(it); return `<button class="it" data-it="${it}"><span>${ITEM[it]}</span><i><u style="width:${k / n * 100}%"></u></i><b>${k} / ${n}</b></button>`; };
    main.innerHTML = `<section class="day"><p>冷凍空調裝修丙級</p><h2>${w[0]}</h2><p>${w[1]}</p><p>116 年第二梯沒有開這個丙級，錯過第一梯要等 8 月底的第三梯。</p><a href="https://skill.tcte.edu.tw/">到官方報名網站</a></section>
<section class="act"><button class="big" data-do="mix"><b>練官方題 20 題</b><span>先出沒練過和答錯的</span></button><button class="big y" data-do="mock"><b>${m ? '繼續模擬考' : '模擬考 80 題'}</b><span>${m ? `已答 ${m.ans.filter(a => a != null).length} 題，剩 ${Math.ceil(m.left / 60)} 分鐘` : '全部是官方題，100 分鐘，60 分及格'}</span></button><button class="big" data-do="wrong" ${wr ? '' : 'disabled'}><b>錯題重練</b><span>${wr ? `${wr} 題，答對就移除` : '目前沒有錯題'}</span></button></section>
<section><h3>官方學科題庫</h3><p class="mu">${OFF.length.toLocaleString()} 題練過 ${done} 題，目前會 ${ok} 題。${done < OFF.length && per ? `每天練 ${per} 題，${nx.n}學科前一週可以看完一輪。` : ''}</p><p class="bk"><b>${BANK.off ? '離線檔的題庫不會自己更新，有新版要重新下載' : BANK.auto ? '題庫每週自動檢查，有新版會自己換上' : '目前的題庫版本'}</b><span>專業 ${BANK.pro}，共同科目 ${BANK.com}</span><span>上次檢查 ${dd(BANK.checked)}，上次更新 ${dd(BANK.changed)}：${BANK.what}</span></p><div class="its">${[1, 2, 3, 4, 5, 6, 7, 8].map(row).join('')}</div><h4>共同科目，占 20 分</h4><div class="its">${[11, 12, 13, 14].map(row).join('')}</div><h4>先弄懂觀念</h4><div class="its"><button class="it" data-do="own"><span>觀念題</span><i><u style="width:${own / OWN.length * 100}%"></u></i><b>${own} / ${OWN.length}</b></button></div><p class="mu">${TR ? TR.say : ''}觀念題是自編的，每題都有解說，適合先練。官方題的「重點」說明也是另外寫的，答案一律照官方。識圖的電機符號是照官方檔案重畫的。環保、節能、省水那 4 題標章改用文字描述，題目下面有連結可以看官方檔案的圖。</p></section>
<section><h3>術科三站，每一站都要及格</h3><div class="st">${['exam1', 'exam2', 'exam3'].map((p, i) => `<button data-page="${TR ? 'more' : p}"><b>${['55', '60', '50'][i]} 分鐘</b><span>${TR ? TR.exam[i] + '（完整版）' : page[p]}</span></button>`).join('')}</div></section>
${S.hist.length ? `<section><h3>模擬考成績</h3><div class="hs">${S.hist.slice(-8).map(h => `<div class="${h.s >= 60 ? 'ok' : ''}"><b>${h.s}</b><span>${h.d}</span></div>`).join('')}</div></section>` : ''}
<section class="inf"><h3>考試規定</h3>
<details open><summary>報名資格和費用</summary><p>年滿 15 歲，或國中畢業，擇一就可以，不用相關年資。學科加術科一共 2,100 元。即測即評的費用和日期由各考場公告，會不一樣。</p></details>
<details><summary>學科怎麼考</summary><p>選擇題 80 題，每題 1.25 分，答錯不倒扣，60 分及格，時間 100 分鐘。專業 64 題、共同科目 16 題（四科各 4 題）。</p></details>
<details><summary>術科要自己帶的東西</summary><p>三用電錶、夾式電流錶、十字和一字起子（有絕緣套管）、剝線鉗、電工鉗、8 吋和 10 吋活動扳手、平光和濾光護目鏡、棉或皮手套、安全帽、3 公尺以上捲尺、手電筒、美工刀、有柄的鏡子、藍或黑原子筆。防凍手套考場有準備，也可以自己帶。</p></details>
<details><summary>術科當天的規定</summary><p>帶測試通知單和身分證件。報到結束後超過 15 分鐘就算缺考。要穿長袖、長褲，不能穿涼鞋或拖鞋，全程戴安全帽。等候時不能用手機。</p></details>
<details><summary>官方題庫和術科試題</summary><p>到技能檢定中心的「<a href="https://techbank.wdasec.gov.tw/owInform/TestReferData.aspx">測試參考資料</a>」找 00100 冷凍空調裝修丙級，專業有 662 題，共同科目 90006 到 90009 各 100 題。這裡收錄的專業題是 ${BANK.pro} 版，共同科目是 ${BANK.com}，文字檔取自 GitHub 上的 <a href="https://github.com/lalawgwg99/cert-quiz-tw">cert-quiz-tw</a>。這裡的術科整理自 108 年 10 月 15 日修訂版，報名後以考場寄給你的版本為準。</p></details></section>`;
    main.scrollTop = 0;
  };

  // 一題
  const pic = q => (q.pic ? `<div class="pic">${q.pic}</div>` : '') + (q.src ? `<a class="src" href="${q.src}" target="_blank" rel="noopener">看官方檔案的圖</a>` : '');
  const opts = (q, ord, pick, show) => ord.map((o, i) => { const c = show ? (o === 0 ? ' r' : pick === o ? ' x' : ' z') : pick === o ? ' p' : ''; return `<button class="op${c}" data-o="${o}" ${show ? 'disabled' : ''}><i>${i + 1}</i><span>${q.o[o]}</span></button>`; }).join('');
  const why = (q, pick) => `<div class="why"><b>${pick === 0 ? '答對了' : pick == null ? '沒有作答' : '答錯了'}</b>${q.w ? `<p>${q.of ? '重點：' : ''}${q.w}</p>` : ''}${to(q)}</div>`;

  // 朗讀：打開後，每題先念題目和選項，答完念答案和重點
  const SP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>'; let talk = false, said = '';
  const rd = () => `<button class="rd" data-rd aria-pressed="${talk}">${SP}<span>${talk ? '停止朗讀' : '朗讀'}</span></button>`;
  const sayQ = (q, ord, a, force) => { const k = q.id + (a == null ? '?' : '!'); if (!talk || !force && said === k) return; said = k; Voice.play(a == null ? [endp(spoken(q.q.replace(/（\s*）/g, '，什麼，'))), ...ord.map((o, i) => `${i + 1}，${endp(spoken(q.o[o]))}`)] : [a === 0 ? '答對了。' : `答錯了，答案是，${endp(spoken(q.o[0]))}`, ...(q.w ? [endp(spoken(q.w))] : [])], { on: s => { const n = $('exV'); if (!n) return; const t = s && s.src === 'none' ? '這個瀏覽器沒有語音，改用 Chrome 開這個網址就能聽' : s && s.src === 'device' ? '這台裝置沒有台灣男聲，先用內建的語音' : ''; n.textContent = t; n.hidden = !t; } }); };
  const hushQ = () => { if (said) Voice.stop(); said = ''; };

  // 練習：馬上看答案
  const practice = (list, title, again) => { stop(); ses = { k: 'p', list, title, i: 0, ord: list.map(() => shuf([0, 1, 2, 3])), ans: [], again }; drawP(); };
  const drawP = () => {
    const s = ses, q = s.list[s.i], a = s.ans[s.i]; head(s.title, home);
    if (!q) { hushQ(); const n = s.ans.filter(x => x === 0).length; $('exTime').textContent = ''; foot.hidden = true; main.innerHTML = `<section class="day"><p>${s.title}</p><h2>${s.list.length} 題答對 ${n} 題</h2><p>${n === s.list.length ? '全對，換下一個項目。' : '答錯的已經收進錯題，等一下再練一次。'}</p></section><section class="act"><button class="big y" data-do="again"><b>再練一輪</b><span>題目會重新排</span></button><button class="big" data-do="home"><b>回考照首頁</b><span>換項目或模擬考</span></button></section>${s.list.map((x, i) => s.ans[i] ? `<section class="rv"><p>${x.q}</p>${pic(x)}<p><b>${x.o[0]}</b></p>${to(x)}</section>` : '').join('')}`; main.scrollTop = 0; return; }
    $('exTime').textContent = `${s.i + 1} / ${s.list.length}`; main.innerHTML = `<section class="q">${rd()}<p class="mu">${ITEM[q.it]}${q.of ? `，官方第 ${q.n} 題` : '，觀念題'}</p><p class="mu" id="exV" hidden></p><h2>${q.q}</h2>${pic(q)}<div class="ops">${opts(q, s.ord[s.i], a, a != null)}</div>${a != null ? why(q, a) : ''}</section>`;
    foot.hidden = a == null; foot.innerHTML = '<button class="nx" data-do="nextp">' + (s.i < s.list.length - 1 ? '下一題' : '看結果') + '</button>'; if (a == null) main.scrollTop = 0; else main.querySelector('.why').scrollIntoView({ block: 'nearest' }); sayQ(q, s.ord[s.i], a);
  };

  // 模擬考
  const clock = () => { const m = S.mock; if (m) $('exTime').textContent = `${Math.floor(m.left / 60)}:${String(m.left % 60).padStart(2, '0')}`; };
  const mock = () => {
    if (!S.mock) { const pick = Object.entries(PICK).flatMap(([it, n]) => shuf(OFF.filter(q => q.it === +it)).slice(0, n)), qs = [...pick.filter(q => q.it < 10), ...pick.filter(q => q.it > 10)]; S.mock = { qs: [...shuf(qs.filter(q => q.it < 10)), ...qs.filter(q => q.it > 10)].map(q => q.id), ord: qs.map(() => shuf([0, 1, 2, 3])), ans: qs.map(() => null), left: 6000, at: 0 }; save(); }
    ses = { k: 'm', grid: false, ask: false }; run(); drawM();
  };
  const run = () => { stop(); let last = Date.now(); tick = setInterval(() => { const m = S.mock; if (!m || box.hidden) { last = Date.now(); return; } const d = Math.floor((Date.now() - last) / 1000); if (d < 1) return; last += d * 1000; m.left = Math.max(0, m.left - d); clock(); if (m.left % 10 === 0) save(); if (!m.left) grade(); }, 250); };
  const drawM = keep => {
    const m = S.mock, q = BY[m.qs[m.at]], left = m.ans.filter(a => a == null).length; head('模擬考', home); clock();
    main.innerHTML = ses.grid ? `<section class="q"><h2>${left ? `還有 ${left} 題沒答` : '全部答完了'}</h2><div class="gr">${m.qs.map((x, i) => `<button data-g="${i}" class="${m.ans[i] != null ? 'd' : ''}${i === m.at ? ' c' : ''}">${i + 1}</button>`).join('')}</div>${ses.ask ? `<div class="why"><b>確定交卷？</b><p>${left ? `還有 ${left} 題沒答，沒答的算錯。答錯不倒扣，可以先猜一個。` : '交卷後會馬上算分數，看得到每一題的解說。'}</p><button class="nx" data-do="submit">交卷</button></div>` : '<button class="nx" data-do="ask">交卷</button>'}</section>` : `<section class="q">${rd()}<p class="mu">第 ${m.at + 1} 題，${ITEM[q.it]}</p><p class="mu" id="exV" hidden></p><h2>${q.q}</h2>${pic(q)}<div class="ops">${opts(q, m.ord[m.at], m.ans[m.at], false)}</div></section>`;
    foot.hidden = false; foot.innerHTML = ses.grid ? '<button data-do="ungrid">回到第 ' + (m.at + 1) + ' 題</button>' : `<button data-do="pm" ${m.at ? '' : 'disabled'}>上一題</button><button data-do="grid">題號 ${80 - left} / 80</button><button class="nx" data-do="nm">${m.at < 79 ? '下一題' : '檢查交卷'}</button>`; if (!keep) main.scrollTop = 0; if (ses.grid) hushQ(); else sayQ(q, m.ord[m.at], null);
  };
  const grade = () => {
    hushQ(); stop(); const m = S.mock; if (!m) return; const ok = m.qs.map((x, i) => m.ans[i] === 0), n = ok.filter(Boolean).length, sc = n * 1.25, d = new Date(); m.qs.forEach((x, i) => mark(x, ok[i])); S.hist.push({ s: sc, d: `${d.getMonth() + 1}/${d.getDate()}` }); S.mock = null; save(); ses = { k: 'r' };
    head('模擬考成績', home); foot.hidden = true; const its = Object.keys(PICK).map(Number), rate = its.map(it => { const a = m.qs.map((x, i) => BY[x].it === it ? ok[i] : null).filter(v => v != null); return [it, a.filter(Boolean).length, a.length]; }), weak = rate.filter(r => r[1] / r[2] < .6).sort((a, b) => a[1] / a[2] - b[1] / b[2]).slice(0, 3);
    main.innerHTML = `<section class="day ${sc >= 60 ? 'ok' : ''}"><p>答對 ${n} 題</p><h2>${sc} 分，${sc >= 60 ? '及格' : '還沒及格'}</h2><p>${weak.length ? `先加強：${weak.map(r => ITEM[r[0]]).join('、')}` : '各項目都有六成以上，繼續保持。'}</p></section><section><h3>各項目答對</h3><div class="its">${rate.map(r => `<button class="it" data-it="${r[0]}"><span>${ITEM[r[0]]}</span><i><u style="width:${r[1] / r[2] * 100}%"></u></i><b>${r[1]} / ${r[2]}</b></button>`).join('')}</div></section><section class="act"><button class="big y" data-do="wrong" ${n === 80 ? 'disabled' : ''}><b>練錯的題目</b><span>${wrongs().length} 題</span></button><button class="big" data-do="home"><b>回考照首頁</b><span>成績已經記下來</span></button></section>${n < 80 ? '<section><h3>答錯的題目</h3></section>' : ''}${m.qs.map((x, i) => ok[i] ? '' : `<section class="rv"><p>${i + 1}. ${BY[x].q}</p>${pic(BY[x])}${m.ans[i] != null ? `<p class="mu">你選：${BY[x].o[m.ans[i]]}</p>` : '<p class="mu">沒有作答</p>'}<p><b>答案：${BY[x].o[0]}</b></p>${BY[x].w ? `<p>${BY[x].w}</p>` : ''}${to(BY[x])}</section>`).join('')}`; main.scrollTop = 0;
  };

  const mix = () => { const fresh = shuf(OFF.filter(q => !S.r[q.id])), bad = shuf(wrongs()), rest = shuf(OFF.filter(q => S.r[q.id]?.[2])); return shuf([...bad.slice(0, 6), ...fresh, ...bad.slice(6), ...rest].slice(0, 20)); };
  const order = (a, n) => { const k = q => S.r[q.id] ? (S.r[q.id][2] ? 2 : 0) : 1; return shuf(a).sort((x, y) => k(x) - k(y)).slice(0, n); };
  const ofItem = it => order(OFF.filter(q => q.it === it), 20);
  const DO = { home, mix: () => practice(mix(), '官方題 20 題', DO.mix), own: () => practice(order(OWN, 15), '觀念題', DO.own), mock, wrong: () => practice(shuf(wrongs()).slice(0, 20), '錯題重練', () => wrongs().length ? DO.wrong() : home()), again: () => ses.again(), nextp: () => { ses.i++; drawP(); }, pm: () => { S.mock.at--; drawM(); }, nm: () => { if (S.mock.at < 79) S.mock.at++; else { ses.grid = true; ses.ask = false; } drawM(); }, grid: () => { ses.grid = true; ses.ask = false; drawM(); }, ungrid: () => { ses.grid = false; drawM(); }, ask: () => { ses.ask = true; drawM(true); main.scrollTop = main.scrollHeight; }, submit: grade };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if ('rd' in d) { talk = !talk; hushQ(); b.setAttribute('aria-pressed', talk); b.querySelector('span').textContent = talk ? '停止朗讀' : '朗讀'; if (talk) { if (ses.k === 'p') sayQ(ses.list[ses.i], ses.ord[ses.i], ses.ans[ses.i], 1); else sayQ(BY[S.mock.qs[S.mock.at]], S.mock.ord[S.mock.at], null, 1); } return; }
    if (d.do) DO[d.do](); else if (d.it) { const it = +d.it, f = () => practice(ofItem(it), ITEM[it], f); f(); } else if (d.g) { S.mock.at = +d.g; ses.grid = false; drawM(); }
    else if (d.page) { close(true); guide.open(d.page); }
    else if (d.o) { const o = +d.o; if (ses.k === 'p') { ses.ans[ses.i] = o; mark(ses.list[ses.i].id, o === 0); drawP(); } else if (ses.k === 'm') { S.mock.ans[S.mock.at] = o; save(); drawM(true); } }
  });
  const others = () => [...document.body.children].filter(c => c !== box && !/SCRIPT|STYLE/.test(c.tagName));
  const open = () => { box.hidden = false; others().forEach(c => { c.inert = true; }); guide.hold(true); $('back').hidden = true; if (!ses) home(); $('exShut').focus({ preventScroll: true }); };
  const close = keep => { hushQ(); box.hidden = true; others().forEach(c => { c.inert = false; }); guide.hold(false); save(); $('back').hidden = !(keep && ses); };
  $('exShut').onclick = () => close(ses && ses.k !== 'r'); $('back').onclick = open; $('quiz').onclick = open;
  addEventListener('keydown', e => { if (box.hidden) return; if (e.key === 'Escape') close(true); if (/^[1-4]$/.test(e.key)) main.querySelectorAll('.op:not(:disabled)')[+e.key - 1]?.click(); if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') foot.querySelector('.nx')?.click(); });
  return { page: id => { const f = () => { const o = order(OWN.filter(q => q.pg === id), 99), n = order(OFF.filter(q => q.pg === id), 99); practice([...o.slice(0, Math.max(6, 20 - n.length)), ...n].slice(0, 20), page[id], f); }; open(); f(); }, open };
};
