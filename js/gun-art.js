// Detailed SVG artwork for the gun shown at the top right of the HUD.

const DEFS = `<defs>
<linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f1f1"/><stop offset=".18" stop-color="#bfc2c6"/><stop offset=".55" stop-color="#7d8186"/><stop offset="1" stop-color="#3c3f43"/></linearGradient>
<linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a6d72"/><stop offset=".3" stop-color="#3a3c40"/><stop offset="1" stop-color="#141517"/></linearGradient>
<linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b06d3c"/><stop offset=".45" stop-color="#7c4421"/><stop offset="1" stop-color="#3e200e"/></linearGradient>
<pattern id="ck" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#26282b"/><path d="M0 0h5v1.2H0zM0 0h1.2v5H0z" fill="#121314"/></pattern>
<pattern id="gr" width="40" height="6" patternUnits="userSpaceOnUse"><path d="M0 3q10-2 20 0t20 0" fill="none" stroke="#2a1405" stroke-opacity=".35" stroke-width="1"/></pattern>
</defs>`;
const O = 'stroke="#0b0b0c" stroke-width="2" stroke-linejoin="round"';

const pistol = `<svg viewBox="0 0 240 132">${DEFS}
<g ${O}>
<path d="M14 24l9-5v24h-9z" fill="url(#bk)"/>
<path d="M122 56h50l17 62a7 7 0 0 1-7 8h-38a7 7 0 0 1-7-6z" fill="url(#bk)"/>
<path d="M131 64h34l13 50h-35z" fill="url(#ck)" stroke-width="1.2"/>
<path d="M30 48h162v12h-56l-8 9H30z" fill="url(#bk)"/>
<path d="M98 60c-2 26 14 29 34 27l-2-6c-16 2-26-1-25-21z" fill="url(#bk)"/>
<path d="M114 62c3 7 5 13 3 19" fill="none" stroke-width="3"/>
<path d="M20 18h176l12 7v23H20z" fill="url(#st)"/>
<path d="M206 30h10v12h-10z" fill="#111"/>
<path d="M92 24h40v12H92z" fill="#1b1c1e"/>
<path d="M188 12h7v7h-7zM26 12h10v7H26z" fill="url(#bk)"/>
</g>
<path d="M22 21h172" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
<g stroke="#2b2d30" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${150 + i * 5} 23v21"/>`).join('')}${[0, 1, 2, 3, 4].map((i) => `<path d="M${30 + i * 5} 23v21"/>`).join('')}</g>
<g fill="#9a9da2" stroke="#111"><circle cx="140" cy="54" r="3"/><circle cx="64" cy="54" r="2.5"/><circle cx="156" cy="110" r="2.5"/></g>
<path d="M44 56h70" stroke="#000" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 4"/>
<text x="56" y="41" font-family="Arial" font-size="9" font-weight="700" fill="#2a2c2f">DD-9 · 9MM</text>
</svg>`;

const rifle = `<svg viewBox="0 0 330 132">${DEFS}
<g ${O}>
<path d="M6 40l66-8 10 3v26l-10 3-62 20c-4 1-7-1-7-5z" fill="url(#wd)"/>
<path d="M6 40l66-8 10 3v26l-10 3-62 20c-4 1-7-1-7-5z" fill="url(#gr)" stroke="none"/>
<path d="M14 46l56-7v20l-54 17z" fill="none" stroke="#2a1405" stroke-opacity=".5" stroke-width="1"/>
<path d="M80 28h128v30H80z" fill="url(#bk)"/>
<path d="M208 34h84v8h-84z" fill="url(#bk)"/>
<path d="M288 30h14v16h-14z" fill="url(#bk)"/>
<path d="M300 33h22v10h-22z" fill="#1a1a1a"/>
<path d="M208 44h60v8h-60z" fill="url(#bk)"/>
<path d="M206 26h58v30c-14 4-44 4-58 0z" fill="url(#wd)"/>
<path d="M206 26h58v30c-14 4-44 4-58 0z" fill="url(#gr)" stroke="none"/>
<path d="M134 58h24c2 18 10 36 22 50l-24 10c-14-16-22-38-22-60z" fill="url(#bk)"/>
<path d="M98 58h20l-6 34c-1 4-4 6-8 5l-10-2c-3-1-4-3-4-6z" fill="url(#wd)"/>
<path d="M118 58c-2 14 4 20 16 20" fill="none" stroke-width="3"/>
<path d="M90 18h110v10H90z" fill="url(#bk)"/>
<path d="M276 18h6v16h-6z" fill="url(#bk)"/>
<path d="M120 8h40l6 10h-52z" fill="url(#bk)"/>
</g>
<g stroke="#5c5f64" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<path d="M${95 + i * 10} 19v8"/>`).join('')}</g>
<path d="M84 31h120" stroke="#9fa3a8" stroke-width="2"/>
<path d="M146 36h40" stroke="#000" stroke-width="4"/>
<g fill="#9a9da2" stroke="#111"><circle cx="190" cy="50" r="3"/><circle cx="92" cy="50" r="3"/><circle cx="226" cy="40" r="2"/><circle cx="246" cy="40" r="2"/></g>
<g stroke="#0b0b0c" stroke-width="1.5" fill="none">${[0, 1, 2, 3].map((i) => `<path d="M${142 + i * 3} ${66 + i * 12}h18"/>`).join('')}</g>
<text x="100" y="47" font-family="Arial" font-size="8" font-weight="700" fill="#8c9095">AR-7 · 5.56</text>
</svg>`;

const shotgun = `<svg viewBox="0 0 330 132">${DEFS}
<g ${O}>
<path d="M4 48l74-12 8 3v24l-8 3-70 22c-4 1-7-1-7-5z" fill="url(#wd)"/>
<path d="M4 48l74-12 8 3v24l-8 3-70 22c-4 1-7-1-7-5z" fill="url(#gr)" stroke="none"/>
<path d="M4 72l10-3v18l-6 2c-3 1-5-1-5-4z" fill="#111"/>
<path d="M84 36h82v26H84z" fill="url(#bk)"/>
<path d="M166 38h156v9H166z" fill="url(#st)"/>
<path d="M166 49h118v9H166z" fill="url(#bk)"/>
<path d="M314 34h6v4h-6z" fill="#ddd"/>
<path d="M190 44h66c4 0 6 3 6 6v10c0 3-2 6-6 6h-66c-4 0-6-3-6-6V50c0-3 2-6 6-6z" fill="url(#wd)"/>
<path d="M100 62h18l-8 30c-1 4-4 6-8 5l-10-2c-3-1-4-3-4-6z" fill="url(#wd)"/>
<path d="M118 62c-2 12 4 16 14 16" fill="none" stroke-width="3"/>
</g>
<g stroke="#3e200e" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M${196 + i * 7} 47v16"/>`).join('')}</g>
<g fill="#111">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${270 + i * 8}" cy="42.5" r="1.6"/>`).join('')}</g>
<path d="M168 40h150" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>
<g ${O}><rect x="92" y="22" width="44" height="14" rx="3" fill="#2b2d30"/></g>
<g stroke="#111" stroke-width="1">${[0, 1, 2, 3].map((i) => `<rect x="${95 + i * 10}" y="24" width="8" height="10" rx="2" fill="#b3261e"/><rect x="${95 + i * 10}" y="30" width="8" height="4" fill="#c9a43a"/>`).join('')}</g>
<g fill="#9a9da2" stroke="#111"><circle cx="96" cy="54" r="2.5"/><circle cx="154" cy="54" r="2.5"/></g>
<text x="104" y="52" font-family="Arial" font-size="8" font-weight="700" fill="#8c9095">PUMP-12</text>
</svg>`;

export { pistol, rifle, shotgun };
