/* 시험용 탐구 (앱에는 안 실림): 엔진이 처음부터 끝까지 도는지 확인 */
registerActivity({
  id: 'test-shadow', concept: 'light-straight', title: '시험 탐구', tags: ['그림자'],
  hook: { q: '시험 질문?', art: '<svg viewBox="0 0 10 10"></svg>' },
  predict: { q: '어떻게 될까?', answer: 'big', choices: [{ id: 'big', label: '커져요' }, { id: 'small', label: '작아져요' }, { id: 'same', label: '그대로' }] },
  lab: { q: '해 봐요', how: '버튼', mount(el, api) { el.innerHTML = '<button id="t-run">실험</button>'; el.querySelector('#t-run').onclick = () => { api.result({ text: '커졌어요', key: 'near' }); api.ready(); }; } },
  explain: { q: '왜?', hints: ['h1', 'h2', 'h3'], idea: '빛이 곧게' },
  transfer: { q: '새 상황', answer: 'b', hint: '다시', why: '왜냐면', choices: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] },
  home: { q: '집에서', steps: ['하나', '둘'] },
  review: { q: '복습', answer: 'x', why: '이유', choices: [{ id: 'x', label: 'X' }, { id: 'y', label: 'Y' }] },
});
