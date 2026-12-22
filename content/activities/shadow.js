/* 탐구 1: 그림자 놀이 — 빛은 곧게 나아가요 (L0)
   과학 근거: 점광원에서 빛이 곧게 나아가면 그림자 크기 = 물체 크기 × (광원~벽 거리) ÷ (광원~물체 거리).
   손전등을 물체에 가까이 → 비율이 커져 그림자가 커짐. 물체를 벽 쪽으로 → 비율이 작아져 그림자가 작아짐.
   그림 약속: 옆에서 본 그림에서 종이 별은 원래 손전등을 마주 보지만, 모양이 보이도록 살짝 돌려 그렸어요.
   빛줄기는 별 꼭대기·바닥 끝을 지나 벽까지 곧게 이어지게 그려서 그림자 높이와 정확히 맞춰요. */
'use strict';
(() => {
  const FLOOR = 470, CY = 250, STAR_X = 500, WALL_X = 700, R = 40, CELL = 25, VW = 1080;
  const SLOTS = [110, 225, 330, 415];             // 손전등 렌즈 자리 (왼쪽부터 ①②③④)
  const LENS = 46;                               // 손전등 몸통 왼끝→렌즈 거리
  const RB = R * Math.cos(Math.PI / 5);             // 별 아래 꼭짓점 높이 (중심 아래 0.81R)
  const shadowR = x => R * (WALL_X - x) / (STAR_X - x);
  const cells = x => Math.round(shadowR(x) * (1 + Math.cos(Math.PI / 5)) / CELL);   // 별 꼭대기~아래 꼭짓점

  const starPts = (cx, cy, r, sx = 1) => {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      p.push(`${(cx + rr * Math.cos(a) * sx).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return p.join(' ');
  };

  /* 손전등: 렌즈가 (x, CY) 에 오도록 */
  const flashlight = (x, on) => `
    <g class="lamp" transform="translate(${x - LENS} ${CY})">
      <rect x="-4" y="36" width="10" height="${FLOOR - CY - 36}" fill="#9a8f7a"/>
      <rect x="-30" y="${FLOOR - CY - 8}" width="62" height="10" rx="5" fill="#7d725f"/>
      <rect x="-52" y="-13" width="70" height="26" rx="10" fill="#3b8fe0" stroke="#1f5c9c" stroke-width="3"/>
      <rect x="-30" y="-19" width="16" height="7" rx="3" fill="${on ? '#ffb020' : '#c4d6ea'}" stroke="#1f5c9c" stroke-width="2"/>
      <path d="M18 -13 L42 -24 L46 -24 L46 24 L42 24 L18 13 Z" fill="#5aa6f0" stroke="#1f5c9c" stroke-width="3" stroke-linejoin="round"/>
      <rect x="43" y="-22" width="6" height="44" rx="2" fill="${on ? '#fff3b0' : '#e6eef7'}" stroke="#1f5c9c" stroke-width="2"/>
    </g>`;

  /* 옆에서 본 장면 + 벽을 앞에서 본 판 */
  function scene(lampX, on, opts = {}) {
    const sr = shadowR(lampX), top = CY - sr, bot = CY + sr * RB / R;
    const k = (WALL_X - lampX) / (STAR_X - lampX);
    const cone = 0.62;                                   // 손전등 빛이 퍼지는 정도(벽 끝까지 덮음)
    const cTop = Math.max(60, CY - cone * (WALL_X - lampX)), cBot = Math.min(FLOOR, CY + cone * (WALL_X - lampX));
    // 앞에서 본 판: 판 중심 (825, CY), 1칸 = CELL
    const fx = 905, fw = 280, fTop = 60, fBot = 440;
    const litR = cone * (WALL_X - lampX);
    const grid = [];
    for (let y = fTop + 10; y <= fBot; y += CELL) grid.push(`<line x1="${fx - fw / 2}" y1="${y}" x2="${fx + fw / 2}" y2="${y}"/>`);
    for (let x = fx - fw / 2 + 15; x <= fx + fw / 2; x += CELL) grid.push(`<line x1="${x}" y1="${fTop}" x2="${x}" y2="${fBot}"/>`);
    return `<svg viewBox="0 0 ${VW} 520" role="img" aria-label="손전등, 종이 별, 벽">
      <defs>
        <clipPath id="faceClip${opts.id || ''}"><rect x="${fx - fw / 2}" y="${fTop}" width="${fw}" height="${fBot - fTop}" rx="10"/></clipPath>
        <linearGradient id="beam${opts.id || ''}" x1="0" x2="1"><stop offset="0" stop-color="#ffe680" stop-opacity=".85"/><stop offset="1" stop-color="#ffe680" stop-opacity=".45"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="${VW}" height="520" fill="${on ? '#3b3550' : '#4a4560'}"/>
      <rect x="0" y="${FLOOR}" width="${WALL_X + 30}" height="${520 - FLOOR}" fill="#6b5a46"/>
      ${on ? `
        <polygon points="${lampX},${CY} ${STAR_X},${CY - R} ${STAR_X},${CY + RB}" fill="url(#beam${opts.id || ''})"/>
        <polygon points="${lampX},${CY} ${WALL_X},${cTop} ${WALL_X},${top} ${STAR_X},${CY - R}" fill="url(#beam${opts.id || ''})"/>
        <polygon points="${lampX},${CY} ${STAR_X},${CY + RB} ${WALL_X},${bot} ${WALL_X},${cBot}" fill="url(#beam${opts.id || ''})"/>
        <line x1="${lampX}" y1="${CY}" x2="${WALL_X}" y2="${top}" stroke="#fff6c2" stroke-width="3" stroke-dasharray="10 8"/>
        <line x1="${lampX}" y1="${CY}" x2="${WALL_X}" y2="${bot}" stroke="#fff6c2" stroke-width="3" stroke-dasharray="10 8"/>` : ''}
      <!-- 벽 (옆에서) -->
      <rect x="${WALL_X}" y="40" width="22" height="${FLOOR - 40}" fill="${on ? '#e9e2d0' : '#8f8aa0'}"/>
      ${on ? `<rect x="${WALL_X}" y="${Math.max(40, cTop)}" width="22" height="${cBot - Math.max(40, cTop)}" fill="#fff3b8"/>
              <rect x="${WALL_X}" y="${top}" width="22" height="${bot - top}" fill="#2b2a33"/>` : ''}
      <!-- 별 인형 -->
      <rect x="${STAR_X - 3}" y="${CY + R * 0.6}" width="6" height="${FLOOR - CY - R * 0.6}" fill="#c9a26b"/>
      <ellipse cx="${STAR_X}" cy="${FLOOR}" rx="30" ry="7" fill="#8a6a45"/>
      <polygon points="${starPts(STAR_X, CY, R, 0.62)}" fill="#ffc83d" stroke="#c98400" stroke-width="3" stroke-linejoin="round"/>
      <!-- 손전등 자리 -->
      ${SLOTS.map((s, i) => `<g class="slot" data-slot="${i}"><circle cx="${s - LENS + 1}" cy="${FLOOR + 26}" r="18" fill="${Math.abs(s - lampX) < 1 ? '#ffb020' : '#fff'}" stroke="#c9b48f" stroke-width="3"/><text x="${s - LENS + 1}" y="${FLOOR + 33}" text-anchor="middle" font-size="20" fill="#3a2a00">${i + 1}</text></g>`).join('')}
      ${flashlight(lampX, on)}
      <!-- 벽을 앞에서 보면 -->
      <path d="M${WALL_X + 30} ${CY} H${fx - fw / 2 - 8}" stroke="#bdb6cf" stroke-width="3" stroke-dasharray="6 8"/>
      <g clip-path="url(#faceClip${opts.id || ''})">
        <rect x="${fx - fw / 2}" y="${fTop}" width="${fw}" height="${fBot - fTop}" fill="${on ? '#e9e2d0' : '#8f8aa0'}"/>
        ${on ? `<circle cx="${fx}" cy="${CY}" r="${litR}" fill="#fff3b8"/>` : ''}
        <g stroke="${on ? '#d8cfb8' : '#7f7a90'}" stroke-width="1.5">${grid.join('')}</g>
        ${on ? `<polygon points="${starPts(fx, CY, sr)}" fill="#2b2a33"/><rect x="${fx - 3 * k}" y="${CY + sr * 0.6}" width="${6 * k}" height="${fBot}" fill="#2b2a33"/>` : ''}
      </g>
      <rect x="${fx - fw / 2}" y="${fTop}" width="${fw}" height="${fBot - fTop}" rx="10" fill="none" stroke="#d9cfc0" stroke-width="4"/>
      <text x="${fx}" y="${fBot + 44}" text-anchor="middle" font-size="26" fill="#f3eee2">벽을 앞에서 보면</text>
    </svg>`;
  }

  /* 결과 카드용 작은 그림: 앞에서 본 벽과 그림자 */
  const mini = (lampX) => {
    const k = 0.42, sr = shadowR(lampX) * k, c = CELL * k, lines = [];
    for (let y = 8 + c; y < 152; y += c) lines.push(`<line x1="6" y1="${y.toFixed(1)}" x2="194" y2="${y.toFixed(1)}"/>`);
    for (let x = 6 + c; x < 194; x += c) lines.push(`<line x1="${x.toFixed(1)}" y1="6" x2="${x.toFixed(1)}" y2="154"/>`);
    return `<svg viewBox="0 0 200 160" style="width:min(200px,100%);height:auto;display:block">
      <rect x="4" y="4" width="192" height="152" rx="10" fill="#fff3b8" stroke="#d9cfc0" stroke-width="3"/>
      <g stroke="#e3d6b0" stroke-width="1">${lines.join('')}</g>
      <polygon points="${starPts(100, 80, sr)}" fill="#2b2a33"/></svg>`;
  };

  /* 예상 보기 그림 (정답 단서 없음): 바깥으로·안으로 화살표, 그대로는 점선 테두리 */
  const arrow = (x1, y1, x2, y2, c) => {
    const a = Math.atan2(y2 - y1, x2 - x1), L = 13, W = 0.55;
    const p1 = `${x2 - L * Math.cos(a - W)},${y2 - L * Math.sin(a - W)}`, p2 = `${x2 - L * Math.cos(a + W)},${y2 - L * Math.sin(a + W)}`;
    return `<line x1="${x1}" y1="${y1}" x2="${x2 - 6 * Math.cos(a)}" y2="${y2 - 6 * Math.sin(a)}" stroke="${c}" stroke-width="6" stroke-linecap="round"/><polygon points="${x2},${y2} ${p1} ${p2}" fill="${c}"/>`;
  };
  const arrowArt = kind => {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    let deco = '';
    if (kind === 'big') deco = corners.map(([dx, dy]) => arrow(100 + 34 * dx, 60 + 22 * dy, 100 + 58 * dx, 60 + 42 * dy, '#e8577a')).join('');
    if (kind === 'small') deco = corners.map(([dx, dy]) => arrow(100 + 58 * dx, 60 + 42 * dy, 100 + 36 * dx, 60 + 24 * dy, '#3b8fe0')).join('');
    if (kind === 'same') deco = `<polygon points="${starPts(100, 60, 34)}" fill="none" stroke="#2fa36b" stroke-width="4" stroke-dasharray="7 6" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 200 120"><rect x="30" y="6" width="140" height="108" rx="10" fill="#e9e2d0" stroke="#d9cfc0" stroke-width="3"/>
      <polygon points="${starPts(100, 60, kind === 'same' ? 34 : 24)}" fill="#2b2a33"/>${deco}</svg>`;
  };

  /* 새 상황 그림: 불은 끈 채로, 별 인형을 벽 쪽으로 옮기는 화살표만 (그림자 크기 단서 없음) */
  const movedArt = () => scene(SLOTS[1], false, { id: 't' }).replace('</svg>', `
      <g opacity=".9"><path d="M${STAR_X - 10} ${CY - 70} H${WALL_X - 40}" stroke="#ffb020" stroke-width="10" stroke-linecap="round"/>
      <polygon points="${WALL_X - 20},${CY - 70} ${WALL_X - 48},${CY - 88} ${WALL_X - 48},${CY - 52}" fill="#ffb020"/>
      <polygon points="${starPts(WALL_X - 60, CY, R, 0.62)}" fill="none" stroke="#ffc83d" stroke-width="3" stroke-dasharray="6 6"/></g></svg>`);

  registerActivity({
    id: 'shadow', concept: 'light-straight', title: '그림자 놀이', tags: ['그림자', '빛', '손전등', '어두'],
    hook: {
      q: '벽에 생긴 그림자, 크기를 바꿀 수 있을까요?',
      sub: '손전등과 종이 별 인형으로 그림자를 만들었어요.',
      art: () => scene(SLOTS[1], true, { id: 'h' }),
    },
    predict: {
      q: '손전등을 별 인형 쪽으로 가까이 가져가면 벽의 그림자는 어떻게 될까요?',
      answer: 'big',
      choices: [
        { id: 'big', label: '커져요', art: () => arrowArt('big') },
        { id: 'small', label: '작아져요', art: () => arrowArt('small') },
        { id: 'same', label: '그대로예요', art: () => arrowArt('same') },
      ],
    },
    lab: {
      q: '손전등을 옮기고 불을 켜 봐요',
      how: '손전등 자리를 고르고 불 켜기를 눌러요. 가까이도, 멀리도 해 봐요.',
      mount(el, api) {
        let slot = 0, on = false;
        const tried = new Set();
        el.innerHTML = `<div id="shScene"></div>
          <div class="slotbtns"><span class="sub">손전등 자리</span>${SLOTS.map((_, i) => `<button class="slotbtn" data-sb="${i}">${i + 1}</button>`).join('')}</div>`;
        const host = $('#shScene', el);
        $$('[data-sb]', el).forEach(b => b.onclick = () => move(+b.dataset.sb));
        const btn = api.action('불 켜기', () => toggle());
        const msg = { t: '', set textContent(t) { this.t = t; api.msg(t); }, get textContent() { return this.t; } };
        const draw = () => {
          host.innerHTML = scene(SLOTS[slot], on, { id: 'lab' });
          const svg = $('svg', host);
          $$('.slot', svg).forEach(g => { g.style.cursor = 'pointer'; g.addEventListener('pointerup', () => move(+g.dataset.slot)); });
          const lamp = $('.lamp', svg); lamp.style.cursor = 'grab'; lamp.style.touchAction = 'none';
          lamp.addEventListener('pointerdown', e => startDrag(e, svg));
          btn.label(on ? '불 끄기' : '불 켜기');
          $$('[data-sb]', el).forEach(b => b.classList.toggle('on', +b.dataset.sb === slot));
        };
        const move = i => {
          if (i === slot) return;
          slot = i; on = false; Sfx.tap(); draw();
          msg.textContent = `손전등 자리: ${i + 1}번`;
        };
        const startDrag = (e, svg) => {
          e.preventDefault();
          const pt = svg.createSVGPoint();
          const toX = ev => { pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()).x; };
          const near = x => SLOTS.reduce((b, s, i) => Math.abs(s - x) < Math.abs(SLOTS[b] - x) ? i : b, 0);
          if (on) { on = false; draw(); svg = $('svg', host); }
          const lamp = $('.lamp', svg);
          const mv = ev => { const x = Math.max(SLOTS[0], Math.min(SLOTS[3], toX(ev))); lamp.setAttribute('transform', `translate(${x - LENS} ${CY})`); };
          const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); const i = near(toX(ev)); slot = -1; move(i); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up);
        };
        const toggle = () => {
          if (on) { on = false; draw(); return; }
          on = true; draw();
          if (tried.has(slot)) { msg.textContent = '이미 해 본 자리예요. 다른 자리로 옮겨 봐요.'; api.say(msg.textContent); return; }
          tried.add(slot);
          const x = SLOTS[slot];
          api.result({ key: 'slot' + (slot + 1), text: `${slot + 1}번 자리 · 그림자 키 ${cells(x)}칸`, art: mini(x) });
          const t = [...tried];
          if (t.length >= 2 && Math.max(...t) - Math.min(...t) >= 2) { api.ready(); msg.textContent = '쌓인 결과를 비교해 봐요.'; }
          else msg.textContent = t.length === 1 ? '이번엔 다른 자리로 옮겨서 해 봐요.' : '조금 더 멀리 떨어진 자리도 해 봐요.';
          api.say(msg.textContent);
        };
        api.msg('손전등 자리: 1번');
        draw();
      },
    },
    explain: {
      q: '손전등을 별 인형에 가까이 가져가면 왜 그림자가 커질까요?',
      hints: [
        '노란 빛이 손전등에서 벽까지 어떤 모양으로 나아가는지 다시 떠올려 봐요.',
        '손전등이 별에 가까이 있을 때, 별이 손전등 빛을 조금 가릴까요, 많이 가릴까요?',
        '빛은 곧게 나아가요. 손전등이 가까우면 별이 빛을 넓게 가려서, 벽에 빛이 못 가는 자리가 넓어져요.',
      ],
      idea: '빛은 곧게 나아가요. 물체가 빛을 막은 뒤쪽에 빛이 못 가는 자리가 그림자예요. 손전등이 물체에 가까울수록 물체가 빛을 넓게 가려서 그림자가 커져요.',
    },
    transfer: {
      q: '이번엔 손전등은 그대로 두고, 별 인형을 벽 쪽으로 옮겼어요. 그림자는 어떻게 될까요?',
      art: movedArt,
      answer: 'small',
      choices: [
        { id: 'big', label: '커져요', art: () => arrowArt('big') },
        { id: 'small', label: '작아져요', art: () => arrowArt('small') },
        { id: 'same', label: '그대로예요', art: () => arrowArt('same') },
      ],
      hint: '별 인형이 벽 쪽으로 가면 손전등과는 가까워질까요, 멀어질까요? 실험에서 손전등이 멀리 있을 때를 떠올려요.',
      why: '별 인형이 벽 쪽으로 가면 손전등에서는 멀어져요. 빛을 조금만 가려서 그림자가 작아져요.',
    },
    home: {
      q: '집에서 진짜 그림자를 만들어 봐요',
      art: () => scene(SLOTS[2], true, { id: 'home' }),
      steps: [
        '방을 조금 어둡게 하고, 벽 앞에 인형이나 장난감을 세워요.',
        '손전등을 켜고 장난감 쪽으로 천천히 가까이 가져가 봐요.',
        '이번엔 장난감을 벽 쪽으로 옮겨 봐요. 그림자 크기가 어떻게 달라지는지 봐요.',
      ],
      safety: '손전등 빛을 사람 눈에 비추지 않아요.',
    },
    review: {
      q: '손전등을 장난감에서 멀리 떨어뜨리면 벽의 그림자는 어떻게 될까요?',
      answer: 'small',
      choices: [
        { id: 'big', label: '커져요', art: () => arrowArt('big') },
        { id: 'small', label: '작아져요', art: () => arrowArt('small') },
        { id: 'same', label: '그대로예요', art: () => arrowArt('same') },
      ],
      why: '손전등이 멀리 있으면 장난감이 빛을 조금만 가려서 그림자가 작아져요.',
    },
  });
})();
