const $ = (selector) => document.querySelector(selector);
const main = $('#principal');
const dialog = $('#dialog');
const escapeHTML = (v) => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
 family:'<circle cx="6" cy="8" r="2.5"/><circle cx="17.5" cy="8" r="2.5"/><circle cx="12" cy="12.5" r="2"/><path d="M1.5 18v-1a4.5 4.5 0 0 1 6-4.3M22 18v-1a4.5 4.5 0 0 0-6-4.3M8 21v-1a4 4 0 0 1 8 0v1"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 user:'<circle cx="12" cy="8" r="3.4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 chat:'<path d="M20.5 11.5a8.7 8.7 0 0 1-12.8 7.8L3 21l1.5-4.7A8.7 8.7 0 1 1 20.5 11.5Z"/><path d="M8 8c.2 4 3.1 6.8 7.1 7l1-1.7-2.5-1.2-1.1 1c-1.5-.7-2.6-1.8-3.2-3.2l1-1.1L9.5 7Z"/>',
 pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
 video:'<rect x="2.5" y="5.5" width="13" height="13" rx="2"/><path d="m15.5 10 6-3v10l-6-3"/>',
 sprout:'<path d="M12 22v-7C10 9 6 6 2 6c-.2 6 3 10 10 10Zm0 0c1-6 4-10 10-11 0 6-4 10-10 11Z"/>',
 arch:'<path d="M2 21V12a10 10 0 0 1 20 0v9M6 21v-9a6 6 0 1 1 12 0v9M10 21v-9a2 2 0 1 1 4 0v9"/>',
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.1 2.1m11.8 11.8L20 20M20 4l-2.1 2.1M6.1 17.9 4 20"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',book:'<path d="M3 4c3-1 6-.5 9 2 3-2.5 6-3 9-2v15c-3-1-6-.5-9 2-3-2.5-6-3-9-2ZM12 6v15"/>',
 task:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="m8 12 3 3 5-6"/>',mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',file:'<path d="M5 2h9l5 5v15H5ZM14 2v6h5M8 13h8m-8 4h6"/>'
};
const icon = (id) => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+paths[id]+'</svg>';
const logoSource = '{{ASSET:image-2.jpg}}';
function logoCrop(viewBox, part) {
  return `<svg class="${part}" viewBox="${viewBox}" aria-hidden="true" focusable="false"><image href="${logoSource}" width="900" height="1600"/></svg>`;
}
function brand(href = '#inicio', label = 'Vincular, página inicial', full = false) {
  const art = full ? logoCrop('125 438 650 674','logo-full') :
    logoCrop('168 439 521 442','logo-symbol') + logoCrop('129 886 642 140','logo-name');
  return `<a class="brand" href="${href}" aria-label="${label}">${art}</a>`;
}
const sprig = '<svg class="spray" viewBox="0 0 80 120" fill="#edf0df" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M13 118Q36 72 53 8" fill="none"/><path d="M24 95Q6 85 7 65Q24 74 24 95ZM29 83Q40 60 61 61Q49 78 29 83ZM37 64Q18 53 21 32Q36 44 37 64ZM41 51Q53 30 70 30Q62 46 41 51ZM47 32Q36 19 39 3Q51 15 47 32ZM52 19Q57 6 68 2Q67 12 52 19Z"/></svg>';
const navLinks = '<a href="#atendimentos">Atendimentos</a><a href="#sobre">Sobre Danielle</a><a href="#conteudos">Conteúdos</a><a href="#contato">Contato</a>';
const publicHeader='<div class="wrap navrow">'+brand()+'<nav class="navigation" aria-label="Principal">'+navLinks+'</nav><div class="nav-end"><a class="btn outline" href="#paciente">'+icon('user')+'Área do paciente</a><button class="menu-btn" aria-label="Abrir menu" aria-expanded="false" aria-controls="mobile-menu" data-act="menu">'+icon('menu')+'</button></div></div><nav class="mobile-nav wrap" id="mobile-menu" aria-label="Menu móvel">'+navLinks+'</nav>';
const whatsappNumber = '5511992401697';
const contactMessages = {
  "geral": "Olá, Danielle! Conheci a Vincular pelo site e gostaria de saber como funciona o primeiro atendimento.",
  "infancia": "Olá, Danielle! Gostaria de saber como funciona o atendimento para crianças e como os responsáveis participam do primeiro encontro.",
  "adolescencia": "Olá, Danielle! Gostaria de saber como funciona o atendimento para adolescentes. Como podemos combinar uma primeira conversa?",
  "vida-adulta": "Olá, Danielle! Estou buscando psicoterapia para mim. Você tem horários disponíveis para atendimento presencial ou online?",
  "familia": "Olá, Danielle! Gostaria de saber como funciona o atendimento familiar e como podemos combinar uma primeira conversa.",
  "orientacao-parental": "Olá, Danielle! Tenho interesse na orientação parental. Como funciona o primeiro encontro para quem cuida de uma criança ou adolescente?"
};
function whatsappUrl(serviceSlug) {
  const message = Object.hasOwn(contactMessages, serviceSlug) ? contactMessages[serviceSlug] : contactMessages.geral;
  return 'https://wa.me/' + siteContent().contact.phone + '?text=' + encodeURIComponent(message);
}
function whatsappButton(serviceSlug) {
  return '<a class="btn" href="'+whatsappUrl(serviceSlug)+'" target="_blank" rel="noopener noreferrer">'+icon('chat')+'Falar pelo WhatsApp</a>';
}
const publicFooter=(serviceSlug)=>'<div class="wrap footer-in">'+brand(undefined, undefined, true)+'<nav class="footer-links" aria-label="Rodapé"><a href="#sobre">Sobre Danielle</a><a href="#paciente">Área do paciente</a><a href="#profissional">Painel da Danielle</a><a class="text-action" href="'+whatsappUrl(serviceSlug)+'" target="_blank" rel="noopener noreferrer">Contato</a></nav></div><p class="wrap footer-note">Piloto de design · Imagem de capa ilustrativa.</p>';
function renderFrame(role, entryPage, serviceSlug) {
 const header = $('#header'), footer = $('#footer');
 if (!role) {
   header.innerHTML = publicHeader;
   if(window.VINCULAR_PUBLIC)header.querySelector('a[href="#paciente"]')?.remove();
   const route=currentSpace().route;
   const section=({atendimento:'atendimentos',leitura:'conteudos'})[route] || route;
   for(const link of header.querySelectorAll('nav a')) {
     if(link.hash==='#'+section) link.setAttribute('aria-current',section===route?'page':'location');
   }
   footer.innerHTML = publicFooter(serviceSlug);
   if(window.VINCULAR_PUBLIC){footer.querySelectorAll('a[href="#paciente"],a[href="#profissional"]').forEach(el=>el.remove());footer.querySelector('.footer-note').textContent='Vincular · Imagem de capa ilustrativa.';}
   return;
 }
 const professional = role === 'painel';
 const label = professional ? 'Painel da Danielle' : 'Área do paciente';
 const start = entryPage ? (professional ? 'profissional' : 'paciente') : currentSpace().root + '/materiais';
 header.innerHTML = '<div class="wrap navrow portal-bar">'+brand('#'+start, 'Início · '+label)+'<a class="portal-label" href="#'+start+'">'+label+'</a><a class="portal-exit" href="#inicio">Sair para o site</a></div>';
 footer.innerHTML = '<div class="wrap portal-foot">Vincular · '+label+'</div>';
}
