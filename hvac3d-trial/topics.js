// 免費試用版：6 個主題
const R1 = v => v.toFixed(1), R2 = v => v.toFixed(2);
const kg = p => (p * 10.1972).toFixed(1), psi = p => Math.round(p * 145.04);
const RC = { R32: '#e0342b', R410A: '#c2468f', R22: '#1f9d55', R134a: '#1d63d8' }, RN = Object.keys(RC);
const MIC = k => k < .32 ? 760000 * Math.pow(24000 / 760000, k / .32) : k < .66 ? 24000 - 5000 * (k - .32) / .34 : 19000 * Math.pow(400 / 19000, (k - .66) / .34);

chapter('冷凍循環');

topic({
  id: 'cycle', t: '冷凍循環全貌', key: true, cam: [-16, 12], fit: [10.6, 7], at: [0, .1, 0],
  k: '冷媒在四個零件之間一直繞圈，把室內的熱搬到室外。',
  ctl: [{ id: 'f', name: '看哪一段', v: 0, opt: ['整圈', '壓縮', '冷凝', '膨脹', '蒸發'] }],
  f: [['低壓側', '0.91 MPa'], ['高壓側', '2.69 MPa'], ['排氣溫度', '約 90°C']],
  p: ['<b>壓縮：</b>壓縮機把低壓的冷媒氣體壓成高溫高壓的氣體。', '<b>冷凝：</b>室外盤管吹風散熱，高壓氣體凝成高壓液體。', '<b>膨脹：</b>液體擠過很小的開口，壓力和溫度一起掉下來。', '<b>蒸發：</b>低溫冷媒在室內盤管沸騰，把房間的熱吸走，再回到壓縮機。'],
  n: '家用分離式的膨脹閥多半裝在室外機，所以冷氣運轉時粗管和細管都會冰，兩支都要包保溫。',
  build(S) {
    S.floor(-3.3);
    S.box(1.9, .16, 1.5, C.st, [0, 1.02, -.2]); S.box(.3, 4.2, .3, C.st, [0, -1.15, -.75]);
    S.comp([0, 2, -.2], .8);
    const E = S.coil([-3.6, .1, 0], 2.6, 3.6, { rows: 6, flip: -1, up: -1 }), N = S.coil([3.6, .1, 0], 2.6, 3.6, { rows: 6, flip: -1 });
    // 冷凝器：右上進、左下出；蒸發器：右下進、左上出
    const a = [[.45, 2.6, -.2], [.45, 3, 0], [4.9, 3, 0]], b = N.pts, d = [[2, -2.6, 0], [.4, -2.6, 0]], e = [[-.4, -2.6, 0], [-2, -2.6, 0]], z = [[-5.2, 1.65, 0], [-5.2, 3.2, 0], [-.86, 3.2, 0], [-.86, 2.08, -.2]];
    const q = chain([a, b, d, e, E.pts, z]), B = q.b, cv = path(q.pts, .16);
    S.tube([...a, b[0]], .1, C.cu, { o: .5, bend: .2 }); S.tube([b[b.length - 1], ...d], .075, C.cu, { o: .5, bend: .2 }); S.tube([...e, E.pts[0]], .075, C.cu, { o: .5, bend: .2 }); S.tube([E.pts[E.pts.length - 1], ...z], .13, C.cu, { o: .5, bend: .25 });
    S.box(.85, .55, .55, C.br, [0, -2.6, 0], { m: .6, r: .35 }); S.cyl(.17, .6, C.dk, [0, -2.1, 0]);
    S.flow(cv, { n: 230, r: .072, spread: .035, spd: .045, color: G([0, C.hg], [B[1], C.hg], [B[2] - .03, C.hl], [B[3], C.hl], [B[3] + .012, C.cm], [B[4], C.cm], [B[5] - .06, C.cg], [1, C.cg]), vel: s => s < B[1] ? 1.9 : s < B[2] ? lerp(1.8, .8, (s - B[1]) / (B[2] - B[1])) : s < B[3] ? .8 : s < B[5] ? lerp(1, 2.2, (s - B[3]) / (B[5] - B[3])) : 2.2 });
    const f1 = S.fan([-3.6, .1, -1], 1.15, { n: 5, c: C.st }), f2 = S.fan([3.6, .1, -1], 1.15, { n: 4 }); S.spin(f1, 'z', -5); S.spin(f2, 'z', -8);
    S.air({ from: [-3.6, .1, -.6], dir: [0, 0, 3], u: [2.2, 0, 0], w: [0, 2.8, 0], n: 18, c0: C.hl, c1: C.cm }); S.air({ from: [3.6, .1, -.6], dir: [0, 0, 3], u: [2.2, 0, 0], w: [0, 2.8, 0], n: 18, c0: C.al, c1: C.hg });
    const L = [S.label('壓縮機', [0, 2.75, 0]), S.label('冷凝器（室外）', [3.6, 2.05, .3], 'h'), S.label('膨脹閥', [0, -1.75, .2]), S.label('蒸發器（室內）', [-3.6, 2.05, .3], 'c')];
    const st = [S.label('2.69 MPa、約 90°C', [2.4, 3.05, 0], 'h'), S.label('45°C 凝結', [3.6, -.6, .5], 'h'), S.label('掉到 0.91 MPa、7°C', [-1.4, -2.7, 0], 'c'), S.label('7°C 沸騰吸熱', [-3.6, -.6, .5], 'c')];
    const V = [null, [0, 2, 0, 2.1], [3.6, .2, 0, 1.65], [0, -2.3, 0, 2.5], [-3.6, .2, 0, 1.65]];
    return (t, dt, v) => { S.look = V[v.f]; st.forEach((l, i) => l.show(v.f === i + 1)); };
  }
});

chapter('壓力與溫度');

topic({
  id: 'pt', t: '壓力和溫度的對應', cam: [-10, 7], fit: [10.6, 6.6], at: [0, .05, 0],
  k: '液體和氣體同時存在時，知道壓力就知道溫度，反過來也一樣。',
  ctl: [{ id: 'r', name: '冷媒', v: 0, opt: RN }, { id: 'T', name: '飽和溫度', v: 7, min: -30, max: 60, step: 1, fmt: v => v + '°C' }],
  p: ['錶盤上的溫度刻度，其實就是這條曲線。不同冷媒的曲線不一樣，看錯圈就全錯。', 'R32 和 R410A 的壓力很接近，但大約是 R22 的 1.6 倍，所以錶、管子和工具都要用耐壓夠的。', '只有液氣並存時才能這樣換算。管子裡全是氣體或全是液體，溫度就會偏離這條線，差多少就是過熱度或過冷度。'],
  tb: [['表壓 MPa', '7°C', '25°C', '45°C'], ...RN.map(r => [r, R2(psat(r, 7)), R2(psat(r, 25)), R2(psat(r, 45))])],
  build(S) {
    S.floor(-3.3); const b = S.board(6.4, 5.4, [-1.75, 0, 0]), X = c => 85 + (c + 40) * 7.1, Y = p => 615 - p * 138; let k0 = '';
    const ball = S.ball(.15, C.hg, [0, 0, .15]); let gs = null; const g = S.gauge([3.35, .85, .2], { r: 1.3, max: 4, name: '表壓', c: C.dk, v: .91 }), L = S.label('', ball, 'y', [0, .15, 0]), M = S.label('', [3.35, -.95, .3]), N = S.label('', [3.35, -1.55, .3], 'w'), O = S.label('', [3.35, -2.15, .3], 'w');
    return (t, dt, v) => {
      const r = RN[v.r], p = psat(r, v.T), key = v.r + '';
      if (key !== k0) { k0 = key; b.paint(x => { x.font = '500 22px ' + FONT; x.lineWidth = 2; x.strokeStyle = '#dcdfe1'; x.fillStyle = '#666'; x.textAlign = 'right'; for (let q = 0; q <= 4; q++) { x.beginPath(); x.moveTo(85, Y(q)); x.lineTo(800, Y(q)); x.stroke(); x.fillText(q, 72, Y(q) + 8); } x.textAlign = 'center'; for (let c = -40; c <= 60; c += 20) { x.beginPath(); x.moveTo(X(c), Y(4)); x.lineTo(X(c), Y(0)); x.stroke(); x.fillText(c + '°C', X(c), 650); } x.fillText('飽和溫度', 440, 686); x.textAlign = 'left'; x.fillText('表壓 MPa', 95, 52);
        RN.forEach((n, i) => { const on = i === v.r; x.strokeStyle = on ? RC[n] : '#b9bec2'; x.lineWidth = on ? 9 : 4; x.beginPath(); for (let c = -40; c <= 60; c++) x[c > -40 ? 'lineTo' : 'moveTo'](X(c), Y(psat(n, c))); x.stroke(); }); x.fillStyle = RC[r]; x.font = '900 46px ' + FONT; x.fillText(r, 130, 130); }); }
      ball.position.copy(b.g.position).add(new T.Vector3(...b.at(X(v.T), Y(p), .15))); g.set(p); L.set(v.T + '°C'); M.set(R2(p) + ' MPa'); N.set(kg(p) + ' kg/cm²'); O.set(psi(p) + ' psi');
    };
  }
});

chapter('施工與安全');

topic({
  id: 'flare', t: '喇叭口與鎖緊扭力', cam: [-24, 14], fit: [9, 6.6], at: [.1, 0, 0],
  k: '洩漏最常發生在喇叭口。切平、去毛邊、擴正、用扭力扳手鎖，四步都不能省。',
  ctl: [{ id: 's', name: '步驟', v: 2, opt: ['切管', '去毛邊', '擴口', '鎖緊'] }],
  p: ['<b>切管：</b>切管刀每轉一圈只進一點點，切面要跟管子垂直。', '<b>去毛邊：</b>管口朝下刮，銅屑才不會掉進管子。', '<b>擴口：</b>螺帽先套進去再擴。R32、R410A 專用工具的凸出量是 0 到 0.5 mm。擴完看內面要光滑、同心、沒有裂痕。', '<b>鎖緊：</b>先用手旋到底，再用兩支扳手，一支固定、一支扭力扳手轉。'],
  tb: [['管徑', '扭力（N·m）', '約 kgf·cm'], ['6.4 mm（2 分）', '14.2 到 17.2', '144 到 175'], ['9.5 mm（3 分）', '32.7 到 39.9', '333 到 407'], ['12.7 mm（4 分）', '49.5 到 60.3', '505 到 615'], ['15.9 mm（5 分）', '61.8 到 75.4', '630 到 770']],
  n: '鎖太緊跟鎖太鬆一樣會漏，喇叭口會被壓薄，過一陣子才裂開。扭力值取自大金 R32 說明書，其他廠牌看該機型的說明書。',
  build(S) {
    S.floor(-2.6); const r0 = .62, A = [];
    A.push(S.group([0, 0, 0], () => { S.tube([[-4.2, 0, 0], [.6, 0, 0]], r0, C.cu); const rest = S.tube([[.66, 0, 0], [3.6, 0, 0]], r0, C.cu); const c = S.group([.63, 0, 0], () => { S.box(.5, .5, .7, C.hg, [0, 1.45, 0]); S.cyl(.36, .08, C.st, [0, .92, 0], { ax: 'x', m: .7 }); S.box(.5, .4, .9, C.hg, [0, -1.2, 0]); [-.25, .25].forEach(z => S.cyl(.2, .6, C.st, [0, -.82, z], { ax: 'x', m: .6 })); [-.45, .45].forEach(z => S.box(.3, 2.4, .12, C.hg, [0, .1, z * 2])); S.cyl(.16, 1.3, C.dk, [0, 2.2, 0]); }); S.spin(c, 'x', 2.2); S.label('切管刀', [.63, 1.1, 0], 'h'); S.label('管子要垂直切斷', [-2.4, .7, 0], 'w'); }));
    A.push(S.group([0, 0, 0], () => { S.tube([[-.6, 2.6, 0], [-.6, 0, 0]], r0, C.cu); const c = S.group([-.6, -.45, 0], () => { S.cyl(.02, 1, C.st, [0, .3, 0], { r2: .58, m: .7, seg: 6 }).rotation.x = Math.PI; S.cyl(.4, 1.1, C.cg, [0, -.75, 0]); }); S.spin(c, 'y', 4); S.dots(26, { r: .05, c: C.cu }, (i, t, q) => { const s = (t * .7 + rnd(i)) % 1, a = rnd(i, 1) * TAU; q.x = -.6 + Math.cos(a) * (.6 + s * .5); q.z = Math.sin(a) * (.6 + s * .5); q.y = -.05 - s * s * 2.4; }); S.label('管口朝下', [-.6, 2, .5], 'y'); S.label('銅屑往外掉', [.8, -1.4, .4], 'w'); }));
    let fl, cone; A.push(S.group([0, 0, 0], () => { fl = S.lathe([[r0, -4.2], [r0, 0]], C.cu, [0, 0, 0], { ax: 'x', m: .55, r: .3 }); S.box(1.1, 1.05, 2.2, C.dk, [-1.15, .95, 0]); S.box(1.1, 1.05, 2.2, C.dk, [-1.15, -.95, 0]); const n = S.cyl(1.05, .8, C.br, [-3, 0, 0], { ax: 'x', seg: 6, m: .6 }); cone = S.group([1.5, 0, 0], () => { S.cyl(.12, 1.1, C.st, [0, 0, 0], { ax: 'x', r2: 1.15, m: .8, r: .25 }).rotation.z = -Math.PI / 2; S.cyl(.28, 1.8, C.st, [1.4, 0, 0], { ax: 'x', m: .6 }); S.box(.2, 2, .25, C.dk, [2.3, 0, 0]); }); S.label('螺帽先套進去', [-3, 1.1, 0], 'y'); S.label('夾具', [-1.15, 1.5, .6]); S.label('擴管錐', [1.7, 1, 0], 'w'); }));
    let wr, nut, tq; A.push(S.group([0, 0, 0], () => { S.tube([[-4.2, 0, 0], [-.6, 0, 0]], r0, C.cu); nut = S.cyl(1.05, 1.1, C.br, [-.7, 0, 0], { ax: 'x', seg: 6, m: .6 }); S.cyl(.8, .8, C.br, [.35, 0, 0], { ax: 'x', m: .6 }); S.cyl(1, .8, C.br, [1.1, 0, 0], { ax: 'x', seg: 6, m: .6 }); S.tube([[1.4, 0, 0], [4.2, 0, 0]], .5, C.cu); wr = S.group([-.7, 0, 0], () => { S.box(.4, .5, 2.5, C.st, [0, 0, 0], { m: .6 }); S.box(.34, .4, 3.6, C.st, [0, 0, 2.6], { m: .6 }); S.box(.5, .55, 1.3, C.cg, [0, 0, 3.6]); }); const w2 = S.group([1.1, 0, 0], () => { S.box(.4, .5, 2.4, C.dk, [0, 0, 0]); S.box(.34, .4, 2.2, C.dk, [0, 0, 1.8]); }); w2.rotation.x = .95; S.label('扭力扳手', wr, 'c', [-1.6, 1.9, 1]); S.label('另一支固定', [1.6, -2.1, 1.4], 'w'); tq = S.label('', [-.7, 1.4, 0], 'y'); }));
    let f0 = -1; return (t, dt, v) => { A.forEach((g, i) => g.visible = i === v.s); const w = (t % 4.5) / 4.5, f = smooth(.12, .55, w) * (w < .86 ? 1 : 1 - (w - .86) / .14); cone.position.x = 1.62 - f * .62; cone.rotation.x = t * 3 * (w < .6 ? 1 : 0); if (v.s === 2 && Math.abs(f - f0) > .002) { f0 = f; fl.geometry.dispose(); const p = [[r0, -4.2], [r0, -.7]]; for (let i = 0; i <= 8; i++) { const k = i / 8; p.push([r0 + .5 * f * k * k * (2 - k), -.55 + k * (.5 + .05 * (1 - f))]); } fl.geometry = new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 48); } const k = smooth(0, .7, w); wr.rotation.x = -1.2 + k * .75; nut.rotation.x = k * .75; tq.set(k < 1 ? '慢慢加力' : '喀一聲，扭力到了', k < 1 ? 'y' : 'n'); };
  }
});

topic({
  id: 'vacuum', t: '抽真空與保持測試', cam: [-12, 11], fit: [10.8, 7], at: [0, 0, 0],
  k: '抽真空是要把水抽乾。壓力低到水在常溫沸騰，水才會變成水氣被抽走。',
  ctl: [{ id: 'm', name: '階段', v: 0, opt: ['抽真空', '保持：正常', '保持：有水分', '保持：有漏'] }],
  f: [['目標', '500 micron 以下'], ['換算', '約 65 Pa']],
  p: ['一般壓力錶指到 −0.1 MPa 還看不出乾不乾，要用<b>真空計</b>看 micron。', '抽的時候會在 2 萬 micron 附近停很久，那是水正在沸騰，要有耐心。', '到 500 以下後關閥、停泵，看讀數。慢慢升一點就停住是正常；升到一個高度停住是有水分；一直升不停就是有漏。', '管子很濕時，用三次抽真空：抽到低真空、灌乾燥氮氣破真空、再抽。'],
  tb: [['說明書的要求', '真空度', '至少抽多久'], ['大金 R32 分離式', '−0.1 MPa', '管長 15 公尺內 10 分鐘，超過 15 公尺 15 分鐘'], ['富士通 AOCG090KMTA', '500 micron', '到達之後再抽 60 分鐘']],
  n: '關閥之後才能停泵，不然泵油會倒吸進管路。軟管越短越粗，抽得越快。有漏就灌氮氣加壓找，不要在真空狀態下找。',
  build(S) {
    S.floor(-3.2); S.tube([[-4.8, -1.5, 0], [1.2, -1.5, 0]], .72, C.cu, { o: .4 }); S.tube([[1.2, -1.5, 0], [2, -1.5, 0], [2, -.4, 0], [3.4, -.4, 0], [3.4, -1.55, 0]], .15, C.ye, { bend: .35, m: 0, o: .75 }); S.group([3.1, -2.4, 0], () => S.pump([0, 0, 0]));
    const b = S.board(6, 3.2, [-1.8, 1.5, -.4]), d = S.board(2.5, 1.15, [3.2, 1.9, -.2]), Y = m => 390 - Math.log10(m / 100) / Math.log10(7600) * 350; let mi = 760000, ph = 0, lm = -1, his = [], pn = 0;
    S.dots(60, { r: .13, c: C.wa }, (i, t, q, dt, v) => { const w = v && v.m === 2 ? .45 : v && v.m ? 0 : 1 - smooth(.34, .68, ph); q.x = -4.5 + rnd(i) * 5.4; const a = -Math.PI / 2 + (rnd(i, 1) - .5) * 1.9; q.y = -1.5 + Math.sin(a) * .62; q.z = Math.cos(a) * .62 * (rnd(i, 5) > .3 ? 1 : -1); q.s = w * (.5 + rnd(i, 2)); q.sy = .75; });
    S.dots(260, { r: .05 }, (i, t, q, dt, v) => { const vap = i > 170, den = clamp(Math.log10(mi / 150) / 3.7, .02, 1), s = (t * (v && v.m ? .02 : .2) + rnd(i)) % 1; q.x = -4.7 + s * 5.8; const a = rnd(i, 1) * TAU, r = Math.sqrt(rnd(i, 2)) * .6; q.y = -1.5 + Math.sin(a) * r; q.z = Math.cos(a) * r; q.c = vap ? C.wa : C.st; q.s = vap ? ((!v?.m && ph > .3 && ph < .7) || v?.m === 2 ? 1 : 0) : (i / 170 < den ? 1 : 0); });
    const lk = S.dots(24, { r: .06, c: C.hg }, (i, t, q, dt, v) => { const s = (t * .8 + rnd(i)) % 1; q.x = -2.8 + (rnd(i, 1) - .5) * .5 * (1 - s); q.y = .1 - s * 1.2; q.z = .3; q.s = v && v.m === 3 ? 1 : 0; }); const w = S.label('', [-2, -2.15, .7], 'c'), l2 = S.label('空氣漏進來', [-2.8, -.35, .5], 'h');
    return (t, dt, v) => {
      if (v.m !== lm) { lm = v.m; ph = 0; his = []; } ph = Math.min(1.12, ph + dt / 11); if (ph >= 1.12 && !v.m) { ph = 0; his = []; } const k = Math.min(1, ph);
      mi = v.m === 0 ? MIC(k) : v.m === 1 ? 400 + 90 * (1 - Math.exp(-k * 5)) : v.m === 2 ? 400 * Math.pow(50, 1 - Math.exp(-k * 4.5)) : 400 * Math.pow(1900, k * .9); if (dt || !his.length) his.push([k, mi]);
      if (++pn % 3 === 1) {
        b.paint((x, W, H) => { x.font = '500 22px ' + FONT; x.lineWidth = 2; [[760000, '76 萬'], [20000, '2 萬'], [500, '500']].forEach(q => { x.strokeStyle = q[0] === 500 ? '#0b7a53' : '#d5d8da'; x.lineWidth = q[0] === 500 ? 4 : 2; x.beginPath(); x.moveTo(90, Y(q[0])); x.lineTo(W - 20, Y(q[0])); x.stroke(); x.fillStyle = '#444'; x.textAlign = 'right'; x.fillText(q[1], 82, Y(q[0]) + 8); }); x.textAlign = 'right'; x.fillText('真空度（micron），越下面越乾', W - 24, 80); x.strokeStyle = v.m === 3 ? '#e0342b' : v.m === 2 ? '#2a9fd6' : '#191a1c'; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); his.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](95 + q[0] * (W - 130), Y(q[1]))); x.stroke(); });
        d.paint((x, W, H) => { x.fillStyle = '#191a1c'; x.fillRect(0, 0, W, H); x.fillStyle = mi < 500 ? '#5fe0a5' : '#ffd21f'; x.textAlign = 'center'; x.font = '900 66px ' + FONT; x.fillText((mi > 1000 ? Math.round(mi / 100) * 100 : Math.round(mi)).toLocaleString(), W / 2, 82); x.font = '500 30px ' + FONT; x.fillText('micron', W / 2, 128); });
      }
      l2.show(v.m === 3); w.set(v.m === 0 ? (k < .32 ? '先抽走空氣' : k < .68 ? '水開始沸騰，變成水氣' : '水抽乾了，真空繼續往下') : v.m === 1 ? '停在 500 以下：又乾又不漏' : v.m === 2 ? '升到一個高度停住：還有水' : '一直上升不停：有漏', v.m === 1 ? 'n' : v.m === 3 ? 'h' : 'c');
    };
  }
});

chapter('關鍵零件');

topic({
  id: 'fourway', t: '四通閥', key: true, cam: [-14, 12], fit: [9.6, 7.2], at: [0, 0, 0],
  k: '一個滑塊左右移，就把室內機和室外機的角色對調，冷氣變暖氣。',
  ctl: [{ id: 'h', name: '模式', v: 0, opt: ['冷氣', '暖氣'] }],
  p: ['上面單獨一支永遠接壓縮機排氣，下面中間那支永遠回壓縮機，兩邊接室內、室外盤管。', '滑塊像一個倒扣的碗，把中間和其中一邊接通，剩下那一邊就通到排氣。', '推動滑塊的不是電磁線圈，是高低壓差。線圈只負責控制一個小閥，決定把壓力送到哪一頭。'],
  tb: [['症狀', '先查'], ['冷氣和暖氣切不過來', '線圈有沒有電、有沒有吸力、高低壓差夠不夠'], ['高壓低、低壓高，吸氣管和排氣管都溫溫的', '滑塊沒到位或內漏'], ['換閥焊接後馬上故障', '閥體過熱，裡面的塑膠滑塊燒變形']],
  n: '多數機種暖氣時線圈通電，也有廠牌相反，先看電路圖。焊接時閥體要泡水或包濕布。',
  build(S) {
    S.floor(-3.4); S.cyl(1, 5.6, C.br, [0, 0, 0], { ax: 'x', o: .24, m: .4, open: true }); [-2.8, 2.8].forEach(x => S.cyl(1.04, .16, C.br, [x, 0, 0], { ax: 'x', m: .6 }));
    const P = [[0, .9, 0, 3.1, .3], [-1.65, -.9, -1.65, -3.2, .34], [0, -.9, 0, -3.2, .34], [1.65, -.9, 1.65, -3.2, .34]]; P.forEach(q => S.tube([[q[0], q[1], 0], [q[2], q[3], 0]], q[4], C.cu, { o: .42 }));
    const seat = S.box(4.6, .16, 1.3, C.br, [0, -.86, 0], { o: .5, m: .5 }); const sl = S.group([0, 0, 0], () => { const s = new T.Shape(); s.moveTo(-1.32, -.72); s.absarc(0, -.72, 1.32, Math.PI, 0, true); s.lineTo(1.12, -.72); s.absarc(0, -.72, 1.12, 0, Math.PI, false); s.closePath(); const m = S.ex(s, 1, C.wh, [0, 0, 0], { o: .5, r: .3 }); m.scale.y = .92; m.position.y = -.06; S.box(4.1, .1, .16, C.dk, [0, .62, -.55], { rad: .03 }); });
    const pi = [-1, 1].map(s => S.cyl(.92, .22, C.dk, [s * 2, 0, 0], { ax: 'x' })); const co = S.group([3.1, 1.9, 0], () => { S.box(1, .75, .75, C.dk, [0, 0, 0]); S.cyl(.2, 1.3, C.br, [0, 0, 0], { ax: 'x', m: .6 }); }), lamp = S.ball(.12, 0x777777, [3.1, 2.4, 0]); S.tube([[2.6, 1.7, 0], [1.6, 1.4, .5], [-2.8, 1.4, .5], [-2.9, .5, .5]], .04, C.cu); S.tube([[3.3, 1.55, 0], [3.3, .5, 0], [2.88, .3, 0]], .04, C.cu);
    const mk = (p, c, r = .1) => S.flow(p, { n: 60, r, spread: .15, spd: .3, color: c, bend: .7 }); const f = [mk([[0, 3.1, 0], [0, .3, 0], [1.65, .1, 0], [1.65, -3.2, 0]], C.hg), mk([[-1.65, -3.2, 0], [-1.65, -.1, 0], [0, -.1, 0], [0, -3.2, 0]], C.cg), mk([[0, 3.1, 0], [0, .3, 0], [-1.65, .1, 0], [-1.65, -3.2, 0]], C.hg), mk([[1.65, -3.2, 0], [1.65, -.1, 0], [0, -.1, 0], [0, -3.2, 0]], C.cg)];
    S.label('壓縮機排氣', [0, 3.1, 0], 'h'); S.label('回壓縮機', [0, -3, .3], 'c'); const a = S.label('', [-2.3, -2.2, .3]), b = S.label('', [2.3, -2.2, .3]), k = S.label('', [3.1, 2.6, 0], 'w'); S.label('滑塊', sl, 'y', [0, .5, .6]); let x = -.825;
    return (t, dt, v) => { const to = v.h ? .825 : -.825; x += clamp(to - x, -.06, .06); sl.position.x = x; pi[0].position.x = x - 1.45; pi[1].position.x = x + 1.45; const ok = Math.abs(to - x) < .1; f[0].on = f[1].on = !v.h && ok; f[2].on = f[3].on = !!v.h && ok; lamp.material.color.set(v.h ? 0x30d070 : 0x777777); lamp.material.emissive.set(v.h ? 0x18a050 : 0); a.set(v.h ? '室內機：放熱' : '室內機：吸熱', v.h ? 'h' : 'c'); b.set(v.h ? '室外機：吸熱' : '室外機：放熱', v.h ? 'c' : 'h'); k.set(v.h ? '線圈通電' : '線圈沒電', v.h ? 'n' : 'w'); };
  }
});

chapter('系統應用');

topic({
  id: 'split', t: '分離式冷氣', key: true, cam: [22, 13], fit: [10.6, 7.2], at: [0, -.1, 0],
  k: '牆內吸熱、牆外放熱，中間靠兩支銅管、一條排水管和電線連起來。',
  ctl: [{ id: 'f', name: '看哪一段', v: 0, opt: ['全部', '兩支銅管', '排水', '電源和訊號'] }],
  p: ['<b>粗管</b>是氣管，走低壓氣體回室外機。<b>細管</b>是液管，因為膨脹閥多半在室外機，走的已經是低溫的液氣混合。', '兩支管要<b>分開包保溫</b>，包在一起會互相傳熱，也會滴水。', '穿牆孔往室外傾斜一點，再用填縫材封好，雨水和蟲才不會進來。'],
  tb: [['項目', '看哪裡'], ['管長和高低差', '說明書上限。太長冷房能力會打折'], ['追加冷媒', '超過免追加長度，才按每公尺克數加'], ['室外機位置', '前後左右留散熱空間，出風不要被擋'], ['電源', '專用迴路、接地、漏電斷路器']],
  n: '管長太短也會有問題。大金 40 到 60 型最短要 2.5 公尺，10 公尺以上每公尺追加 20 克；不同機型數字不同。',
  build(S) {
    S.floor(-3.3); S.box(.4, 6.4, 1.8, 0xe9e2d4, [.2, 0, -1.75], { rad: .03, r: .95 }); S.box(5, .14, 4, 0xd9c3a0, [-2.5, -3.15, -.6], { rad: .03 }); S.box(5, 6.4, .12, C.wh, [-2.5, 0, -2.6], { rad: .02, r: .95 }); S.box(1.9, .7, 1.4, 0x6f8fa8, [-3.4, -2.7, -1.2], { rad: .2 }); S.box(1.9, .8, .4, 0x6f8fa8, [-3.4, -2.1, -1.8], { rad: .15 });
    const inn = S.group([-2.1, 1.75, -2.15], () => S.indoor([0, 0, 0])), od = S.outdoor([3.2, -2.1, -.1]);
    const gas = [[-.7, 1.45, -1.9], [-.35, 1.1, -1.5], [1, 1, -1.5], [1, -1.9, -1], [1.8, -2.15, -.4]], liq = [[-.7, 1.35, -1.75], [-.35, .85, -1.25], [.75, .75, -1.25], [.75, -2.35, -.8], [1.8, -2.5, -.2]], dr = [[-.7, 1.2, -1.6], [-.35, .55, -.95], [.6, .42, -.95], [.62, -3, -.6]], el = [[-.7, 1.55, -2.05], [-.3, 1.4, -1.75], [1.25, 1.3, -1.75], [1.25, -1.5, -1.2], [2.2, -1.3, .2]];
    const T0 = S.tube(gas, .15, C.cu, { o: .45 }), T1 = S.tube(liq, .09, C.cu, { o: .45 }), T2 = S.tube(dr, .1, C.wh, { m: 0, o: .5 }), T3 = S.tube(el, .06, C.bk, { m: 0 });
    const f0 = S.flow(gas, { n: 50, r: .07, spread: .06, spd: .22, color: C.cg }), f1 = S.flow(liq.slice().reverse(), { n: 60, r: .055, spread: .02, spd: .13, color: C.cm }), f2 = S.flow(dr, { n: 22, r: .06, spread: .03, spd: .2, color: C.wa }), f3 = S.flow(el, { n: 12, r: .08, spread: 0, spd: .7, color: C.ye });
    S.air({ from: [-2.1, 1.2, -1.75], dir: [0, -2.4, 2.8], u: [2.6, 0, 0], w: [0, .2, .2], n: 24, c0: 0x3aa0ff, c1: C.cm, spd: .4 }); S.air({ from: [2.8, -2.1, .5], dir: [0, .4, 3], u: [1.4, 0, 0], w: [0, 1.4, 0], n: 20, c0: C.hl, c1: C.hg, spd: .6 });
    const L = [S.label('室內機', [-2.4, 2.35, -1.9]), S.label('室外機', [3.2, -.9, .3]), S.label('粗管：低壓氣體', [1.1, .2, -1.2], 'c'), S.label('細管：低溫液氣混合', [.7, -.9, -.9], 'c'), S.label('排水管，一路往下', [.62, -1.6, -.6], 'y'), S.label('電源、訊號線、接地', [1.25, .5, -1.4])], on = [[0, 1, 2, 3], [2, 3], [0, 4], [0, 1, 5]];
    return (t, dt, v) => { L.forEach((l, i) => l.show(on[v.f].includes(i))); f0.on = f1.on = v.f < 2; f2.on = v.f === 0 || v.f === 2; f3.on = v.f === 0 || v.f === 3; [T0, T1].forEach(m => m.material.opacity = v.f < 2 ? .45 : .12); T2.material.opacity = v.f === 0 || v.f === 2 ? .5 : .12; T3.visible = v.f === 0 || v.f === 3; S.look = v.f ? [.4, -.4, -.8, 1.45] : null; };
  }
});

chapter('完整版');

topic({
  id: 'more', t: '還有 32 個主題', cam: [-20, 14], fit: [11.6, 6.4], at: [0, -.2, 0],
  k: '你現在看的是免費試用版。完整版還在準備中。',
  p: ['全部 38 個 3D 主題，包括看錶抓故障、過熱度過冷度、充氮焊接、變頻、熱泵、冷凍庫和台灣法規。', '一步一步看的導覽，加上「換你判斷」的情境題。', '丙級術科三站，照步驟看 3D 該怎麼做、哪裡會被扣分。', '600 多題官方題附重點說明，答錯可以直接跳到對應的 3D。', '可以印出來的隨身卡和試運轉檢查表，整本都有朗讀。', '149 題觀念題，每題都有解說。試用版放了 25 題。'],
  x: `<div class="poll" id="poll"><h3>花 10 秒告訴我你的想法</h3><p>完整版如果要付費，你會考慮嗎？</p><div class="pk" data-k="buy"><button>會考慮</button><button>看價錢</button><button>不會</button></div><p>最想看哪些主題？可以選好幾個</p><div class="pk" data-k="top"><button>看錶抓故障</button><button>過熱度</button><button>充氮焊接</button><button>變頻與定頻</button><button>熱泵暖氣與除霜</button><button>冷凍庫與冷藏庫</button><button>壓縮機三個接點怎麼量</button><button>電容與起動</button><button>第一站：電冰箱系統處理</button><button>第二站：分離式安裝</button><button>第三站：故障診斷</button><button>冷媒回收</button></div><button class="more cp" id="pollCopy"><span>複製我的回答</span><span aria-hidden="true">→</span></button><p id="pollSay" role="status">選好後按複製，貼到貼文底下留言，或傳回給分享連結給你的人。這個網頁不會收集你的資料。</p><textarea id="pollText" readonly hidden aria-label="你的回答"></textarea></div>`,
  build(S) {
    S.floor(-2.6); const g = S.group([0, -2.5, 0], () => { S.cyl(4.6, .2, C.dk, [0, 0, 0], { seg: 72 }); S.cyl(4.7, .08, C.ye, [0, -.08, 0], { seg: 72 }); });
    const ring = S.group([0, 0, 0], () => { S.group([-2.6, -.95, 0], () => S.outdoor([0, 0, 0])); S.comp([0, -1.2, 2.4], 1); S.tank([2.7, -1.3, .6]); S.gauge([0, -.6, -2.5]); });
    return (t, dt) => { ring.rotation.y = g.rotation.y = t * .25; };
  }
});
