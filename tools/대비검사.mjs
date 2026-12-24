/* 팔레트 명도대비 검사 — CLAUDE.md 디자인 규칙("감으로 고르지 않는다")을 자동으로 확인한다.
   실행: node tools/대비검사.mjs
   assets/styles.css 의 :root 변수를 그대로 읽으므로, 색을 바꾸면 여기만 돌려보면 된다.
   기준: 본문·칩 등 작은 글씨 4.5 이상 / 통계 카드(26px) 같은 큰 글씨 3 이상 (WCAG AA). */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/styles.css', import.meta.url), 'utf8');
const V = {};
for (const m of css.matchAll(/^\s+(--[a-z0-9-]+):\s*(#[0-9a-f]{6});/gmi)) V[m[1]] = m[2];

const hex = h => h.replace('#', '').match(/../g).map(x => parseInt(x, 16));
const 상대휘도 = h => hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
  .reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * v, 0);
const 대비 = (a, b) => { const [x, y] = [상대휘도(a), 상대휘도(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/* [이름, 글씨색, 배경색, 최소대비] — 색 이름은 :root 변수명 또는 #hex */
const 항목 = [
  ['본문 글씨 / 카드', '--text', '--panel', 4.5],
  ['본문 글씨 / 바탕', '--text', '--bg', 4.5],
  ['보조 글씨 / 카드', '--muted', '--panel', 4.5],
  ['보조 글씨 / 바탕', '--muted', '--bg', 4.5],
  ['보조 글씨 / 표헤더', '--muted', '--panel2', 4.5],
  ['보조 글씨 / 행hover', '--muted', '--hover', 4.5],
  ['강조 글씨 / 카드', '--accent', '--panel', 4.5],
  ['강조 글씨 / 바탕', '--accent', '--bg', 4.5],
  ['강조 글씨 / 표헤더', '--accent', '--panel2', 4.5],
  ['강조 글씨 / 연한채움', '--accent', '--accent-soft', 4.5],
  ['강조버튼 흰글씨', '--accent', '#ffffff', 4.5],
  ['강조버튼 눌림 흰글씨', '--accent-2', '#ffffff', 4.5],
  ['네이버웍스 흰글씨', '--nw', '#ffffff', 4.5],
  ['네이버웍스 hover 흰글씨', '--nw-2', '#ffffff', 4.5],
  ['통계 판매점(26px)', '--sales', '--panel', 3],
  ['통계 협력점(26px)', '--partner', '--panel', 3],
  ['통계 자점(26px)', '--own', '--panel', 3],
  ['통계 계약완료(26px)', '--green', '--panel', 3],
  ['통계 주황(26px)', '--amber', '--panel', 3],
  ['칩 협력점', '--ink-accent', '--accent-bg', 4.5],
  ['칩 판매점', '--ink-sales', '--sales-bg', 4.5],
  ['칩 자점·인센', '--ink-own', '--own-bg', 4.5],
  ['칩 초록(O·활성·신규)', '--ink-green', '--green-bg', 4.5],
  ['칩 빨강(X)', '--ink-red', '--red-bg', 4.5],
  ['칩 주황(?·보류·경고)', '--ink-amber', '--amber-bg', 4.5],
  ['칩 회색(휴면·기타)', '--ink-muted', '--gray-bg', 4.5],
  ['표 Y 글씨', '--ink-green', '--panel', 4.5],
  ['표 N 글씨', '--muted', '--panel', 4.5],
];

let 미달 = 0;
for (const [이름, a, b, 최소] of 항목) {
  const 글씨 = V[a] ?? a, 배경 = V[b] ?? b;
  if (!글씨.startsWith('#') || !배경.startsWith('#')) {
    console.log('  ??  ' + 이름.padEnd(24) + '  변수를 찾지 못함: ' + (V[a] ? b : a));
    미달++; continue;
  }
  const r = 대비(글씨, 배경), 통과 = r >= 최소;
  if (!통과) 미달++;
  console.log((통과 ? '  OK  ' : '  !!  ') + 이름.padEnd(24) + r.toFixed(2).padStart(6) + '   (최소 ' + 최소 + ')  ' + 글씨 + ' / ' + 배경);
}
console.log(미달 ? '\n>> ' + 미달 + '건 미달 — 색을 더 진하게 조정할 것' : '\n>> 전부 통과 (' + 항목.length + '건)');
process.exit(미달 ? 1 : 0);
