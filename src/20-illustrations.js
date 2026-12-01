const listeningChair = `<g stroke="#827861" stroke-width="1.05">
        <path d="m17 59-2 14m30-12 2 12" stroke="#9b8263" stroke-width="2.6"/>
        <path d="M15 57 9 32q-1-7 5-8l9-2q6-1 8 5l6 19 10 2q7 1 7 7l-1 6-30 4q-7 0-8-8Z" fill="var(--fabric)"/>
        <path d="m32 47 12-2q6-1 8 4l-1 4-20 3-3-5q0-3 4-4Z" fill="var(--cushion)"/>
        <path d="M12 47q0-3 4-4l6-1q3 0 4 3l4 11 21-3q4 0 3 4l-1 5-29 4q-5 0-6-4Z" fill="var(--fabric)"/>
        <path d="m17 29 4 12m4 19 25-4" fill="none" opacity=".55"/>
      </g>`;
const careIllustrations = {
  escuta: `
    <ellipse cx="80" cy="71" rx="67" ry="10" fill="#dedbc7"/>
    <ellipse cx="80" cy="70" rx="57" ry="7" fill="none" stroke="#c8c4af" stroke-width=".8"/>
    <g transform="translate(4 0)" style="--fabric:#c1cbb3;--cushion:#dae1c8">${listeningChair}</g>
    <g transform="translate(157 0) scale(-1 1)" style="--fabric:#dfbfa7;--cushion:#ebd3bf">${listeningChair}</g>
    <g stroke="#98866a" stroke-width="1.4">
      <path d="m70 51-1 17m20-17 2 17m-11-17v14" fill="none"/>
      <ellipse cx="80" cy="51" rx="15" ry="3.2" fill="#cfb99a"/>
    </g>
    <g class="listening-sprig" fill="#a4b18e" stroke="#778568" stroke-width="1.05">
      <path d="M80 40q0-11 6-21m-6 15q-4-8-7-10" fill="none"/>
      <path d="M83 27q-2-7 2-11 3 6-2 11Zm1-2q2-7 9-7-1 5-9 7Zm-4 8q3-6 9-6-1 4-9 6Zm-2-3q-7 0-9-6 7 0 9 6Z"/>
    </g>
    <path d="M76 37q4 1 8 0l-1 4q5 6 0 9-3 2-7-1-3-3 1-8z" fill="#f1e5cc" stroke="#a6997c" stroke-width="1.15"/>`,

  'orientacao-parental': `
    <g transform="rotate(-8 80 46)" stroke="#8e9175" stroke-width="1.6">
      <path fill="#d6ddc9" d="M44 44c0-19 15-32 34-32s33 15 33 34-15 33-33 32-34-14-34-34Z"/>
      <circle cx="78" cy="45" r="27" fill="#f5eddc"/>
      <path d="M78 21v4m0 40v4M54 45h4m40 0h4"/>
      <g class="compass-needle"><path fill="#c18d72" d="m91 27-9 21-6-6z"/><path fill="#aabca7" d="m65 63 11-21 6 6z"/><circle cx="78" cy="45" r="2.4" fill="#f9f0db"/></g>
    </g>
    <path d="M10 70q9 4 14-5t11-8m78-28q11 5 15-3t16-8" fill="none" stroke="#b7aa8c" stroke-width="1.7" stroke-dasharray="2 5"/>`,
  leitura: `
    <g stroke="#89927c" stroke-width="1.65">
      <path fill="#cdd8bf" d="m26 24 48 7 49-11 5 53-50 11-49-10z"/>
      <path fill="#f5ebd7" d="M29 19q27 0 47 13 22-15 47-17l2 52q-26 3-47 15-24-13-47-15z"/>
      <path d="m76 32 2 49m-39-48q15 1 27 8m-26 2q16 3 26 9m21-11q14-8 26-10m-25 19q12-7 26-10" stroke="#b7af95"/>
      <path class="reading-leaf" fill="#fff5df" d="M76 32q14-17 33-20l4 51q-19 5-35 19z"/>
      <path fill="#c49a81" stroke="#a7866d" d="m48 21 5 1 1 18-4-4-3 2z"/>
    </g>`,
  familia: `
    <path d="M82 1v11" stroke="#aaa18c" stroke-width="1.4"/>
    <g class="family-mobile" stroke-linejoin="round" stroke-width="1.5">
      <path d="M28 29 82 12l53 12M28 29v15m54-32v40m53-28v13" stroke="#a69a83"/>
      <g transform="translate(10 44)" stroke="#849577">
        <path fill="#d9e1c9" d="m2 0 14 5 10-11 3 9 7-1-7 7-16 7z"/>
        <path d="m2 0 17 11 7-17m-7 17-6 5" stroke="#a1ae90"/>
      </g>
      <g transform="translate(64 56) scale(.82)" stroke="#ac876d">
        <path fill="#ecd1b8" d="m2 0 14 5 10-11 3 9 7-1-7 7-16 7z"/>
        <path d="m2 0 17 11 7-17m-7 17-6 5" stroke="#be9982"/>
      </g>
      <g transform="translate(153 38) scale(-.96 .96)" stroke="#7e9691">
        <path fill="#d2dfd8" d="m2 0 14 5 10-11 3 9 7-1-7 7-16 7z"/>
        <path d="m2 0 17 11 7-17m-7 17-6 5" stroke="#99aba1"/>
      </g>
    </g>`,
  infancia: `
    <g class="crayon-sun" stroke="#ac8646" stroke-width="1.9">
      <path fill="#f4dfa4" d="M35 17q9-2 12 6t-5 13q-10 5-15-3t1-13z"/>
      <path class="crayon-line" pathLength="1" d="m31 13-3-5m10 5 2-7m7 11 5-4m-2 12 6 1m-8 8 4 4m-16 3-1 5m-9-10-5 3m4-13-6-1"/>
      <path d="m31 25 1 1m8-2 1 1m-9 4q3 5 8 0"/>
    </g>
    <g stroke-width="2.5">
      <path fill="#f5eacb" stroke="#a8845c" d="m63 49 2 28 38-2-2-30z"/>
      <path class="crayon-line" pathLength="1" fill="#e9c1a6" stroke="#af7558" d="m56 51 25-29 27 23-49 7"/>
      <path class="crayon-line" pathLength="1" style="--delay:.4s" stroke="#948660" d="m86 76-1-18 10-1 1 18m-26-20 9-1 1 8-9 1z"/>
      <path stroke="#b78567" stroke-width="1" d="m69 43 11-13m-6 14 10-13m-5 12 9-10"/>
      <path class="crayon-line" pathLength="1" style="--delay:.7s" stroke="#859b6c" d="m21 81 19-2-5 1 24-3 50 1 16-4 13 1m-17-1-4-7m6 6 4-9m5 8 4-5"/>
    </g>
    <g stroke-width="1.7" stroke-linejoin="round">
      <g class="toy-piece" stroke="#89957a"><path fill="#cfd7b7" d="m115 65 29-1 1 11-30 1z"/><path d="m138 65 1 9" opacity=".6"/></g>
      <g class="toy-piece" style="--settle:.23s" stroke="#ab826c"><path fill="#e5bda6" d="m119 49 21-1 1 16-22 1z"/><circle cx="130" cy="56" r="3" fill="#eed6bd"/></g>
      <g class="toy-piece toy-cap" style="--settle:.5s" stroke="#b29662"><path fill="#e9ce88" d="m117 49 12-14 12 13z"/></g>
    </g>
    <path fill="#e7c88a" stroke="#b48e59" stroke-width="1.6" d="m137 19 2 5 6-1-4 5 2 5-6-3-5 4 1-6-5-3 6-1z"/>`,
  adolescencia: `
    <g transform="rotate(7 115 60)" stroke="#b38e76" stroke-width="1.4">
      <path fill="#efe3d2" d="m96 34 41 2-1 42-6-1-4 2-6-2-4 2-6-2-5 2-7-2z"/>
      <path stroke="#c7b9a4" d="m101 44 30 1m-30 5 30 1m-30 5 30 1m-30 5 30 1m-30 5 30 1"/>
      <path stroke="#b68367" stroke-width="2" d="m106 64 8-13 2 7 8-2-10 13 1-7z"/>
    </g>
    <g transform="rotate(-13 74 51)" stroke="#748484" stroke-width="2.2">
      <path fill="#cddbd5" d="M47 58v-9a27 27 0 0 1 54 0v10h-5v-9a22 22 0 0 0-44 0v9z"/>
      <rect x="45" y="51" width="11" height="20" rx="4" fill="#adbfba"/>
      <rect x="92" y="51" width="11" height="20" rx="4" fill="#adbfba"/>
      <path d="m49 55 0 10m48-10v10m0 6q0 12-16 10t-17 3"/>
    </g>
    <g class="tune-note" stroke="#a16f61" fill="#b98d79" stroke-width="1.8">
      <path fill="none" d="m27 49-1-15 10-4 1 15m-11-8 10-4"/><ellipse cx="24" cy="49" rx="3.2" ry="2"/><ellipse cx="34" cy="45" rx="3.2" ry="2"/>
    </g>
    <path class="tune-note" style="--delay:.22s" stroke="#b4935e" stroke-width="1.8" d="m118 10 1 5 5 2-5 2-2 5-1-5-5-2 5-2z"/>`,
  'vida-adulta': `
    <g stroke="#8b8e72" stroke-width="1.7">
      <path fill="#dce0c6" d="m21 64 57-10 31 14-59 13-29-12z"/>
      <path fill="#eee8d7" d="m23 63 55-10 30 13-57 13-28-12z"/>
      <path fill="#fbf5e5" d="M25 61q14-7 27-8 11-2 17 1 12-7 26-8l14 17q-16 1-29 8-11-2-27 5z"/>
      <path stroke-width="1" d="m69 54 11 17m-45-9q15-5 23-4m-18 7q13-4 21-4m23-7 11-3"/>
    </g>
    <g stroke="#9e795e" stroke-width="1.8">
      <ellipse cx="115" cy="68" rx="22" ry="3" fill="#e5d7bd"/>
      <path fill="#e6cbb1" d="M97 44q17 4 34-1l-3 14q-3 9-13 10-12 0-16-10z"/>
      <path d="M131 45q14-3 10 6-2 6-12 7"/>
      <ellipse cx="114" cy="44" rx="17" ry="3.3" fill="#d5b293"/>
      <path class="tea-steam" stroke="#9d947b" d="M110 37c6-8-7-9-1-19"/>
      <path class="tea-steam" style="--delay:.32s" stroke="#aca28b" d="M119 36c5-5-3-7 1-13"/>
    </g>`
};
function careScene(slug, layout = 'care-scene') {
  return `<svg class="${layout}" viewBox="0 0 160 90" aria-hidden="true" focusable="false">${careIllustrations[slug]}</svg>`;
}
const careObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      careObserver.unobserve(entry.target);
    }
  }
}, {threshold:.2}) : null;

function cards(heading='h3'){return '<div class="card-grid">'+services.filter(s=>s.blurb).map(base=>{const s={...base,...siteContent().services.find(s=>s.slug===base.slug)};return '<a class="care-card" href="#atendimento/'+s.slug+'">'+careScene(s.slug)+icon(s.icon)+'<span class="card-more">'+icon('arrow')+'</span><'+heading+'>'+escapeHTML(s.cardTitle || s.name)+'</'+heading+'><p>'+s.blurb+'</p></a>';}).join('')+'</div>'}
function articleList(prefix=''){const visible=articles.filter(a=>!a.archived);return visible.length?'<div class="article-list">'+visible.map(a=>'<a class="article-line" href="#'+prefix+articleSlug(a.id)+'"><span class="article-title">'+escapeHTML(a.title)+'</span><small>'+escapeHTML(a.cat)+'</small>'+icon('arrow')+'</a>').join('')+'</div>':'<p class="empty">Novas leituras serão publicadas aqui.</p>';}
