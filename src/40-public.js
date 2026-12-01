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
  return '<div class="cover-scene">'+coverFoliage+'<div class="wrap hero"><div class="hero-copy"><div class="kicker">Clínica de psicologia</div><h1>'+coverHeading(cover)+'</h1><p>'+escapeHTML(siteContent().profile.name)+' acolhe crianças, adolescentes, adultos e famílias. O cuidado começa pela escuta da sua história.</p><div class="actions">'+whatsappButton()+'<a class="under" href="#atendimentos">Ver atendimentos</a></div><div class="hero-caption"><span>'+icon('pin')+'Presencial</span><i></i><span>'+icon('video')+'Online</span></div></div><figure class="hero-art"><div class="hero-frame"><img width="1122" height="1402" fetchpriority="high" src="'+(cover.photo || originalPhoto)+'" alt="'+escapeHTML(cover.alt)+'"'+crop+'>'+sprig+'</div><figcaption'+(cover.caption?'':' hidden')+'>'+escapeHTML(cover.caption)+'</figcaption></figure></div></div>' }
function home(){return heroMarkup(loadCover().published)+'<section class="care"><div class="wrap"><div class="section-top"><div><div class="kicker">Atendimentos</div><h2>Cuidado em cada fase</h2></div></div>'+cards()+'</div></section><section class="band"><div class="wrap"><div><div class="kicker">Orientação parental</div><h2>Um espaço para quem cuida.</h2></div><a class="btn light" href="#atendimento/orientacao-parental">Conhecer a orientação parental</a></div></section><section class="wrap section split profile"><div><div class="kicker">Sobre a psicóloga</div><h2>'+escapeHTML(siteContent().profile.name)+'</h2></div><div><p>'+escapeHTML(siteContent().profile.approaches)+'</p><a class="under" href="#sobre">Conhecer Danielle</a></div></section><section class="wrap section"><div class="section-top"><div><div class="kicker">Conteúdos</div><h2>Leituras para o cotidiano</h2></div><a class="under" href="#conteudos">Todos os conteúdos</a></div>'+articleList()+'</section>'}
const back = '<a class="back" href="#inicio">Início</a>';
const page = html => '<div class="wrap page">'+html+'</div>';
function infanciaBlocksMarkup() {
  return `<div class="blocks-toy" id="infancia-blocks" aria-label="Área interativa com blocos de madeira para empilhar">
    <div class="blocks-head">
      <span class="blocks-hint" id="blocks-status">Arraste os blocos para empilhar</span>
      <button type="button" class="blocks-reset" id="blocks-reset">Reorganizar</button>
    </div>
    <div class="blocks-stage" id="blocks-stage">
      <div class="wood-block b-base" data-w="104" data-h="42" data-x="16" role="img" aria-label="Bloco oliva largo"></div>
      <div class="wood-block b-mid" data-w="84" data-h="42" data-x="132" role="img" aria-label="Bloco areia"></div>
      <div class="wood-block b-clay" data-w="68" data-h="42" data-x="228" role="img" aria-label="Bloco argila"></div>
      <div class="wood-block b-cube" data-w="48" data-h="46" data-x="308" role="img" aria-label="Bloco sálvia"></div>
      <div class="wood-block b-roof" data-w="74" data-h="44" data-x="368" role="img" aria-label="Telhado de madeira"></div>
      <div class="blocks-floor" aria-hidden="true"></div>
    </div>
  </div>`;
}
function mountInfanciaBlocks() {
  const stage = $('#blocks-stage');
  if (!stage) return;
  const statusEl = $('#blocks-status');
  const resetBtn = $('#blocks-reset');
  const els = [...stage.querySelectorAll('.wood-block')];
  const floorPad = 12;
  let zTop = 5, dragging = null, raf = 0;

  const items = els.map((el, i) => ({
    el,
    w: Number(el.dataset.w),
    h: Number(el.dataset.h),
    x: Number(el.dataset.x),
    y: 0,
    vy: 0,
    rot: 0,
    resting: true,
    isRoof: el.classList.contains('b-roof'),
    index: i,
  }));

  function floorY() { return stage.clientHeight - floorPad; }

  function placeInitial() {
    const sw = Math.max(stage.clientWidth, 300);
    const totalW = items.reduce((sum, b) => sum + b.w, 0);
    const gap = Math.max(6, Math.min(14, (sw - totalW - 24) / Math.max(1, items.length - 1)));
    let cx = Math.max(10, (sw - (totalW + gap * (items.length - 1))) / 2);
    const fy = floorY();
    items.forEach((b) => {
      b.x = Math.min(Math.max(8, cx), sw - b.w - 8);
      b.y = fy - b.h;
      b.vy = 0;
      b.rot = 0;
      b.resting = true;
      cx += b.w + gap;
    });
    if (statusEl) statusEl.textContent = 'Arraste os blocos para empilhar';
    draw();
  }

  function supportY(b) {
    let best = floorY() - b.h;
    const bL = b.x + 6, bR = b.x + b.w - 6;
    for (const o of items) {
      if (o === b || o === dragging) continue;
      if (o.isRoof) continue;
      const oL = o.x, oR = o.x + o.w;
      const overlap = Math.min(bR, oR) - Math.max(bL, oL);
      if (overlap >= Math.min(b.w, o.w) * 0.28 && b.y + b.h <= o.y + 18) {
        best = Math.min(best, o.y - b.h);
      }
    }
    return best;
  }

  function checkTower() {
    if (!statusEl) return;
    const fy = floorY();
    const stacked = items.filter((b) => b.resting && b.y + b.h < fy - 6).length;
    if (stacked >= 4) statusEl.textContent = 'Torre completa! Muito bem.';
    else if (stacked >= 2) statusEl.textContent = `Torre com ${stacked + 1} blocos`;
    else statusEl.textContent = 'Arraste os blocos para empilhar';
  }

  function draw() {
    for (const b of items) {
      b.el.style.width = b.w + 'px';
      b.el.style.height = b.h + 'px';
      b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg)`;
    }
  }

  function step() {
    let moving = false;
    const sw = stage.clientWidth;
    for (const b of items) {
      if (b === dragging) continue;
      const target = supportY(b);
      if (b.y < target - 0.5 || b.vy < 0) {
        b.resting = false;
        b.vy += 0.95;
        b.y += b.vy;
        if (b.y >= target) {
          b.y = target;
          b.vy = Math.abs(b.vy) > 3.2 ? -b.vy * 0.18 : 0;
          if (b.vy === 0) b.resting = true;
        }
        moving = true;
      } else {
        b.y = target;
        b.vy = 0;
        b.resting = true;
      }
      b.x = Math.min(Math.max(8, b.x), sw - b.w - 8);
      if (Math.abs(b.rot) > 0.2) { b.rot *= 0.8; moving = true; } else b.rot = 0;
    }
    draw();
    if (moving) raf = requestAnimationFrame(step);
    else { raf = 0; checkTower(); }
  }

  function kickPhysics() {
    if (!raf) raf = requestAnimationFrame(step);
  }

  items.forEach((b) => {
    let offX = 0, offY = 0, lastX = 0;
    b.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = b;
      b.resting = false;
      b.vy = 0;
      b.el.classList.add('is-dragging');
      b.el.style.zIndex = String(++zTop);
      b.el.setPointerCapture(e.pointerId);
      const rect = stage.getBoundingClientRect();
      offX = e.clientX - rect.left - b.x;
      offY = e.clientY - rect.top - b.y;
      lastX = e.clientX;
      kickPhysics();
    });
    b.el.addEventListener('pointermove', (e) => {
      if (dragging !== b) return;
      const rect = stage.getBoundingClientRect();
      const nx = Math.min(Math.max(4, e.clientX - rect.left - offX), stage.clientWidth - b.w - 4);
      const ny = Math.min(Math.max(4, e.clientY - rect.top - offY), floorY() - b.h);
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      b.x = nx;
      b.y = ny;
      b.rot = Math.max(-8, Math.min(8, dx * 0.6));
      draw();
    });
    const drop = () => {
      if (dragging !== b) return;
      b.el.classList.remove('is-dragging');
      for (const o of items) {
        if (o === b || o.isRoof) continue;
        const centerDiff = (o.x + o.w / 2) - (b.x + b.w / 2);
        if (Math.abs(centerDiff) < 16 && b.y + b.h <= o.y + 18) {
          b.x = o.x + (o.w - b.w) / 2;
          break;
        }
      }
      dragging = null;
      kickPhysics();
    };
    b.el.addEventListener('pointerup', drop);
    b.el.addEventListener('pointercancel', drop);
  });

  if (resetBtn) resetBtn.onclick = () => placeInitial();
  placeInitial();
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
