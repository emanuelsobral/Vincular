const siteKey='vincular.site.v1';
const defaultSite={
  profile:{name:'Danielle Faria',crp:'',bio:'Danielle Soares de Faria é psicóloga da Vincular. Atende crianças, adolescentes e adultos e oferece atendimento familiar. Pais e responsáveis também podem buscar orientação parental para conversar sobre o cuidado com crianças e adolescentes.',approaches:'Danielle trabalha com a Terapia Cognitivo-Comportamental (TCC) e a Análise do Comportamento Aplicada (ABA). Na primeira conversa, você pode perguntar como essas abordagens orientam o acompanhamento no seu caso.',portrait:'',portraitAlt:''},
  contact:{phone:whatsappNumber,location:'Diadema, SP',address:'Rua Amélia Eugênia, 146 — Diadema, SP',hours:'',domain:'',email:''},
  services:services.map(s=>({slug:s.slug,name:s.name,body:s.body,firstQuestion:s.firstQuestion,firstAnswer:s.firstAnswer,modalities:''}))
};
let previewSite=null,siteWorkingCopy=null,siteReadError=false;
function validateSite(value){
  if(!value||!value.profile||!value.contact||!Array.isArray(value.services)||value.services.length!==services.length)throw Error('Conteúdo incompleto.');
  for(const [key,base] of Object.entries(defaultSite.profile))if(typeof value.profile[key]!==typeof base||value.profile[key].length>(key==='portrait'?1000000:4000))throw Error('Apresentação inválida.');
  if(value.profile.portrait&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value.profile.portrait))throw Error('Foto inválida.');
  for(const key of Object.keys(defaultSite.contact))if(typeof value.contact[key]!=='string'||value.contact[key].length>500)throw Error('Contato inválido.');
  if(!/^\d{10,15}$/.test(value.contact.phone))throw Error('Informe o WhatsApp com código do país e DDD, somente números.');
  if(value.contact.domain&&!safeHTTPS(value.contact.domain))throw Error('Informe um domínio HTTPS válido.');
  if(value.contact.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contact.email))throw Error('Informe um e-mail válido.');
  if(new Set(value.services.map(s=>s.slug)).size!==services.length)throw Error('Atendimentos duplicados.');
  for(const service of value.services){
    if(!services.some(s=>s.slug===service.slug))throw Error('Atendimento inválido.');
    for(const key of ['name','body','firstQuestion','firstAnswer','modalities'])if(typeof service[key]!=='string'||service[key].length>4000)throw Error('Texto de atendimento inválido.');
  }
  return value;
}
function validateSiteState(s){
  if(s.version!==1||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error('Versão inválida.');
  for(const v of [s.published,s.draft,s.previous].filter(Boolean))validateSite(v);
  if(!s.published)throw Error('Conteúdo publicado ausente.');
  return s;
}
function loadSite(){
  try{
    const raw=window.VINCULAR_PUBLIC?null:localStorage.getItem(siteKey);
    const state=raw?validateSiteState(JSON.parse(raw)):{version:1,revision:0,published:window.VINCULAR_CONTENT?.site||structuredClone(defaultSite),draft:null,previous:null};
    validateSite(state.published);siteReadError=false;return state;
  }catch{siteReadError=true;return {version:1,revision:0,published:structuredClone(defaultSite),draft:null,previous:null};}
}
function siteContent(){return previewSite||loadSite().published;}
function safeHTTPS(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
function editField(label,name,value,limit=500,rows=0,type='text'){
  return '<label>'+label+(rows?'<textarea name="'+name+'" rows="'+rows+'" maxlength="'+limit+'">'+escapeHTML(value)+'</textarea>':'<input type="'+type+'" name="'+name+'" maxlength="'+limit+'" value="'+escapeHTML(value)+'">')+'</label>';
}
function siteEditor(section){
  const state=loadSite();
  if(siteWorkingCopy?.revision!==state.revision)siteWorkingCopy=null;
  const value=siteWorkingCopy?.value||state.draft||state.published;
  const titles={apresentacao:'Minha apresentação',atendimentos:'Atendimentos',contato:'Contato'};
  let fields='';
  if(section==='apresentacao'){
    const p=value.profile;
    fields=editField('Nome profissional','name',p.name,120)+editField('CRP','crp',p.crp,40)+editField('Apresentação','bio',p.bio,4000,6)+editField('Abordagens','approaches',p.approaches,4000,5)+'<label>Retrato autorizado<input type="file" name="portrait" accept="image/jpeg,image/png,image/webp"></label><p class="meta" id="portrait-state">'+(p.portrait?'Retrato selecionado.':'Envie uma foto autorizada da profissional.')+'</p>'+editField('Descrição do retrato','portraitAlt',p.portraitAlt,250);
  }else if(section==='contato'){
    const c=value.contact;
    fields=editField('WhatsApp com país e DDD','phone',c.phone,15,'','tel')+editField('Cidade e região','location',c.location)+editField('Endereço para divulgar','address',c.address)+editField('Horários de contato','hours',c.hours)+editField('E-mail de contato','email',c.email,120,0,'email')+editField('Endereço público do site (HTTPS)','domain',c.domain,500,0,'url');
  }else{
    fields=value.services.map((s,i)=>'<fieldset><legend>'+escapeHTML(s.name)+'</legend>'+editField('Nome','name-'+i,s.name,120)+editField('Apresentação','body-'+i,s.body,4000,4)+editField('Pergunta inicial','firstQuestion-'+i,s.firstQuestion,500)+editField('Orientação para começar','firstAnswer-'+i,s.firstAnswer,4000,4)+editField('Modalidades e local disponíveis','modalities-'+i,s.modalities,500)+'</fieldset>').join('');
  }
  return '<a class="back" href="#painel/editar">Editar meu site</a><h2 class="work-title">'+titles[section]+'</h2><p class="work-desc">Confira o texto antes de publicar. Neste piloto, as versões ficam neste navegador.</p><form class="forms" id="site-form" autocomplete="off" data-section="'+section+'"><p role="status" id="site-status">'+(state.draft?'Há um rascunho salvo.':'Editando o conteúdo publicado.')+'</p>'+fields+'<p class="error" role="alert"></p><div class="cover-ops"><button type="button" class="btn outline" data-site="draft">Guardar rascunho</button><button type="button" class="btn outline" data-site="preview">Conferir prévia</button><button class="btn" type="submit">Publicar conteúdo</button></div></form>'+(state.previous?'<button type="button" class="under" id="restore-site">Restaurar versão anterior</button>':'');
}
function mountSiteEditor(){
  const f=$('#site-form'),state=loadSite(),section=f.dataset.section;
  let value=structuredClone(siteWorkingCopy?.value||state.draft||state.published),loading=false;
  const status=$('#site-status'),error=f.querySelector('.error');
  function collect(){
    if(section==='atendimentos')value.services.forEach((s,i)=>{for(const key of ['name','body','firstQuestion','firstAnswer','modalities'])s[key]=f.elements[key+'-'+i].value.trim();});
    else for(const key of Object.keys(value[section==='contato'?'contact':'profile']))if(f.elements[key]&&key!=='portrait')value[section==='contato'?'contact':'profile'][key]=f.elements[key].value.trim();
    siteWorkingCopy={revision:state.revision,value:structuredClone(value)};return value;
  }
  f.oninput=()=>{collect();status.textContent='Alterações ainda não salvas.';};
  if(f.elements.portrait)f.elements.portrait.onchange=async()=>{
    const file=f.elements.portrait.files[0];if(!file)return;
    loading=true;$('#portrait-state').textContent='Preparando o retrato…';
    try{value.profile.portrait=await prepareCoverPhoto(file);collect();$('#portrait-state').textContent='Retrato selecionado: '+file.name;}
    catch{error.textContent='Não foi possível abrir o retrato. Use JPG, PNG ou WebP.';}
    finally{loading=false;}
  };
  function persist(next){
    try{
      if(loading)throw Error('Aguarde a preparação do retrato.');
      const latest=loadSite();if(siteReadError||latest.revision!==state.revision)throw Error('Os dados mudaram ou não puderam ser lidos. Reabra o editor.');
      validateSiteState(next);localStorage.setItem(siteKey,JSON.stringify({...next,revision:state.revision+1}));siteWorkingCopy=null;
      render(false);$('#site-form [data-site="draft"]')?.focus({preventScroll:true});notify('Conteúdo guardado neste navegador.');
    }catch(e){error.textContent=e.message;error.tabIndex=-1;error.focus();}
  }
  f.querySelector('[data-site="draft"]').onclick=()=>persist({...state,draft:collect()});
  f.querySelector('[data-site="preview"]').onclick=()=>{
    previewSite=collect();
    const html=section==='apresentacao'?about():section==='contato'?contactPage():value.services.map(s=>service({...services.find(base=>base.slug===s.slug),...s})).join('');
    previewSite=null;show('Prévia do conteúdo','<div class="content-preview">'+html+'</div>');
  };
  f.onsubmit=e=>{e.preventDefault();collect();try{validateSite(value);}catch(err){error.textContent=err.message;return;}
    show('Publicar este conteúdo?','<p>A versão pública deste piloto será atualizada neste navegador.</p><button type="button" class="btn" id="confirm-site">Confirmar publicação</button>');
    $('#confirm-site').onclick=()=>{dialog.close();persist({...state,published:value,previous:state.published,draft:null});};
  };
  if($('#restore-site'))$('#restore-site').onclick=()=>{show('Restaurar conteúdo anterior?','<p>A versão atual ficará disponível como versão anterior.</p><button type="button" class="btn" id="confirm-site">Restaurar conteúdo</button>');$('#confirm-site').onclick=()=>{dialog.close();persist({...state,published:state.previous,previous:state.published});};};
}
function contactPage(){
  const c=siteContent().contact;
  const mapLink=c.address?'<p><a class="under" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.address)+'" target="_blank" rel="noopener noreferrer">Abrir endereço no Google Maps</a></p>':'';
  return page('<article class="prose">'+back+'<h1>Contato</h1><p>Converse com Danielle para saber sobre horários e combinar o primeiro encontro.</p>'+[c.location,c.address,c.hours].filter(Boolean).map(t=>'<p>'+escapeHTML(t)+'</p>').join('')+mapLink+(c.email?'<p><a class="under" href="mailto:'+escapeHTML(c.email)+'">'+escapeHTML(c.email)+'</a></p>':'')+whatsappButton()+'</article>');
}
