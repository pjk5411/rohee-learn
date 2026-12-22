/* 공통 도구: 화면 요소, 소리, 읽어 주기, 녹음, 부모 확인 문제 */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const DAY = 86400000;
const today0 = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

let toastT;
function toast(msg, ms = 2200) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------- 읽어 주기 (브라우저 내장, 무료) ---------- */
const Voice = {
  list: [], on: true,
  load() { try { this.list = speechSynthesis.getVoices(); } catch (e) { } },
  say(text, { force = false } = {}) {
    if (!('speechSynthesis' in window)) return;
    if (!this.on && !force) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(josaFix(String(text)).replace(/[^\p{L}\p{N}\s.,!?~'"()·:-]/gu, ' '));
      u.lang = 'ko-KR'; u.rate = 0.95; u.pitch = 1.1;
      const v = this.list.find(v => v.lang === 'ko-KR') || this.list.find(v => (v.lang || '').startsWith('ko'));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { }
  },
  stop() { try { speechSynthesis.cancel(); } catch (e) { } },
};
if ('speechSynthesis' in window) { Voice.load(); speechSynthesis.onvoiceschanged = () => Voice.load(); }
/* 받침에 따라 을(를)·은(는)·이(가)·과(와)·(으)로 고르기 */
function josaFix(s) {
  return s.replace(/([가-힣A-Za-z0-9])(을\(를\)|은\(는\)|이\(가\)|과\(와\)|\(으\)로)/g, (m, c, j) => {
    const k = c.charCodeAt(0); let b = 0;
    if (k >= 0xAC00 && k <= 0xD7A3) b = (k - 0xAC00) % 28; else if (/[013678]/.test(c)) b = 1;
    const has = b > 0;
    if (j === '을(를)') return c + (has ? '을' : '를');
    if (j === '은(는)') return c + (has ? '은' : '는');
    if (j === '이(가)') return c + (has ? '이' : '가');
    if (j === '과(와)') return c + (has ? '과' : '와');
    return c + (has && b !== 8 ? '으로' : '로');
  });
}

/* ---------- 효과음 (Web Audio, 파일 없음) ---------- */
const Sfx = {
  ctx: null, on: true,
  tone(freqs, dur = .12, type = 'sine', gap = .09, vol = .14) {
    if (!this.on) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = this.ctx.currentTime;
      freqs.forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type; o.frequency.value = f; o.connect(g); g.connect(this.ctx.destination);
        const s = t0 + i * gap; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
        o.start(s); o.stop(s + dur + .02);
      });
    } catch (e) { }
  },
  tap() { this.tone([660], .07, 'triangle'); },
  ok() { this.tone([523, 659, 784], .16, 'triangle'); },
  hmm() { this.tone([392, 330], .16, 'sine'); },
  star() { this.tone([784, 988, 1175, 1568], .2, 'triangle', .08); },
};

/* ---------- 녹음 (아이 설명을 목소리로 남기기) ---------- */
const Rec = {
  ok: !!(navigator.mediaDevices && window.MediaRecorder),
  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = []; const t0 = Date.now();
    mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
    mr.start();
    return {
      stop: () => new Promise(res => {
        mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res({ blob: new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), ms: Date.now() - t0 }); };
        try { mr.stop(); } catch (e) { stream.getTracks().forEach(t => t.stop()); res(null); }
      }),
    };
  },
};

/* ---------- 부모 확인: 중학교 물리 문제 (놀이섬과 같은 방식) ---------- */
function physicsQ() {
  const P = [
    () => { const v = pick([2, 3, 4, 5, 6, 8, 12, 15]), t = pick([4, 5, 8, 10, 20]); return [`${v * t} m를 ${t}초 동안 일정한 빠르기로 달렸어요. 속력은? (m/s)`, v]; },
    () => { const d = pick([2, 2.5, 3, 4, 8]), V = pick([10, 20, 25, 40]); return [`질량 ${+(d * V).toFixed(1)} g, 부피 ${V} cm³인 물체의 밀도는? (g/cm³)`, d]; },
    () => { const I = pick([0.5, 1, 1.5, 2, 3]), R = pick([4, 6, 10, 12, 20]); return [`저항 ${R} Ω에 전압 ${+(I * R).toFixed(1)} V를 걸면 흐르는 전류는? (A)`, I]; },
    () => { const f = pick([2, 4, 5, 10, 20]), l = pick([0.5, 1.5, 2, 3, 4]); return [`진동수 ${f} Hz, 파장 ${l} m인 파동의 속력은? (m/s)`, +(f * l).toFixed(2)]; },
    () => { const m = pick([2, 4, 5, 10]), v = pick([2, 3, 4, 6]); return [`질량 ${m} kg 물체가 ${v} m/s로 움직여요. 운동 에너지는? (J)`, m * v * v / 2]; },
    () => { const F = pick([20, 40, 60, 100]), A = pick([0.02, 0.05, 0.1, 0.2]); return [`${F} N의 힘이 ${A} m² 넓이에 수직으로 작용해요. 압력은? (Pa)`, +(F / A).toFixed(1)]; },
  ];
  return pick(P)();
}
const fmtDate = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
const fmtTime = t => { const d = new Date(t); return `${fmtDate(t)} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
