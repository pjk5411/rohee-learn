/* 화면 이동과 각 화면: 처음 설정 · 누구예요? · 홈 · 탐구 · 다시 만나요 · 부모 화면 */
'use strict';
const PLAY_URL = 'https://pjk5411.github.io/play/';

const App = {
  el: null,
  init() {
    this.el = $('#app');
    Store.load();
    addEventListener('hashchange', () => this.route());
    this.route();
  },
  go(path) { const h = '#/' + path; if (location.hash === h) this.route(); else location.hash = h; },
  route() {
    Voice.stop();
    const [, page, arg] = (location.hash || '#/').split('/');
    const S = Store.S;
    if (!S.profiles.length && page !== 'parent') return this.welcome();
    if (page === 'parent') return this.parentGate(() => this.parent());
    if (!Store.profile || page === 'who') return this.who();
    if (page === 'a') { const a = ACTIVITIES.find(x => x.id === arg); if (a && this.isOpen(a)) return Engine.start(a, this.el); }
    if (page === 'r') { const a = ACTIVITIES.find(x => x.id === arg); if (a && a.review) return Engine.review(a, this.el); }
    return this.home();
  },
  checked(conceptId) { const c = Concepts.get(conceptId); return !!((c && c.check && c.check.at) || (Store.S.checked || {})[conceptId]); },
  isOpen(a) { return this.checked(a.concept); },

  /* ---------- 처음 설정 ---------- */
  welcome() {
    this.el.innerHTML = `
      <div class="screen"><div class="main"><div class="wrap stack center" style="padding-top:8vh">
        <div style="width:min(220px,40vw);margin:0 auto">${Icon.bulb}</div>
        <div class="q">궁금해 탐구실</div>
        <div class="sub">처음 한 번만 아빠나 엄마가 아이 이름을 넣어 주세요.<br>이름과 기록은 이 기기 안에만 저장돼요.</div>
      </div></div>
      <div class="bottom"><button class="btn wide" data-go>아빠·엄마 설정</button></div></div>`;
    $('[data-go]', this.el).onclick = () => this.go('parent');
  },

  /* ---------- 누구예요? ---------- */
  who() {
    const S = Store.S;
    this.el.innerHTML = `
      <div class="screen">
        <div class="top"><div class="grow"></div><button class="icon-btn" data-parent aria-label="부모 화면">${Icon.parent}</button></div>
        <div class="main"><div class="wrap"><div class="q">누가 탐구할까요?</div>
          <div class="profiles">${S.profiles.map(p => `<button class="profile" data-p="${p.id}"><div class="face" style="background:${p.color}">${esc([...p.name][0] || '?')}</div><div class="nm">${esc(p.name)}</div></button>`).join('')}</div>
        </div></div>
        <div class="bottom"></div>
      </div>`;
    $$('[data-p]', this.el).forEach(b => b.onclick = () => { S.active = b.dataset.p; Store.save(); Sfx.tap(); this.go('home'); });
    $('[data-parent]', this.el).onclick = () => this.go('parent');
    Voice.say('누가 탐구할까요?');
  },

  /* ---------- 홈 ---------- */
  home() {
    const p = Store.profile, d = Store.d;
    const due = Learn.dueReviews().map(c => ACTIVITIES.find(a => a.concept === c && a.review)).filter(Boolean);
    const reads = [];
    const todayCard = subject => {
      const label = SUBJECTS[subject].name, next = Learn.nextActivity(subject), canNew = Learn.canStartNew(subject);
      const icon = subject === 'math' ? Icon.math : Icon.bulb;
      let body;
      if (next && canNew && this.isOpen(next)) {
        body = `<div class="art">${Engine.artOf(next.hook.art)}</div><div class="tq">${esc(next.hook.q)}</div>
          <button class="btn ${subject === 'math' ? 'leaf' : 'sun'} wide" data-start="${next.id}">시작</button>`;
        reads.push(label + '. ' + next.hook.q);
      } else if (next && canNew) {
        body = `<div style="width:80px;margin:0 auto">${Icon.lock}</div><div class="tq">준비하고 있어요</div><div class="sub">아빠가 내용을 확인하면 열려요.</div>`;
        reads.push(label + '는 아빠가 확인하면 열려요.');
      } else if (next) {
        body = `<div style="width:100px;margin:0 auto">${Icon.star(true)}</div><div class="tq">오늘은 다 했어요!</div><div class="sub">내일 또 만나요.</div>`;
        reads.push(label + '는 오늘 다 했어요!');
      } else {
        body = `<div style="width:100px;margin:0 auto">${icon}</div><div class="tq">새 내용을 준비하고 있어요</div>`;
        reads.push(label + '는 새 내용을 준비하고 있어요.');
      }
      return `<div class="card today ${subject}"><div class="kicker">${label}</div>${body}</div>`;
    };
    const today = todayCard('math') + todayCard('science');
    this.readText = reads.join(' ');
    const done = [...new Set(d.runs.map(r => r.activity))].map(id => ACTIVITIES.find(a => a.id === id)).filter(Boolean);
    const tiles = [
      ...due.map(a => `<button class="card tile review" data-review="${a.id}"><span class="ic">${Icon.review}</span><span class="tx">다시 만나요<small>${esc(a.title)}</small></span></button>`),
      `<a class="card tile" href="${PLAY_URL}" style="color:inherit;text-decoration:none"><span class="ic">${Icon.island}</span><span class="tx">놀이섬<small>게임으로 연습해요</small></span></a>`,
      ...done.map(a => `<button class="card tile" data-start="${a.id}"><span class="ic">${Icon.play}</span><span class="tx">${esc(a.title)}<small>다시 해 보기 · ${KID_STAGES[Learn.m(a.concept).stage]}</small></span></button>`),
    ].join('');
    this.el.innerHTML = `
      <div class="screen">
        <div class="top">
          <button class="chip" data-who><span class="face" style="width:36px;font-size:20px;background:${p.color}">${esc([...p.name][0] || '?')}</span>${esc(p.name)}</button>
          <span class="chip"><span style="width:28px">${Icon.star(true)}</span>${d.stars}</span>
          <div class="grow"></div>
          <button class="icon-btn" data-read aria-label="읽어 주기">${Icon.speaker}</button>
          <button class="icon-btn" data-parent aria-label="부모 화면">${Icon.parent}</button>
        </div>
        <div class="main"><div class="wrap">
          <div class="home-grid">${today}</div>
          <div class="side">${tiles}</div>
        </div><div class="copy">jaeverse 과학 박재국</div></div>
      </div>`;
    $$('[data-start]', this.el).forEach(b => b.onclick = () => { Sfx.tap(); this.go('a/' + b.dataset.start); });
    $$('[data-review]', this.el).forEach(b => b.onclick = () => { Sfx.tap(); this.go('r/' + b.dataset.review); });
    $('[data-who]', this.el).onclick = () => this.go('who');
    $('[data-parent]', this.el).onclick = () => this.go('parent');
    $('[data-read]', this.el).onclick = () => Voice.say(this.readText, { force: true });
    Voice.say(this.readText);
  },

  /* ---------- 부모 확인 ---------- */
  gateUntil: 0,
  parentGate(then) {
    if (Date.now() < this.gateUntil) return then();
    const [q, ans] = physicsQ();
    this.el.innerHTML = `
      <div class="screen">
        <div class="top"><button class="icon-btn" data-back aria-label="돌아가기">${Icon.back}</button><div class="grow title">아빠·엄마 확인</div></div>
        <div class="main"><div class="wrap stack center gate" style="padding-top:4vh">
          <div style="width:80px;margin:0 auto">${Icon.lock}</div>
          <div class="q" style="font-size:var(--fs)">${esc(q)}</div>
          <input class="field" id="gAns" type="number" inputmode="decimal" step="any" placeholder="숫자만">
          <div class="mini">문제가 어려우면 '다른 문제'를 눌러요.</div>
        </div></div>
        <div class="bottom"><button class="btn ghost" data-other>다른 문제</button><button class="btn" data-ok>확인</button></div>
      </div>`;
    const inp = $('#gAns', this.el);
    const ok = () => {
      const v = parseFloat(inp.value);
      if (isFinite(v) && Math.abs(v - ans) <= Math.max(Math.abs(ans) * .01, 1e-9)) { this.gateUntil = Date.now() + 10 * 60000; Sfx.ok(); then(); }
      else { inp.value = ''; Sfx.hmm(); toast('아빠·엄마만 들어갈 수 있어요'); }
    };
    $('[data-ok]', this.el).onclick = ok;
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
    $('[data-other]', this.el).onclick = () => this.parentGate(then);
    $('[data-back]', this.el).onclick = () => this.go(Store.profile ? 'home' : '');
  },

  /* ---------- 부모 화면 ---------- */
  parent() {
    const S = Store.S;
    S.checked = S.checked || {};
    const tog = (on, attr) => `<button class="toggle ${on ? 'on' : ''}" ${attr}></button>`;
    const profRows = S.profiles.map(p => `<div class="row"><span class="face" style="width:44px;font-size:22px;background:${p.color}">${esc([...p.name][0] || '?')}</span>
      <input class="field grow" data-rename="${p.id}" value="${esc(p.name)}" maxlength="12">
      <button class="btn ghost" style="min-height:52px;padding:6px 18px" data-del="${p.id}">지우기</button></div>`).join('');
    const conceptRows = Concepts.all().map(c => {
      const acts = ACTIVITIES.filter(a => a.concept === c.id).map(a => a.title).join(', ') || '탐구 준비 중';
      const fixed = c.check && c.check.at;
      return `<div class="row" style="display:block">
        <div style="display:flex;gap:12px;align-items:center"><div class="grow"><b>${esc(c.name)}</b> <span class="mini">· ${esc(acts)}</span></div>
        ${fixed ? '<span class="mini">확인됨</span>' : tog(S.checked[c.id], `data-check="${c.id}"`)}</div>
        <div class="mini" style="margin-top:6px">L0: ${esc(c.levels.L0)}</div>
        <div class="mini">L1: ${esc(c.levels.L1)}</div>
        <div class="mini">흔한 오개념: ${esc(c.misconceptions.join(' / '))}</div></div>`;
    }).join('');
    this.el.innerHTML = `
      <div class="screen parent">
        <div class="top"><button class="icon-btn" data-back aria-label="돌아가기">${Icon.back}</button><div class="grow title">아빠·엄마 화면</div></div>
        <div class="main"><div class="wrap">
          <div class="card"><h3>아이</h3>${profRows || '<div class="mini">아직 없어요.</div>'}
            <div class="row"><input class="field grow" id="newName" placeholder="이름 (기기에만 저장)" maxlength="12"><button class="btn leaf" style="min-height:52px;padding:6px 22px" data-add>추가</button></div></div>
          <div class="card"><h3>설정</h3>
            <div class="row"><span class="grow">읽어 주기</span>${tog(S.set.voice, 'data-set="voice"')}</div>
            <div class="row"><span class="grow">효과음</span>${tog(S.set.sfx, 'data-set="sfx"')}</div>
            <div class="row"><span class="grow">하루 새 탐구 수</span><input class="field" style="width:90px;text-align:center" type="number" min="1" max="5" id="perDay" value="${S.set.newPerDay}"></div></div>
          <div class="card"><h3>개념 카드 확인</h3><div class="mini" style="margin-bottom:6px">내용을 확인하고 켜면 그 탐구가 아이 화면에 열려요.</div>${conceptRows}</div>
          <div id="records"></div>
          <div class="card"><h3>이 기기 기록</h3><div class="mini">모든 기록은 이 기기의 이 브라우저에만 있어요. 브라우저 기록을 지우면 함께 지워져요.</div></div>
        </div></div>
        <div class="bottom"><button class="btn wide" data-done>${S.profiles.length ? '아이 화면으로' : '완료'}</button></div>
      </div>`;
    const el = this.el;
    $('[data-back]', el).onclick = () => this.go(Store.profile ? 'home' : '');
    $('[data-done]', el).onclick = () => { if (!S.profiles.length) { toast('아이 이름을 먼저 넣어 주세요'); return; } this.go(Store.profile ? 'home' : 'who'); };
    $('[data-add]', el).onclick = () => { const n = $('#newName', el).value.trim(); if (!n) { toast('이름을 넣어 주세요'); return; } Store.addProfile(n); this.parent(); };
    $$('[data-rename]', el).forEach(i => i.onchange = () => { const p = S.profiles.find(x => x.id === i.dataset.rename); if (p && i.value.trim()) { p.name = i.value.trim().slice(0, 12); Store.save(); toast('바꿨어요'); } });
    const arm = {};
    $$('[data-del]', el).forEach(b => b.onclick = () => {
      const id = b.dataset.del;
      if (Date.now() - (arm[id] || 0) > 3000) { arm[id] = Date.now(); toast('한 번 더 누르면 이 아이의 기록이 모두 지워져요', 3000); return; }
      Store.removeProfile(id); this.parent();
    });
    $$('[data-set]', el).forEach(b => b.onclick = () => { const k = b.dataset.set; S.set[k] = !S.set[k]; Voice.on = S.set.voice; Sfx.on = S.set.sfx; Store.save(); b.classList.toggle('on', S.set[k]); });
    $$('[data-check]', el).forEach(b => b.onclick = () => { const k = b.dataset.check; S.checked[k] = S.checked[k] ? 0 : Date.now(); Store.save(); b.classList.toggle('on', !!S.checked[k]); });
    $('#perDay', el).onchange = e => { S.set.newPerDay = Math.max(1, Math.min(5, +e.target.value || 1)); Store.save(); };
    this.records($('#records', el));
  },

  /* 아이별 기록: 이해 단계, 남긴 목소리, AI 없이 해낸 정도 */
  records(box) {
    const S = Store.S, keep = S.active;
    box.innerHTML = S.profiles.map(p => {
      S.active = p.id;
      const d = Store.d, ind = Learn.independence();
      const ms = Object.entries(d.mastery).map(([c, m]) => `<div class="row"><span class="grow">${esc((Concepts.get(c) || {}).name || c)}</span><span>${STAGES[m.stage]}</span><span class="mini">${m.reviewAt ? '다시 만나요 ' + fmtDate(m.reviewAt) : ''}</span></div>`).join('') || '<div class="mini">아직 탐구 기록이 없어요.</div>';
      const voices = d.evidence.filter(e => e.type === 'explain').slice(-10).reverse().map(e => `<div class="row"><span class="grow">${esc((ACTIVITIES.find(a => a.id === e.activity) || {}).title || e.activity)} <span class="mini">${fmtTime(e.t)} · 힌트 ${e.hints || 0}개</span></span>${e.audio ? `<button class="btn ghost" style="min-height:48px;padding:4px 18px" data-play="${e.audio}">듣기</button>` : '<span class="mini">말로 했어요</span>'}</div>`).join('') || '<div class="mini">아직 없어요.</div>';
      return `<div class="card"><h3>${esc(p.name)}의 기록 <span class="mini">별 ${d.stars}개</span></h3>
        <div class="mini">AI 없이 해낸 정도: 힌트 없이 맞힌 비율 ${ind.solvedNoHint == null ? '-' : ind.solvedNoHint + '%'} · 스스로 만든 질문 ${ind.questions}개 · 자기 말 설명 ${ind.explains}번</div>
        <h3 style="margin-top:12px">개념별 이해 단계</h3>${ms}
        <h3 style="margin-top:12px">"왜 그럴까?" 설명</h3>${voices}</div>`;
    }).join('');
    S.active = keep;
    $$('[data-play]', box).forEach(b => b.onclick = async () => {
      try { const blob = await Audio_.get(b.dataset.play); if (!blob) { toast('녹음을 찾을 수 없어요'); return; } const u = URL.createObjectURL(blob); const au = new Audio(u); au.onended = () => URL.revokeObjectURL(u); au.play(); }
      catch (e) { toast('재생할 수 없어요'); }
    });
  },
};

addEventListener('DOMContentLoaded', () => App.init());
