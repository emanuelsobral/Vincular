// Desenho da borda da capa. Cada folha nasce no ponto em que se prende ao ramo.
function oliveLeaf([x, y, angle, length, tone, delay]) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${length})">
    <g class="olive-leaf" style="--open-at:${delay}ms">
      <path d="M0 0C5-8 22-14 42-8C34 0 16 7 0 0Z" fill="${tone}"/>
      <path d="M2-.4Q19-3 37-7" fill="none" stroke="#e1e6cf" stroke-width=".95"/>
    </g></g>`;
}
function oliveFlower([x,y,scale,delay]) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <g class="olive-flower" style="--open-at:${delay}ms" stroke="#a59969" stroke-width=".85">
      <path d="M0 0C-11-1-10-10-4-9Q1-8 0 0ZM0 0C-1-10 8-12 9-6Q10-2 0 0ZM0 0C10-1 13 8 6 9Q2 9 0 0ZM0 0C2 10-7 13-9 6Q-10 2 0 0Z" fill="#fff9db"/>
      <circle r="2.2" fill="#ba8c46" stroke="none"/>
    </g></g>`;
}
const oliveLeaves = [
  [30,278,-112,1.04,'#71836a',380], [33,264,-8,1.22,'#91a17c',510],
  [42,228,-107,1.20,'#9eac88',620], [50,208,-24,1.29,'#718668',740],
  [66,179,-113,1.06,'#859672',890], [74,164,-22,1.10,'#a1aa85',1010],
  [97,139,-105,.92,'#9da984',1150], [111,127,-9,.94,'#798d70',1300],
  [136,101,-91,.81,'#94a17b',1460], [152,75,-13,.7,'#a1ac8a',1570],
  [162,48,-72,.72,'#819574',1740],
  [98,203,-53,.78,'#a1ad8b',1270], [111,208,12,.92,'#839675',1390],
  [142,193,-33,.77,'#96a381',1510], [152,183,11,.57,'#819473',1600]
];
const oliveFlowers = [[128,160,.54,1970],[140,155,.72,2190],[147,163,.48,2340],[116,151,.43,2090]];
function oliveBorder(side) {
  return `<svg class="olive-border olive-${side}" viewBox="0 0 202 330" aria-hidden="true" focusable="false">
    <g class="olive-sway"><g class="olive-stem" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path pathLength="1" d="M-13 338C18 309 31 286 35 252C42 210 53 187 76 161C94 142 120 129 139 96C153 72 162 51 166 27" stroke="#79896a" stroke-width="2.4"/>
      <path pathLength="1" d="M50 209C68 204 80 199 98 203S132 204 152 183L167 177" stroke="#869578" stroke-width="1.45"/>
      <path pathLength="1" d="M76 161Q92 155 105 163T128 160M105 163L116 151M118 165L140 155M127 162L147 163" stroke="#97a083" stroke-width="1.25"/>
    </g>${oliveLeaves.map(oliveLeaf).join('')}${oliveFlowers.map(oliveFlower).join('')}</g></svg>`;
}
const coverFoliage = '<div class="cover-foliage" aria-hidden="true">'+oliveBorder('left')+oliveBorder('right')+'</div>';
function heroMarkup(cover){
  const crop=(!cover.photo && cover.x===50 && cover.y===56) ? '' : ' style="object-position:'+cover.x+'% '+cover.y+'%"';
  const loc = siteContent().contact.location;
  return '<div class="cover-scene">'+coverFoliage+'<div class="wrap hero"><div class="hero-copy"><div class="kicker">Clínica de psicologia</div><h1>'+coverHeading(cover)+'</h1><p>'+escapeHTML(siteContent().profile.name)+' acolhe crianças, adolescentes, adultos e oferece orientação parental. O cuidado começa pela escuta da sua história.</p><div class="actions">'+whatsappButton()+'<a class="under" href="#atendimentos">Ver atendimentos</a></div><div class="hero-caption"><span>'+icon('pin')+'Presencial'+(loc?' · '+escapeHTML(loc):'')+'</span><i></i><span>'+icon('video')+'Online</span></div></div><figure class="hero-art"><div class="hero-frame"><img width="1122" height="1402" fetchpriority="high" src="'+(cover.photo || originalPhoto)+'" alt="'+escapeHTML(cover.alt)+'"'+crop+'>'+sprig+'</div><figcaption'+(cover.caption?'':' hidden')+'>'+escapeHTML(cover.caption)+'</figcaption></figure></div></div>' }
function home(){return heroMarkup(loadCover().published)+'<section class="care"><div class="wrap"><div class="section-top"><div><div class="kicker">Atendimentos</div><h2>Cuidado em cada fase</h2></div></div>'+cards()+'</div></section><section class="band"><div class="wrap"><div><div class="kicker">Orientação parental</div><h2>Um espaço para quem cuida.</h2></div><a class="btn light" href="#atendimento/orientacao-parental">Conhecer a orientação parental</a></div></section><section class="wrap section split profile"><div><div class="kicker">Sobre a psicóloga</div><h2>'+escapeHTML(siteContent().profile.name)+'</h2></div><div><p>'+escapeHTML(siteContent().profile.approaches)+'</p><a class="under" href="#sobre">Conhecer Danielle</a></div></section><section class="wrap section"><div class="section-top"><div><div class="kicker">Conteúdos</div><h2>Leituras para o cotidiano</h2></div><a class="under" href="#conteudos">Todos os conteúdos</a></div>'+articleList()+'</section>'}
const back = '<a class="back" href="#inicio">Início</a>';
const page = html => '<div class="wrap page">'+html+'</div>';
function infanciaBlocksMarkup() {
  return `<div class="blocks-open" id="infancia-blocks" aria-label="Blocos de madeira interativos para empilhar">
    <div class="blocks-stage" id="blocks-stage"></div>
    <div class="blocks-foot">
      <span class="blocks-hint" id="blocks-status">Arraste, empilhe ou jogue os blocos</span>
      <button type="button" class="blocks-reset" id="blocks-reset">Reorganizar</button>
    </div>
  </div>`;
}
function mountInfanciaBlocks() {
  const stage = $('#blocks-stage');
  if (!stage) return;
  const statusEl = $('#blocks-status');
  const resetBtn = $('#blocks-reset');
  if (window.VincularMountBlocks) {
    window.VincularMountBlocks(stage, statusEl, resetBtn);
    return;
  }
  const src = window.VINCULAR_PUBLIC ? '/assets/blocks-toy.js?v=3' : 'assets/blocks-toy.js';
  if (!document.querySelector('script[data-blocks-toy]')) {
    const s = document.createElement('script');
    s.src = src;
    s.dataset.blocksToy = '1';
    s.onload = () => {
      const st = $('#blocks-stage');
      if (st && window.VincularMountBlocks) window.VincularMountBlocks(st, $('#blocks-status'), $('#blocks-reset'));
    };
    document.head.appendChild(s);
  }
}
function service(s) {
  return page(`<a class="back" href="#atendimentos">Todos os atendimentos</a>
    <article class="service-spread">
      <div class="service-intro">${icon(s.icon)}<h1>${escapeHTML(s.name)}</h1><p>${escapeHTML(s.body)}</p>${s.modalities?'<p class="meta">'+escapeHTML(s.modalities)+'</p>':''}${s.slug==='infancia'?infanciaBlocksMarkup():''}</div>
      <section class="prose service-start"><div class="service-scene-heading"><h2>Como começar</h2>${careScene(s.slug, 'detail-scene')}</div>
        <p><strong>${escapeHTML(s.firstQuestion)}</strong></p><p>${escapeHTML(s.firstAnswer)}</p>
        ${whatsappButton(s.slug)}
      </section>
    </article>`);
}
function about() {
  const p=siteContent().profile;
  return page(`<article class="prose">
    ${back}
    <header class="about-intro">
      <div><div class="kicker">Sobre a psicóloga</div><h1>${escapeHTML(p.name)}</h1>${p.crp?'<p class="meta">CRP '+escapeHTML(p.crp)+'</p>':''}</div>
      <figure class="hero-art portrait-slot"><div class="hero-frame"><img width="1440" height="1100" src="${p.portrait||'{{ASSET:danielle-faria.jpg}}'}" alt="${escapeHTML(p.portrait?p.portraitAlt||p.name:'Danielle Faria lendo um livro infantil, sentada entre brinquedos.')}">${sprig}</div></figure>
    </header>
    <p class="reply-text">${escapeHTML(p.bio)}</p>
    <div class="welcome-note about-note"><div><small>O cuidado na Vincular</small>
      <p>Um espaço de acolhimento, cuidado e vínculos, onde cada pessoa é respeitada em sua história e acompanhada de forma ética e individualizada.</p></div>${careScene('escuta', 'detail-scene listening-room')}</div>
    <p><a class="under" href="https://www.linkedin.com/in/danielle-soares-de-faria-1b44bb199/" target="_blank" rel="noopener noreferrer">Ver perfil profissional de Danielle no LinkedIn</a></p>
    <h2>Abordagens</h2>
    <p class="reply-text">${escapeHTML(p.approaches)}</p>
    <h2>Como conversar com Danielle</h2>
    <p>Pelo WhatsApp, você pode tirar dúvidas sobre o atendimento presencial ou online, consultar horários e combinar o primeiro encontro.</p>
    ${whatsappButton()}
  </article>`);
}
function reading(a, backHref, backLabel, heading) {
 return '<article class="prose"><a class="back" href="#'+backHref+'">'+backLabel+'</a><div class="kicker">'+escapeHTML(a.cat)+'</div><'+heading+'>'+escapeHTML(a.title)+'</'+heading+'>'+articleMetadata(a)+(a.reviewed?'':'<p class="meta">Texto de demonstração · Revisão profissional pendente</p>')+a.paragraphs.map(p=>'<p>'+escapeHTML(p)+'</p>').join('')+'</article>';
}
