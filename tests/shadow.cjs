// 탐구 1 그림자 놀이 시험: 불 켜기 전엔 그림자·결과 없음, 결과가 쌓임, 가까울수록 그림자 큼
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<link[^>]+fonts[^>]*>/g, '');
html = html.replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (m, s) => '<script>' + fs.readFileSync(path.join(root, s), 'utf8') + '\n</script>');
const errors = []; const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(String(e.message || e)));
const w = new JSDOM(html, { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc }).window;
// jsdom 에 없는 SVG 좌표 함수 흉내 (화면 좌표 = SVG 좌표로 둠)
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
w.SVGElement.prototype.getScreenCTM = function () { return { inverse() { return {}; } }; };
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const ok = (c, m) => { if (!c) throw new Error('실패: ' + m); console.log('  ✓ ' + m); };
const ev = (el, type, x = 0) => el.dispatchEvent(new w.MouseEvent(type, { bubbles: true, clientX: x }));
(async () => {
  await new Promise(r => setTimeout(r, 50));
  w.eval("Store.addProfile('첫째'); Store.S.active = Store.S.profiles[0].id; Store.S.checked = {'light-straight': 1}; Store.save(); App.go('a/shadow'); App.route()");
  ok($('[data-step="hook"]') && $('.art svg'), '궁금증 그림');
  $('[data-go]').click(); $('[data-c="small"]').click(); $('[data-go]').click();
  ok($('[data-step="lab"]'), '실험 화면');
  const darkStar = () => $$('#shScene polygon').filter(p => p.getAttribute('fill') === '#2b2a33').length;
  ok(darkStar() === 0 && w.document.querySelectorAll('#labResults .result').length === 0, '불 켜기 전: 그림자도 결과도 없음');
  $('[data-lab-act]').click();
  ok(darkStar() === 1 && w.document.querySelectorAll('#labResults .result').length === 1, '불 켜면 그림자와 결과 1개');
  ok($('[data-go]').disabled, '한 자리만 해서는 아직 못 넘어감');
  ev($$('.slot')[1], 'pointerup'); ok(darkStar() === 0, '자리를 옮기면 불이 꺼짐');
  $('[data-lab-act]').click(); ok($('[data-go]').disabled && w.document.querySelectorAll('#labResults .result').length === 2, '붙어 있는 두 자리만으로는 부족');
  ev($$('.slot')[3], 'pointerup'); $('[data-lab-act]').click();
  ok(!$('[data-go]').disabled && w.document.querySelectorAll('#labResults .result').length === 3, '멀리·가까이 해 보면 열림, 결과 3개 쌓임');
  $('[data-lab-act]').click(); $('[data-lab-act]').click();
  ok(w.document.querySelectorAll('#labResults .result').length === 3, '같은 자리 다시 켜도 결과는 늘지 않음');
  const cells = $$('#labResults .rt').map(e => +e.textContent.match(/(\d+)칸/)[1]);
  ok(cells[0] < cells[1] && cells[1] < cells[2], '손전등이 가까울수록 그림자 칸 수가 큼: ' + cells.join(' < '));
  ev($('.lamp'), 'pointerdown', 0); ev(w, 'pointermove', 340); ev(w, 'pointerup', 340);
  ok($('#labMsg').textContent.includes('3번'), '끌어서 가장 가까운 자리(3번)로');
  { const m = w.document.getElementById('app').innerHTML.match(/[^]{0,80}(NaN|undefined)[^]{0,40}/); ok(!m, '그림 좌표에 NaN 없음 ' + (m ? m[0] : '')); }
  $('[data-go]').click();
  ok($('[data-step="compare"]') && $$('.compare .card')[1].textContent.includes('커져요'), '비교: 실험 결과는 커져요');
  ok(errors.length === 0, '콘솔 오류 없음 ' + errors.join(' | '));
  console.log('그림자 놀이 통과');
})().catch(e => { console.error('✗', e.message, errors); process.exit(1); });
