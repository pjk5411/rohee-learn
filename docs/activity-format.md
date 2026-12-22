# 탐구 하나 쓰는 법

`content/activities/<id>.js` 에 아래처럼 적고 index.html 의 「탐구 활동」 자리에 script 한 줄을 더한다.

```js
registerActivity({
  id: 'shadow', concept: 'light-straight', title: '그림자 놀이', tags: ['그림자', '빛', '손전등'],
  hook:    { q: '궁금증 질문', sub: '덧붙임(선택)', art: () => '<svg …>' },
  predict: { q: '예상 질문', answer: 'big', choices: [{ id, label, art }] },   // 보기 그림·글에 정답 단서 금지
  lab:     { q: '실험 안내', how: '조작 방법', mount(el, api) { … } },        // api.result({text, art, key}), api.ready()
  explain: { q: '왜 그럴까?', hints: ['되묻기', '단서', '부분 설명'], idea: '핵심 생각(말한 뒤에만 보임)' },
  transfer:{ q: '새 상황 질문', answer, choices, hint: '틀렸을 때', why: '맞혔을 때 이유' },
  home:    { q: '집에서 해 보기', steps: ['…'], safety: '안전 안내(선택)' },
  review:  { q: '다시 만나요 질문', answer, choices, why },
});
```

- lab 결과는 실험 버튼을 누른 뒤에만 api.result 로 보낸다. 결과는 엔진이 아래에 쌓는다.
- 핵심 경우를 해 본 뒤 api.ready() 를 부르면 「다 해 봤어요」가 열린다.
- 끌기 조작은 Pointer Events 로, 무대 요소는 touch-action:none.
