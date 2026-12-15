/**
 * Original flat illustrations for the demo activities. One visual language:
 * 800x600, a warm wall, a single clear subject, ink outlines, one teal accent.
 * No stock photos, no text inside the pictures (text lives beside them, where it can be read aloud).
 */
const INK = '#1F2430';
const TEAL = '#1F7A72';
const SUN = '#F4C95D';
const SKIN = '#D9A07A';
const BREAD = '#E9C38B';
const CRUST = '#B9803F';
const TOAST = '#C98A3E';
const METAL = '#C9D3D6';
const st = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

function scene(body: string, wall = '#F3E9DA', floor = '#E2CFB3'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img">
<rect width="800" height="600" fill="${wall}"/>
<circle cx="680" cy="110" r="150" fill="#fff" opacity=".35"/>
<rect y="450" width="800" height="150" fill="${floor}"/>
<rect y="446" width="800" height="8" fill="${INK}" opacity=".12"/>
${body}
</svg>`;
}

const hand = (x: number, y: number, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-38" y="-30" width="76" height="70" rx="30" fill="${SKIN}" ${st}/><rect x="-62" y="-14" width="36" height="22" rx="11" fill="${SKIN}" ${st}/><rect x="-26" y="34" width="52" height="70" fill="${SKIN}" ${st}/></g>`;

const slice = (x: number, y: number, s = 1, fill = BREAD) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 120 V-10 A44 44 0 0 1 -40 -82 A56 56 0 0 1 40 -82 A44 44 0 0 1 70 -10 V120 Z" fill="${fill}" stroke="${CRUST}" stroke-width="12" stroke-linejoin="round"/><path d="M-70 120 V-10 A44 44 0 0 1 -40 -82 A56 56 0 0 1 40 -82 A44 44 0 0 1 70 -10 V120 Z" fill="none" ${st}/></g>`;

const toaster = (lever: 'up' | 'down', glow = false, bread = false) => `
<g>
  ${bread ? `<g clip-path="url(#slot)">${slice(400, 250, 0.9)}</g>` : ''}
  <rect x="250" y="250" width="300" height="200" rx="56" fill="${METAL}" ${st}/>
  <rect x="300" y="236" width="200" height="28" rx="14" fill="${INK}"/>
  ${glow ? `<rect x="300" y="236" width="200" height="28" rx="14" fill="#F08A3C" opacity=".85"/>` : ''}
  <rect x="270" y="300" width="260" height="10" rx="5" fill="#fff" opacity=".6"/>
  <rect x="546" y="${lever === 'up' ? 290 : 370}" width="44" height="26" rx="10" fill="${TEAL}" ${st}/>
  <rect x="540" y="280" width="10" height="130" rx="5" fill="${INK}" opacity=".5"/>
  <circle cx="300" cy="400" r="14" fill="${INK}" opacity=".3"/>
  <rect x="280" y="446" width="40" height="14" rx="6" fill="${INK}"/><rect x="480" y="446" width="40" height="14" rx="6" fill="${INK}"/>
</g>`;

const counter = `<rect x="0" y="430" width="800" height="24" fill="#C9AE8A" ${st}/>`;

export const art = {
  breadBag: scene(`${counter}
<path d="M250 430 L270 180 Q400 140 530 180 L550 430 Z" fill="#DDEBE8" ${st}/>
<path d="M300 186 Q400 160 500 186" fill="none" stroke="${TEAL}" stroke-width="16" stroke-linecap="round"/>
<rect x="378" y="132" width="44" height="40" rx="10" fill="${SUN}" ${st}/>
${slice(400, 300, 0.95)}
${hand(560, 300, -30)}`),

  breadInToaster: scene(`${counter}
<defs><clipPath id="slot"><rect x="0" y="0" width="800" height="252"/></clipPath></defs>
${toaster('up', false, true)}
<path d="M400 90 V170" stroke="${TEAL}" stroke-width="12" stroke-linecap="round"/>
<path d="M370 140 L400 175 L430 140" fill="none" stroke="${TEAL}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`),

  pushLever: scene(`${counter}
${toaster('down', true)}
${hand(600, 330, 0)}
<path d="M640 260 V300 M622 284 L640 304 L658 284" fill="none" stroke="${TEAL}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`),

  waitToast: scene(`${counter}
${toaster('down', true)}
<g transform="translate(160 150)">
  <circle r="86" fill="#fff" ${st}/>
  <path d="M0 0 V-52 M0 0 L38 22" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M0 -86 A86 86 0 0 1 74 43" fill="none" stroke="${TEAL}" stroke-width="14" stroke-linecap="round"/>
  <circle r="9" fill="${INK}"/>
</g>`),

  butterToast: scene(`${counter}
<ellipse cx="400" cy="420" rx="230" ry="36" fill="#fff" ${st}/>
${slice(400, 300, 0.9, TOAST)}
<path d="M335 250 Q400 228 465 250 Q470 300 430 316 Q380 322 345 300 Z" fill="#FBE7A1" stroke="${INK}" stroke-width="4"/>
<g transform="rotate(-24 560 220)"><rect x="470" y="206" width="170" height="26" rx="13" fill="${METAL}" ${st}/><rect x="630" y="200" width="90" height="38" rx="14" fill="${TEAL}" ${st}/></g>`),

  weather: scene(`
<rect x="200" y="70" width="400" height="330" rx="24" fill="#BFE0EA" ${st}/>
<circle cx="300" cy="170" r="46" fill="${SUN}" ${st}/>
<path d="M380 230 a50 50 0 0 1 90 -30 a44 44 0 0 1 80 26 a36 36 0 0 1 -6 72 H392 a36 36 0 0 1 -12 -68Z" fill="#fff" ${st}/>
<path d="M400 236 V400 M200 236 H600" stroke="${INK}" stroke-width="10"/>
<rect x="180" y="398" width="440" height="24" rx="8" fill="#C9AE8A" ${st}/>`, '#E8DCC8'),

  shoes: scene(`
<g transform="translate(250 380)"><path d="M-110 50 V-30 Q-110 -60 -80 -60 H-20 Q0 -20 60 -10 Q120 0 120 40 V50 Z" fill="${TEAL}" ${st}/><rect x="-118" y="44" width="246" height="26" rx="12" fill="#fff" ${st}/><path d="M-60 -40 L-10 -24 M-66 -16 L-4 0" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
<g transform="translate(550 380)"><path d="M-110 50 V-30 Q-110 -60 -80 -60 H-20 Q0 -20 60 -10 Q120 0 120 40 V50 Z" fill="${TEAL}" ${st}/><rect x="-118" y="44" width="246" height="26" rx="12" fill="#fff" ${st}/><path d="M-60 -40 L-10 -24 M-66 -16 L-4 0" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>`),

  jacket: scene(`
<rect x="380" y="40" width="40" height="40" rx="12" fill="${INK}"/>
<path d="M400 80 L300 130 H500 Z" fill="none" ${st}/>
<path d="M300 130 Q250 140 230 200 L190 420 H270 L285 250 L300 440 H500 L515 250 L530 420 H610 L570 200 Q550 140 500 130 L440 160 H360 Z" fill="#E07A5F" ${st}/>
<path d="M400 160 V440" stroke="${INK}" stroke-width="6"/>
<circle cx="380" cy="230" r="8" fill="${INK}"/><circle cx="380" cy="300" r="8" fill="${INK}"/><circle cx="380" cy="370" r="8" fill="${INK}"/>
<rect x="320" y="330" width="56" height="44" rx="8" fill="none" ${st}/>`),

  wallet: scene(`${counter}
<rect x="210" y="250" width="280" height="190" rx="28" fill="#6C4F3D" ${st}/>
<rect x="360" y="300" width="160" height="90" rx="20" fill="#86644E" ${st}/><circle cx="470" cy="345" r="12" fill="${SUN}" ${st}/>
<g transform="rotate(-10 600 300)"><rect x="500" y="230" width="210" height="140" rx="20" fill="${TEAL}" ${st}/><rect x="526" y="262" width="60" height="44" rx="8" fill="${SUN}"/><rect x="526" y="326" width="140" height="14" rx="7" fill="#fff" opacity=".8"/></g>`),

  keys: scene(`
<rect x="300" y="110" width="200" height="30" rx="10" fill="#C9AE8A" ${st}/>
<circle cx="340" cy="170" r="12" fill="${INK}"/><circle cx="460" cy="170" r="12" fill="${INK}"/>
<path d="M340 170 V230" stroke="${INK}" stroke-width="6"/>
<circle cx="340" cy="260" r="34" fill="none" stroke="${INK}" stroke-width="10"/>
<g transform="translate(340 300) rotate(10)"><circle r="40" fill="${SUN}" ${st}/><circle r="12" fill="#F3E9DA" ${st}/><rect x="-12" y="36" width="24" height="120" rx="8" fill="${SUN}" ${st}/><rect x="10" y="110" width="26" height="14" fill="${SUN}" ${st}/><rect x="10" y="134" width="20" height="14" fill="${SUN}" ${st}/></g>
<path d="M460 170 V210" stroke="${INK}" stroke-width="6" opacity=".35"/>
${hand(540, 330, -20)}`),

  busStop: scene(`
<rect x="120" y="120" width="16" height="330" fill="${INK}"/>
<rect x="76" y="90" width="104" height="80" rx="18" fill="${TEAL}" ${st}/>
<rect x="100" y="112" width="56" height="36" rx="8" fill="#fff"/>
<g transform="translate(300 250)"><rect width="420" height="190" rx="36" fill="${SUN}" ${st}/>
<rect x="30" y="28" width="90" height="70" rx="14" fill="#BFE0EA" ${st}/><rect x="140" y="28" width="90" height="70" rx="14" fill="#BFE0EA" ${st}/><rect x="250" y="28" width="90" height="70" rx="14" fill="#BFE0EA" ${st}/>
<rect x="356" y="28" width="44" height="130" rx="10" fill="#BFE0EA" ${st}/>
<circle cx="90" cy="196" r="34" fill="${INK}"/><circle cx="320" cy="196" r="34" fill="${INK}"/><circle cx="90" cy="196" r="12" fill="${METAL}"/><circle cx="320" cy="196" r="12" fill="${METAL}"/></g>`, '#DDEBE8', '#C9CFC6'),

  lockDoor: scene(`
<rect x="250" y="60" width="300" height="390" rx="14" fill="${TEAL}" ${st}/>
<rect x="290" y="100" width="220" height="140" rx="10" fill="none" stroke="#fff" stroke-width="6" opacity=".5"/>
<rect x="290" y="270" width="220" height="140" rx="10" fill="none" stroke="#fff" stroke-width="6" opacity=".5"/>
<circle cx="500" cy="270" r="22" fill="${SUN}" ${st}/>
<rect x="488" y="300" width="24" height="36" rx="6" fill="${INK}"/>
<g transform="translate(640 210)"><rect x="-38" y="-30" width="64" height="64" rx="16" fill="${METAL}" ${st}/><path d="M-26 -30 V-58 A20 20 0 0 1 14 -58 V-30" fill="none" ${st}/></g>`),

  binBag: scene(`
<rect x="250" y="210" width="300" height="240" rx="20" fill="#9AA5A8" ${st}/>
<rect x="230" y="190" width="340" height="40" rx="14" fill="#7F8A8D" ${st}/>
<path d="M330 120 Q400 70 470 120 L500 240 H300 Z" fill="#3D4452" ${st}/>
<path d="M380 100 L400 70 L420 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
${hand(560, 160, -40)}`),

  tieBag: scene(`
<path d="M260 440 Q240 250 340 210 L400 180 L460 210 Q560 250 540 440 Z" fill="#3D4452" ${st}/>
<path d="M360 190 Q330 120 380 110 M440 190 Q470 120 420 110" fill="none" stroke="#3D4452" stroke-width="22" stroke-linecap="round"/>
<path d="M360 190 Q330 120 380 110 M440 190 Q470 120 420 110" fill="none" ${st}/>
<circle cx="400" cy="185" r="20" fill="${SUN}" ${st}/>
<path d="M300 320 Q400 300 500 320" fill="none" stroke="#fff" stroke-width="5" opacity=".35"/>`),

  blueBin: scene(`
<rect x="230" y="200" width="250" height="250" rx="18" fill="#2F6FB0" ${st}/>
<rect x="214" y="168" width="282" height="44" rx="14" fill="#245A90" ${st}/>
<path d="M330 300 l30 -50 l30 50 M320 330 h80 M355 305 l-25 25 M365 305 l25 25" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="270" cy="450" r="18" fill="${INK}"/><circle cx="440" cy="450" r="18" fill="${INK}"/>
<path d="M560 440 Q540 300 600 270 L630 250 L660 270 Q720 300 700 440 Z" fill="#3D4452" ${st}/>
<circle cx="630" cy="252" r="14" fill="${SUN}" ${st}/>`, '#DDEBE8', '#C9CFC6'),

  newBag: scene(`
<rect x="250" y="210" width="300" height="240" rx="20" fill="#9AA5A8" ${st}/>
<path d="M240 200 Q400 260 560 200 L540 250 Q400 290 260 250 Z" fill="#5B6578" ${st}/>
<rect x="230" y="190" width="340" height="30" rx="12" fill="#7F8A8D" ${st}/>
<g transform="translate(400 110)"><rect x="-80" y="-50" width="160" height="100" rx="16" fill="#5B6578" ${st}/><rect x="-60" y="-24" width="120" height="14" rx="7" fill="#fff" opacity=".5"/></g>
<path d="M400 168 V196" stroke="${TEAL}" stroke-width="10" stroke-linecap="round"/>`),
} as const;

export type ArtKey = keyof typeof art;

/** Covers reuse the most recognisable step picture. */
export const svgBlob = (svg: string) => new Blob([svg], { type: 'image/svg+xml' });
