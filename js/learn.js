/* 이해 기록과 다음 학습 고르기
   이해 단계: 0 아직 · 1 경험함 · 2 설명함 · 3 적용함 · 4 다시 확인됨
   다시 만나요: 처음 마친 뒤 3일 → 7일 → 21일 (틀리면 1일 뒤 처음부터) */
'use strict';
/* 과목: 'math' 수학(단원 순서대로) · 'science' 궁금증 탐구 */
const SUBJECTS = { math: { name: '오늘의 수학' }, science: { name: '오늘의 궁금증' } };
const subjectOf = a => a.subject || 'science';
const STAGES = ['아직', '경험함', '설명함', '적용함', '다시 확인됨'];
/* 아이 화면에 보이는 말 */
const KID_STAGES = ['아직 안 했어요', '해 봤어요', '내 말로 설명했어요', '새 문제도 풀었어요', '오래 기억해요'];
const REVIEW_GAPS = [3, 7, 21];

const Learn = {
  /* 증거 남기기: type = predict | observe | compare | explain | transfer | home | review | hint */
  log(ev) {
    const d = Store.d; if (!d) return;
    d.evidence.push(Object.assign({ t: Date.now() }, ev));
    d.lastActive = Date.now();
    this.recompute(ev.concept);
    Store.save();
  },
  m(concept) {
    const d = Store.d;
    return d.mastery[concept] || (d.mastery[concept] = { stage: 0, firstDone: 0, step: 0, reviewAt: 0, confirmed: false });
  },
  recompute(concept) {
    if (!concept) return;
    const d = Store.d, m = this.m(concept);
    const ev = d.evidence.filter(e => e.concept === concept);
    const done = ev.some(e => e.type === 'complete');
    const explained = ev.some(e => e.type === 'explain');
    const applied = ev.some(e => e.type === 'transfer' && e.correct && e.firstTry && !e.hinted);
    const rechecked = ev.some(e => e.type === 'review' && e.correct && m.firstDone && e.t - m.firstDone >= 7 * DAY);
    let s = 0;
    if (done) s = 1;
    if (s === 1 && explained) s = 2;
    if (s === 2 && applied) s = 3;
    if (s === 3 && rechecked) s = 4;
    m.stage = Math.max(m.stage, s);
  },
  complete(concept, activityId) {
    const m = this.m(concept);
    if (!m.firstDone) { m.firstDone = Date.now(); m.step = 0; m.reviewAt = today0() + REVIEW_GAPS[0] * DAY; }
    Store.d.runs.push({ t: Date.now(), activity: activityId, concept });
    this.log({ type: 'complete', concept, activity: activityId });
  },
  reviewResult(concept, correct) {
    const m = this.m(concept);
    if (correct) { m.step += 1; m.reviewAt = m.step < REVIEW_GAPS.length ? today0() + REVIEW_GAPS[m.step] * DAY : 0; }
    else { m.step = 0; m.reviewAt = today0() + DAY; }
    this.log({ type: 'review', concept, correct });
  },
  dueReviews(now = Date.now()) {
    const d = Store.d; if (!d) return [];
    return Object.entries(d.mastery).filter(([c, m]) => m.reviewAt && m.reviewAt <= now).map(([c]) => c);
  },
  newToday(subject) {
    const d = Store.d, t0 = today0();
    const firsts = new Set();
    d.runs.forEach(r => {
      const a = ACTIVITIES.find(x => x.id === r.activity);
      if (subject && (!a || subjectOf(a) !== subject)) return;
      if (r.t >= t0 && this.m(r.concept).firstDone >= t0) firsts.add(r.concept);
    });
    return firsts.size;
  },
  /* 다음 탐구 고르기: 선수 개념이 모두 '설명함' 이상인 것 중 아직 안 한 것.
     질문 상자에 비슷한 낱말이 있으면 먼저, 없으면 목록 순서대로. */
  nextActivity(subject) {
    const d = Store.d; if (!d) return null;
    const done = new Set(d.runs.map(r => r.activity));
    const ready = ACTIVITIES.filter(a => (!subject || subjectOf(a) === subject) && !done.has(a.id) && (Concepts.get(a.concept)?.pre || []).every(p => this.m(p).stage >= 2));
    if (!ready.length) return null;
    const words = d.questions.map(q => q.text || '').join(' ');
    const scored = ready.map((a, i) => ({ a, s: (a.tags || []).some(t => words.includes(t)) ? 1 : 0, i }));
    scored.sort((x, y) => y.s - x.s || x.i - y.i);
    return scored[0].a;
  },
  canStartNew(subject) { return this.newToday(subject) < (Store.S.set.newPerDay || 1); },
  /* AI 없이 해낸 정도: 힌트 없이 맞힌 비율, 스스로 만든 질문 수, 설명한 횟수 */
  independence() {
    const d = Store.d; if (!d) return null;
    const tr = d.evidence.filter(e => e.type === 'transfer' || e.type === 'review');
    const noHint = tr.filter(e => e.correct && !e.hinted).length;
    return {
      solvedNoHint: tr.length ? Math.round(100 * noHint / tr.length) : null,
      questions: d.questions.length,
      explains: d.evidence.filter(e => e.type === 'explain').length,
      hints: d.evidence.filter(e => e.type === 'hint').length,
    };
  },
};
