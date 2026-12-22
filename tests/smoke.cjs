// 실행: NODE_PATH=<jsdom 설치 위치>/node_modules node tests/smoke.cjs
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<link[^>]+fonts[^>]*>/g, '')
  .replace(/<script src="content[/]activities[/][^"]+"><[/]script>\n?/g, '')
  .replace('<!-- 탐구 활동: 하나씩 추가 -->', '<script src="tests/sample-activity.js"></script>');
const errors = [];
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
html = html.replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8').replace(/<\/script/g, '<\\/script') + '\n</script>');
const vc = new (require('jsdom').VirtualConsole)();
vc.on('jsdomError', e => errors.push(String(e.message || e)));
vc.on('error', (...a) => errors.push(a.join(' ')));
const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
const $ = s => w.document.querySelector(s);
const click = s => { const e = $(s); if (!e) throw new Error('없음: ' + s + ' @ ' + ($('[data-step]') || {}).dataset?.step); e.click(); };
const ok = (c, m) => { if (!c) throw new Error('실패: ' + m); console.log('  ✓ ' + m); };
const step = () => ($('[data-step]') || { dataset: {} }).dataset.step;
const tick = () => new Promise(r => setTimeout(r, 0));
(async () => {
  await new Promise(r => setTimeout(r, 50));
  ok($('[data-go]') && w.document.body.textContent.includes('궁금해 탐구실'), '처음 설정 화면');
  // 부모 화면은 문제를 풀어야 하므로, 시험에서는 잠금 시간을 열어 둠
  w.eval('App.gateUntil = Date.now() + 60000');
  w.location.hash = '#/parent'; await tick(); w.eval('App.route()');
  ok(w.document.body.textContent.includes('아빠·엄마 화면'), '부모 화면');
  $('#newName').value = '첫째'; click('[data-add]');
  ok(w.eval('Store.S.profiles.length') === 1, '아이 추가');
  w.eval("App.go('who')"); await tick(); w.eval('App.route()');
  click('[data-p]'); await tick(); w.eval('App.route()');
  ok(w.document.body.textContent.includes('아빠가 내용을 확인하면 열려요'), '확인 전에는 잠김');
  w.eval("Store.S.checked = {'light-straight': Date.now()}; Store.save(); App.route()");
  ok(!!$('[data-start="test-shadow"]'), '확인 후 오늘의 궁금증');
  click('[data-start="test-shadow"]'); await tick(); w.eval('App.route()');
  ok(step() === 'hook', '궁금증'); click('[data-go]');
  ok(step() === 'predict' && $('[data-go]').disabled, '예상: 고르기 전엔 다음 막힘');
  click('[data-c="small"]'); ok(!$('[data-go]').disabled, '고르면 다음 열림'); click('[data-go]');
  ok(step() === 'lab' && $('[data-go]').disabled && w.document.querySelectorAll('#labResults .result').length === 0, '실험 전 결과 없음');
  click('#t-run'); ok(w.document.querySelectorAll('#labResults .result').length === 1 && !$('[data-go]').disabled, '실험 뒤 결과 쌓임');
  click('#t-run'); ok(w.document.querySelectorAll('#labResults .result').length === 2, '두 번째 결과도 아래로 쌓임');
  click('[data-go]');
  ok(step() === 'compare', '비교'); click('[data-j="same"]');
  ok(w.document.body.textContent.includes('한 번 더 볼까요'), '틀린 판단에는 다시 보기'); click('[data-j="diff"]'); click('[data-go]');
  ok(step() === 'explain' && !$('#ideaBox').textContent, '핵심 생각은 말하기 전엔 안 보임');
  click('[data-hint]'); ok($('#hintBox').children.length === 1, '힌트 1단계');
  click('[data-told]'); ok($('#ideaBox').textContent.includes('빛이 곧게'), '말한 뒤 핵심 생각'); click('[data-go]');
  ok(step() === 'transfer', '새 상황'); click('[data-c="a"]'); ok($('#tMsg').textContent.includes('다시'), '틀리면 힌트');
  click('[data-c="b"]'); ok($('#tMsg').textContent.includes('왜냐면'), '맞히면 이유'); click('[data-go]');
  ok(step() === 'home', '집에서'); click('[data-did]');
  ok(step() === 'done', '마침');
  const m = w.eval("Learn.m('light-straight')");
  ok(m.stage === 2, '이해 단계 = 설명함 (새 상황은 두 번째에 맞혀서 적용함 아님): ' + m.stage);
  ok(m.reviewAt > Date.now() + 2 * 864e5, '3일 뒤 다시 만나요');
  ok(w.eval('Store.d.stars') === 3, '별: 설명1 + 집에서1 + 마침1 = ' + w.eval('Store.d.stars'));
  click('[data-go]'); await tick(); w.eval('App.route()');
  ok(w.document.body.textContent.includes('새 내용을 준비하고 있어요') && w.document.body.textContent.includes('오늘의 수학') && w.document.body.textContent.includes('오늘의 궁금증'), '홈: 수학·궁금증 두 칸, 궁금증은 다 함');
  // 다시 만나요: 시간을 3일 뒤로
  w.eval("Store.d.mastery['light-straight'].reviewAt = Date.now() - 1; App.route()");
  ok(!!$('[data-review="test-shadow"]'), '다시 만나요 카드');
  click('[data-review="test-shadow"]'); await tick(); w.eval('App.route()');
  click('[data-c="x"]');
  const m2 = w.eval("Learn.m('light-straight')");
  ok(m2.step === 1 && m2.reviewAt > Date.now() + 6 * 864e5, '맞히면 7일 뒤로');
  // 저장 후 다시 불러오기
  w.eval('Store.load()'); ok(w.eval('Store.S.profiles[0].name') === '첫째', '다시 열어도 기록 유지');
  // 공개 코드에 아이 실명이 없는지
  const src = scripts.map(s => fs.readFileSync(path.join(root, s), 'utf8')).join('');
  ok(!/로희|로아/.test(src.replace(/rohee/gi, '')), '코드에 아이 이름 없음');
  ok(errors.length === 0, '콘솔 오류 없음 ' + errors.join(' | '));
  console.log('모두 통과');
})().catch(e => { console.error('✗', e.message, errors); process.exit(1); });
