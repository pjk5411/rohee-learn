/* 탐구 흐름 엔진
   궁금증 → 예상 고르기 → 실험(누른 뒤에만 결과, 결과는 아래로 쌓임) → 예상과 비교 → 왜 그럴까(말로 설명, 힌트 사다리)
   → 새 상황에 써 보기 → 집에서 해 보기 → 마침
   탐구 하나는 content/activities/*.js 에 registerActivity({...}) 로 적어요. 형식은 docs/activity-format.md */
'use strict';
const STEPS = [
  { k: 'hook', n: '궁금증' }, { k: 'predict', n: '예상' }, { k: 'lab', n: '실험' }, { k: 'compare', n: '비교' },
  { k: 'explain', n: '왜?' }, { k: 'transfer', n: '써 보기' }, { k: 'home', n: '집에서' }, { k: 'done', n: '마침' },
];

const Engine = {
  a: null, i: 0, st: null, el: null,
  start(a, el) {
    this.a = a; this.el = el; this.i = 0;
    this.st = { pred: null, results: [], labReady: false, compared: false, explained: false, hints: 0, tTries: 0, tRight: false, homeDone: false, stars: 0 };
    this.render();
  },
  get step() { return STEPS[this.i].k; },
  next() { Voice.stop(); if (this.i < STEPS.length - 1) { this.i++; this.render(); } },
  shell(title, body, bottom) {
    const dots = STEPS.map((s, j) => `<i class="${j < this.i ? 'done' : j === this.i ? 'on' : ''}" title="${s.n}"></i>`).join('');
    this.el.innerHTML = `
      <div class="screen" data-step="${this.step}">
        <div class="top">
          <button class="icon-btn" data-act="home" aria-label="처음 화면">${Icon.home}</button>
          <div class="grow"><div class="title">${esc(this.a.title)}</div><div class="dots">${dots}</div></div>
          <button class="icon-btn" data-act="read" aria-label="다시 읽어 주기">${Icon.speaker}</button>
        </div>
        <div class="main"><div class="wrap stack">${title ? `<div class="q">${title}</div>` : ''}${body}</div></div>
        <div class="bottom">${bottom || ''}</div>
      </div>`;
    $('[data-act=home]', this.el).onclick = () => { Voice.stop(); App.go('home'); };
    $('[data-act=read]', this.el).onclick = () => Voice.say(this.readText || '', { force: true });
  },
  speak(t) { this.readText = t; Voice.say(t); },
  /* 새로 나온 안내·힌트가 화면 밖이면 보이게 내려 줘요 */
  reveal(sel) { const e = $(sel, this.el); if (e && e.scrollIntoView) setTimeout(() => e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30); },
  artOf(x) { return typeof x === 'function' ? x() : (x || ''); },
  render() {
    const a = this.a, st = this.st;
    const fn = this['r_' + this.step]; fn.call(this, a, st);
    const m = $('.main', this.el); if (m) m.scrollTop = 0;
  },

  r_hook(a) {
    this.shell(esc(a.hook.q), `<div class="art">${this.artOf(a.hook.art)}</div>${a.hook.sub ? `<div class="sub">${esc(a.hook.sub)}</div>` : ''}`,
      `<button class="btn sun wide" data-go>생각해 볼래요</button>`);
    $('[data-go]', this.el).onclick = () => { Sfx.tap(); this.next(); };
    this.speak(a.hook.q + (a.hook.sub ? ' ' + a.hook.sub : ''));
  },

  r_predict(a, st) {
    const ch = a.predict.choices.map(c => `<button class="choice ${st.pred === c.id ? 'sel' : ''}" data-c="${c.id}">${this.artOf(c.art)}<div class="lab">${esc(c.label)}</div></button>`).join('');
    this.shell(esc(a.predict.q), `<div class="sub">정답은 실험해 보면 알 수 있어요. 내 생각을 골라요.</div><div class="choices">${ch}</div>`,
      `<button class="btn wide" data-go ${st.pred ? '' : 'disabled'}>이걸로 정했어요</button>`);
    $$('[data-c]', this.el).forEach(b => b.onclick = () => {
      st.pred = b.dataset.c; Sfx.tap();
      $$('[data-c]', this.el).forEach(x => x.classList.toggle('sel', x === b));
      $('[data-go]', this.el).disabled = false;
    });
    $('[data-go]', this.el).onclick = () => {
      Learn.log({ type: 'predict', concept: a.concept, activity: a.id, value: st.pred });
      this.next();
    };
    this.speak(a.predict.q);
  },

  r_lab(a, st) {
    this.shell(esc(a.lab.q || '직접 해 봐요'), `<div class="sub">${esc(a.lab.how || '')}</div>
      <div class="lab-grid">
        <div><div class="lab-stage" id="labStage"></div><div class="sub lab-msg" id="labMsg"></div></div>
        <div class="results" id="labResults"></div>
      </div>`,
      `<span id="labAct"></span><button class="btn leaf" data-go ${st.labReady ? '' : 'disabled'}>다 해 봤어요</button>`);
    const resEl = $('#labResults', this.el);
    const draw = () => {
      resEl.innerHTML = st.results.length
        ? st.results.map((r, j) => `<div class="result"><div class="no">${j + 1}</div><div>${r.art || ''}<div class="rt">${esc(r.text)}</div></div></div>`).join('')
        : '<div class="results-empty">해 본 결과가 여기에 차례로 쌓여요</div>';
    };
    draw();
    const api = {
      result: r => { st.results.push(r); draw(); Sfx.ok(); Learn.log({ type: 'observe', concept: a.concept, activity: a.id, value: r.key || r.text }); const last = resEl.lastElementChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      ready: () => { st.labReady = true; const b = $('[data-go]', this.el); if (b) b.disabled = false; },
      say: t => Voice.say(t),
      msg: t => { const m = $('#labMsg', this.el); if (m) m.textContent = t; },
      /* 실험 버튼은 화면 아래 줄에 둬요 (그림과 겹치지 않고 늘 보이게) */
      action: (label, fn, cls = 'sun') => {
        const box = $('#labAct', this.el); box.innerHTML = `<button class="btn ${cls}" data-lab-act>${esc(label)}</button>`;
        const b = $('[data-lab-act]', box); b.onclick = fn;
        return { label: t => { b.textContent = t; }, disable: v => { b.disabled = !!v; } };
      },
      results: () => st.results,
    };
    a.lab.mount($('#labStage', this.el), api);
    $('[data-go]', this.el).onclick = () => { Voice.stop(); this.next(); };
    this.speak((a.lab.q || '') + ' ' + (a.lab.how || ''));
  },

  r_compare(a, st) {
    const mine = a.predict.choices.find(c => c.id === st.pred);
    const truth = a.predict.choices.find(c => c.id === a.predict.answer);
    const same = st.pred === a.predict.answer;
    this.shell('내 예상과 실험 결과가 같았나요?', `
      <div class="compare">
        <div class="card"><div class="k">내 예상</div>${this.artOf(mine.art)}<div>${esc(mine.label)}</div></div>
        <div class="card"><div class="k">실험 결과</div>${this.artOf(truth.art)}<div>${esc(truth.label)}</div></div>
      </div>
      <div id="cmpMsg"></div>`,
      `<button class="btn ghost" data-j="same">같았어요</button><button class="btn ghost" data-j="diff">달랐어요</button>`);
    const done = () => {
      $('.bottom', this.el).innerHTML = `<button class="btn wide" data-go>다음</button>`;
      $('[data-go]', this.el).onclick = () => this.next();
    };
    $$('[data-j]', this.el).forEach(b => b.onclick = () => {
      const said = b.dataset.j === 'same';
      const ok = said === same;
      Learn.log({ type: 'compare', concept: a.concept, activity: a.id, correct: ok, value: b.dataset.j });
      let msg;
      if (ok && same) msg = '맞아요, 예상이 맞았어요! 그런데 왜 그렇게 될까요?';
      else if (ok) msg = '맞아요, 달랐어요. 예상과 다른 결과가 나왔을 때가 새로 알게 되는 순간이에요.';
      else msg = '한 번 더 볼까요? 두 그림을 나란히 놓고 비교해 봐요.';
      $('#cmpMsg', this.el).innerHTML = `<div class="${ok ? 'idea' : 'hint'}">${esc(msg)}</div>`; this.reveal('#cmpMsg');
      if (ok) { Sfx.ok(); st.compared = true; done(); } else { Sfx.hmm(); }
      Voice.say(msg);
    });
    this.speak('내 예상과 실험 결과가 같았나요?');
  },

  r_explain(a, st) {
    const e = a.explain;
    const canRec = Rec.ok;
    this.shell(esc(e.q), `
      <div class="center">${canRec ? `<button class="mic" data-rec aria-label="말로 남기기">${Icon.mic}</button><div class="sub" id="recMsg">빨간 버튼을 누르고 내 생각을 말해요.</div>` : `<div class="sub">내 생각을 아빠나 엄마에게 말해 봐요.</div>`}</div>
      <div id="hintBox" class="stack"></div>
      <div id="ideaBox"></div>`,
      `<button class="btn ghost" data-hint>힌트</button><button class="btn plum" data-told>말했어요</button>`);
    const hintBox = $('#hintBox', this.el);
    const showHints = () => { hintBox.innerHTML = e.hints.slice(0, st.hints).map((t, j) => `<div class="hint">힌트 ${j + 1}. ${esc(t)}</div>`).join(''); };
    showHints();
    $('[data-hint]', this.el).onclick = () => {
      if (st.hints >= e.hints.length) { toast('힌트를 다 봤어요. 이제 내 말로 말해 봐요.'); return; }
      st.hints++; showHints(); this.reveal('#hintBox .hint:last-child'); Sfx.tap(); Voice.say(e.hints[st.hints - 1]);
      Learn.log({ type: 'hint', concept: a.concept, activity: a.id, value: 'explain-' + st.hints });
      if (st.hints >= e.hints.length) $('[data-hint]', this.el).disabled = true;
    };
    const finish = (how, audio, ms) => {
      if (st.explained) return;
      st.explained = true; st.stars++;
      Learn.log({ type: 'explain', concept: a.concept, activity: a.id, value: how, audio: audio || null, ms: ms || 0, hints: st.hints });
      Sfx.star();
      $('#ideaBox', this.el).innerHTML = `<div class="idea"><b>핵심 생각</b><br>${esc(e.idea)}</div>`; this.reveal('#ideaBox');
      Voice.say('잘했어요. 핵심 생각을 들어 봐요. ' + e.idea);
      $('.bottom', this.el).innerHTML = `<button class="btn wide" data-go>다음</button>`;
      $('[data-go]', this.el).onclick = () => this.next();
    };
    $('[data-told]', this.el).onclick = () => finish('told');
    const recBtn = $('[data-rec]', this.el);
    if (recBtn) {
      let rec = null;
      recBtn.onclick = async () => {
        if (!rec) {
          try { Voice.stop(); rec = await Rec.start(); recBtn.classList.add('on'); recBtn.innerHTML = Icon.stop; $('#recMsg', this.el).textContent = '다 말했으면 한 번 더 눌러요.'; }
          catch (err) { rec = null; $('#recMsg', this.el).textContent = '마이크를 쓸 수 없어요. 아빠나 엄마에게 말하고 "말했어요"를 눌러요.'; }
        } else {
          const r = await rec.stop(); rec = null; recBtn.classList.remove('on'); recBtn.innerHTML = Icon.mic;
          if (!r || r.ms < 1200) { $('#recMsg', this.el).textContent = '조금 더 길게 말해 볼까요?'; return; }
          let id = null; try { id = await Audio_.put(r.blob); } catch (e2) { }
          $('#recMsg', this.el).textContent = '목소리를 남겼어요.';
          finish('voice', id, r.ms);
        }
      };
    }
    this.speak(e.q);
  },

  r_transfer(a, st) {
    const t = a.transfer;
    const ch = t.choices.map(c => `<button class="choice" data-c="${c.id}">${this.artOf(c.art)}<div class="lab">${esc(c.label)}</div></button>`).join('');
    this.shell(esc(t.q), `${t.art ? `<div class="art">${this.artOf(t.art)}</div>` : ''}<div class="choices">${ch}</div><div id="tMsg"></div>`, '');
    $$('[data-c]', this.el).forEach(b => b.onclick = () => {
      if (st.tRight) return;
      st.tTries++;
      const ok = b.dataset.c === t.answer;
      if (ok) {
        st.tRight = true; b.classList.add('right'); Sfx.ok();
        if (st.tTries === 1) st.stars++;
        Learn.log({ type: 'transfer', concept: a.concept, activity: a.id, correct: true, firstTry: st.tTries === 1, hinted: st.tTries > 1 });
        $('#tMsg', this.el).innerHTML = `<div class="idea">${esc(t.why)}</div>`; this.reveal('#tMsg');
        Voice.say('맞아요! ' + t.why);
        $('.bottom', this.el).innerHTML = `<button class="btn wide" data-go>다음</button>`;
        $('[data-go]', this.el).onclick = () => this.next();
      } else {
        b.classList.add('wrong'); b.disabled = true; Sfx.hmm();
        Learn.log({ type: 'transfer', concept: a.concept, activity: a.id, correct: false, value: b.dataset.c });
        $('#tMsg', this.el).innerHTML = `<div class="hint">${esc(t.hint)}</div>`; this.reveal('#tMsg');
        Voice.say(t.hint);
      }
    });
    this.speak(t.q);
  },

  r_home(a, st) {
    const hm = a.home;
    this.shell(esc(hm.q), `<div class="card stack">${hm.art ? `<div class="art">${this.artOf(hm.art)}</div>` : ''}
      <ol style="margin:0;padding-left:1.4em">${hm.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${hm.safety ? `<div class="hint">${esc(hm.safety)}</div>` : ''}</div>`,
      `<button class="btn ghost" data-later>나중에 할래요</button><button class="btn leaf" data-did>해 봤어요</button>`);
    $('[data-later]', this.el).onclick = () => this.next();
    $('[data-did]', this.el).onclick = () => { st.homeDone = true; st.stars++; Learn.log({ type: 'home', concept: a.concept, activity: a.id }); this.next(); };
    this.speak(hm.q);
  },

  r_done(a, st) {
    st.stars += 1;
    Learn.complete(a.concept, a.id);
    Store.d.stars += st.stars; Store.save();
    const m = Learn.m(a.concept);
    const stars = Array.from({ length: st.stars }, () => `<span style="display:inline-block;width:64px">${Icon.star(true)}</span>`).join('');
    this.shell(`${esc(a.title)} 탐구를 마쳤어요!`, `
      <div class="center">${stars}</div>
      <div class="card center"><div class="sub">지금 내 이해 단계</div><div style="font-size:var(--fs-big)">${STAGES[m.stage]}</div>
      ${m.reviewAt ? `<div class="sub">${fmtDate(m.reviewAt)}에 다시 만나요</div>` : ''}</div>`,
      `<button class="btn sun wide" data-go>처음으로</button>`);
    Sfx.star();
    $('[data-go]', this.el).onclick = () => App.go('home');
    this.speak(`${a.title} 탐구를 마쳤어요! 별 ${st.stars}개를 받았어요.`);
  },

  /* 다시 만나요: 짧은 확인 문제 하나 */
  review(a, el) {
    this.a = a; this.el = el; this.i = 0;
    const r = a.review;
    const ch = r.choices.map(c => `<button class="choice" data-c="${c.id}">${this.artOf(c.art)}<div class="lab">${esc(c.label)}</div></button>`).join('');
    el.innerHTML = `
      <div class="screen">
        <div class="top"><button class="icon-btn" data-act="home" aria-label="처음 화면">${Icon.home}</button>
          <div class="grow"><div class="title">다시 만나요 · ${esc(a.title)}</div></div>
          <button class="icon-btn" data-act="read" aria-label="다시 읽어 주기">${Icon.speaker}</button></div>
        <div class="main"><div class="wrap stack"><div class="q">${esc(r.q)}</div>${r.art ? `<div class="art">${this.artOf(r.art)}</div>` : ''}<div class="choices">${ch}</div><div id="rMsg"></div></div></div>
        <div class="bottom"></div>
      </div>`;
    $('[data-act=home]', el).onclick = () => { Voice.stop(); App.go('home'); };
    $('[data-act=read]', el).onclick = () => Voice.say(r.q, { force: true });
    let answered = false;
    $$('[data-c]', el).forEach(b => b.onclick = () => {
      if (answered) return; answered = true;
      const ok = b.dataset.c === r.answer;
      Learn.reviewResult(a.concept, ok);
      $$('[data-c]', el).forEach(x => x.classList.add(x.dataset.c === r.answer ? 'right' : 'wrong'));
      if (ok) { Store.d.stars += 1; Store.save(); }
      const msg = ok ? '기억하고 있었네요! ' + r.why : '괜찮아요. ' + r.why + ' 내일 한 번 더 만나요.';
      $('#rMsg', el).innerHTML = `<div class="${ok ? 'idea' : 'hint'}">${esc(msg)}</div>`; const rm = $('#rMsg', el); if (rm.scrollIntoView) setTimeout(() => rm.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
      ok ? Sfx.star() : Sfx.hmm(); Voice.say(msg);
      $('.bottom', el).innerHTML = `<button class="btn sun wide" data-go>처음으로</button>`;
      $('[data-go]', el).onclick = () => App.go('home');
    });
    Voice.say(r.q);
  },
};
