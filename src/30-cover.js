const originalPhoto='{{ASSET:image-3.webp}}';
const coverKey = 'vincular.cover.v1';
const originalTitle = 'Cada história merece espaço.';
const originalCover = {title:originalTitle, photo:'', alt:'Ilustração de um ambiente com poltrona, luz natural e uma oliveira.', x:50, y:56, caption:'Ambiente ilustrativo'};
const coverFields = Object.keys(originalCover);
const initialCoverState = () => ({version:1,published:originalCover, previous:null, draft:null, draftAt:null, publishedAt:null, revision:0});
function validateCoverState(state){
  if(state.version!==undefined&&state.version!==1)throw Error('Versão desconhecida.');
  if(!state.published||!Number.isSafeInteger(state.revision)||state.revision<0)throw Error('Estado inválido.');
  for(const cover of [state.published,state.draft,state.previous].filter(Boolean)){
    if(!coverFields.every(key=>typeof cover[key]===typeof originalCover[key])||cover.title.length>120||cover.alt.length>250||cover.caption.length>90||cover.photo.length>1000000||![cover.x,cover.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw Error('Capa inválida.');
    if(cover.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(cover.photo))throw Error('Imagem inválida.');
  }
  for(const key of ['draftAt','publishedAt'])if(state[key]&&!Number.isFinite(Date.parse(state[key])))state[key]=null;
  state.version=1;return state;
}
let coverReadError = false;
let coverWorkingCopy=null;
window.addEventListener('beforeunload',event=>{if(coverWorkingCopy||siteWorkingCopy){event.preventDefault();event.returnValue='';}});
function editorValue(state){
  if(coverWorkingCopy?.revision!==state.revision)coverWorkingCopy=null;
  return coverWorkingCopy?.value || state.draft || state.published;
}
function loadCover() {
  try {
    const raw = window.VINCULAR_PUBLIC?null:localStorage.getItem(coverKey);
    const state = raw ? JSON.parse(raw) : {...initialCoverState(),published:window.VINCULAR_CONTENT?.cover||originalCover};
    validateCoverState(state);
    for (const cover of [state.published,state.draft,state.previous].filter(Boolean)) {
      if (!coverFields.every(key=>typeof cover[key]===typeof originalCover[key]) ||
          (cover.photo && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(cover.photo)) ||
          ![cover.x,cover.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)) throw Error();
    }
    if (!state.published || !Number.isSafeInteger(state.revision)) throw Error();
    coverReadError=false;
    return state;
  } catch {
    coverReadError=true;
    return initialCoverState();
  }
}
function coverHeading(cover) {
  return cover.title===originalTitle ? 'Cada história<br><em>merece espaço.</em>' : escapeHTML(cover.title);
}
function coverOverview() {
  const state=loadCover();
  return `<h2 class="work-title">Editar meu site</h2>
    <a class="cover-card" href="#painel/editar/pagina-inicial">
      <img alt="" width="116" height="85" src="${state.published.photo || originalPhoto}">
      <span><strong>Página inicial</strong><span>${escapeHTML(state.published.title)}</span>
      <small>${state.draft?'Retomar rascunho da capa':'Editar a capa'}</small></span>${icon('arrow')}</a>`+['apresentacao','atendimentos','contato'].map((key,i)=>'<a class="cover-card" href="#painel/editar/'+key+'"><span><strong>'+['Minha apresentação','Atendimentos','Contato'][i]+'</strong><small>Editar, conferir e publicar</small></span>'+icon('arrow')+'</a>').join('')+'<a class="cover-card" href="#painel/blog"><strong>Artigos</strong>'+icon('arrow')+'</a>';
}
function coverEditor() {
  const state=loadCover(), value=editorValue(state);
  return `<a class="back" href="#painel/editar">Editar meu site</a><h2 class="work-title">Página inicial</h2>
    <p class="work-desc">A capa é a primeira seção que as pessoas veem ao abrir o site.</p>
    <div class="cover-summary"><img width="116" height="85" src="${state.published.photo || originalPhoto}" alt="">
    <div><strong>Capa publicada no piloto</strong><p>${escapeHTML(state.published.title)}</p>
    <a class="under" href="#inicio">Abrir página publicada</a></div></div>
    <p class="meta">As versões da capa ficam guardadas neste navegador.</p>
    <form class="forms cover-form" autocomplete="off" id="cover-form" data-revision="${state.revision}">
    <p id="cover-status" role="status">${coverWorkingCopy?'Edições em andamento. Guarde o rascunho para manter as alterações.':state.draft?'Rascunho salvo em '+formatDate(state.draftAt):'Editando a partir da capa publicada.'}</p>
    <div class="cover-ops"><button class="btn outline" type="button" data-cover="draft">Guardar rascunho</button>
    <button class="btn" type="submit">Publicar alterações</button></div>
    <div class="cover-fields"><label>Frase principal<textarea name="title" rows="2" maxlength="120" required>${escapeHTML(value.title)}</textarea></label>
    <div class="photo-input"><label>Foto da capa<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-state"></label><p class="meta" id="photo-state">${value.photo?'Foto personalizada em uso.':'Imagem ilustrativa original em uso.'}</p></div>
    <label>Descrição da foto<textarea name="alt" rows="3" maxlength="250" required placeholder="Ex.: Poltrona ao lado de uma oliveira, com luz entrando pela janela.">${escapeHTML(value.alt)}</textarea></label>
    <label>Legenda da foto (opcional)<input name="caption" maxlength="90" value="${escapeHTML(value.caption)}"></label>
    <fieldset class="crop-fields"><legend>Enquadramento</legend>
    <label>Posição horizontal <output for="crop-x" id="value-x">${value.x}%</output><input id="crop-x" type="range" min="0" max="100" name="x" value="${value.x}"></label>
    <label>Posição vertical <output for="crop-y" id="value-y">${value.y}%</output><input id="crop-y" type="range" min="0" max="100" name="y" value="${value.y}"></label><p class="meta">Os controles movem o recorte quando a foto é maior que a moldura. Confira nos dois tamanhos de tela.</p><button class="under" type="button" id="center-crop">Centralizar foto</button></fieldset>
    </div><div class="cover-preview"><fieldset class="preview-options"><legend>Ver como vai ficar</legend>
    <label><input type="radio" name="screen" value="390" checked> Celular</label>
    <label><input type="radio" name="screen" value="1200"> Computador</label></fieldset>
    <button type="button" class="under" id="enlarge-preview">Ampliar prévia</button><div class="preview-shell"><iframe title="Prévia da capa" sandbox="allow-same-origin" tabindex="-1"></iframe></div></div>
    <p class="error" role="alert"></p>
</form>
    ${state.previous?'<button class="under cover-restore" type="button" id="restore-cover">Restaurar versão anterior</button>':''}`;
}
async function prepareCoverPhoto(file) {
  if(file.size>12*1024*1024)throw Error('Imagem muito grande.');
  const url=URL.createObjectURL(file), img=new Image();
  try {
    img.src=url;
    await img.decode();
    const scale=Math.min(1,1440/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f5f1e8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let result=canvas.toDataURL('image/jpeg',0.83);
    if (result.length>650000) result=canvas.toDataURL('image/jpeg',0.57);
    if (result.length>950000 || !result.startsWith('data:image/jpeg;base64,')) throw Error();
    return result;
  } finally { URL.revokeObjectURL(url); }
}
function coverChanges(before, after) {
  const changes=[];
  if (before.title!==after.title) changes.push('Frase principal');
  if (before.photo!==after.photo) changes.push('Foto da capa');
  if (before.alt!==after.alt) changes.push('Descrição da foto');
  if (before.caption!==after.caption) changes.push('Legenda da foto');
  if (before.x!==after.x || before.y!==after.y) changes.push('Enquadramento');
  return changes;
}
let disconnectPreview;
function mountCoverEditor() {
  const form=$('#cover-form'), state=loadCover(), fields=form.elements;
  const original=editorValue(state);
  let photo=original.photo, selection=0, loading=false;
  const status=$('#cover-status'), error=form.querySelector('.error');
  const shell=form.querySelector('.preview-shell'), frame=shell.querySelector('iframe');
  const css=document.querySelector('style').textContent;
  const current=()=>({title:fields.title.value.trim(),photo,alt:fields.alt.value.trim(),caption:fields.caption.value.trim(),x:Number(fields.x.value),y:Number(fields.y.value)});
  function rememberEdits(){
    const value=current();
    coverWorkingCopy=coverChanges(state.draft||state.published,value).length?{revision:state.revision,value}:null;
  }
  let previewResize;
  const schedulePreview=()=>{
    cancelAnimationFrame(previewResize);
    previewResize=requestAnimationFrame(sizePreview);
  };
  function sizePreview() {
    const scene=frame.contentDocument?.querySelector('.cover-scene');
    if (!scene || !form.isConnected) return;
    const width=Number(fields.screen.value);
    shell.style.setProperty('--preview-width',width+'px');
    frame.style.width=width+'px';
    if (!shell.clientWidth) return;
    const scale=Math.min(1,shell.clientWidth/width);
    frame.style.transform=`scale(${scale})`;
    const height=Math.ceil(scene.getBoundingClientRect().height);
    frame.style.height=height+'px';
    shell.style.height=(Math.ceil(height*scale)+2)+'px';
    frame.title='Prévia da capa — '+(width===390?'Celular':'Computador');
  }
  function updatePreview() {
    const doc=frame.contentDocument, hero=doc?.querySelector('.hero');
    if (!hero) return;
    const value=current(), image=hero.querySelector('img');
    $('#value-x').textContent=value.x+'%';$('#value-y').textContent=value.y+'%';
    hero.querySelector('h1').innerHTML=coverHeading(value);
    if(image.getAttribute('src')!==(photo||originalPhoto)) image.src=photo||originalPhoto;
    image.alt=value.alt;
    positionCoverImage(image,value);
    const caption=hero.querySelector('figcaption');
    caption.textContent=value.caption;caption.hidden=!value.caption;
    schedulePreview();
  }
  const observer=new ResizeObserver(schedulePreview);
  observer.observe(shell);
  frame.addEventListener('load',()=>{
    updatePreview();
    const doc=frame.contentDocument;
    const scene=doc?.querySelector('.cover-scene');
    if(scene) observer.observe(scene);
    doc?.querySelector('img')?.addEventListener('load',schedulePreview);
    doc?.fonts?.ready.then(()=>{if(form.isConnected) schedulePreview();});
  });
  frame.srcdoc='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+(document.querySelector('link[rel="stylesheet"]')?.outerHTML||'')+'<style>'+css+'html,body{overflow:hidden}body{display:block;min-height:0;pointer-events:none}</style></head><body inert>'+heroMarkup(original)+'</body></html>';
  disconnectPreview=()=>{observer.disconnect();cancelAnimationFrame(previewResize);};
  form.addEventListener('input',e=>{
    if(e.target.name==='screen'){const y=window.scrollY;schedulePreview();requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'}));return;}
    if(e.target.name==='photo')return;
    e.target.setCustomValidity('');
    rememberEdits();
    status.textContent=coverWorkingCopy?'Alterações ainda não salvas.':'Nenhuma alteração pendente.';error.textContent='';
    updatePreview();
  });
  fields.photo.addEventListener('change',async()=>{
    const file=fields.photo.files[0]; if(!file)return;
    const ticket=++selection;loading=true;error.textContent='';status.textContent='Preparando a foto…';$('#photo-state').textContent='Preparando '+file.name+'…';form.querySelectorAll('.cover-ops button').forEach(b=>b.disabled=true);
    try {
      const data=await prepareCoverPhoto(file);
      if(ticket!==selection||!form.isConnected)return;
      photo=data;$('#photo-state').textContent='Foto selecionada: '+file.name;fields.x.value=50;fields.y.value=50;fields.alt.value='';fields.caption.value='';
      rememberEdits();
      status.textContent='Foto pronta. Descreva a imagem e confira o enquadramento.';
      updatePreview();
    } catch {
      if(ticket===selection) { error.textContent='Não foi possível abrir a foto. Tente novamente com uma imagem JPG, PNG ou WebP. Seu texto continua aqui.';status.textContent='A foto anterior continua selecionada.'; }
    } finally { if(ticket===selection){ loading=false;fields.photo.value='';form.querySelectorAll('.cover-ops button').forEach(b=>b.disabled=false);} }
  });
  function persist(next, message) {
    const latest=loadCover();
    if(coverReadError||latest.revision!==Number(form.dataset.revision)) {
      error.textContent=coverReadError?'O navegador não permitiu ler as versões salvas. Verifique o armazenamento antes de tentar novamente.':'A capa mudou em outra aba. Reabra o editor para carregar a versão mais recente.';
      return false;
    }
    try {
      localStorage.setItem(coverKey,JSON.stringify({...next,revision:latest.revision+1}));
    } catch {
      error.textContent='Não foi possível salvar neste navegador. Verifique o espaço disponível ou tente uma foto menor. As edições continuam aqui.';
      return false;
    }
    coverWorkingCopy=null;
    const focusTarget=form.querySelector('[data-cover="draft"]')===document.activeElement?'[data-cover="draft"]':'#cover-form button[type="submit"]';
    render(false);document.querySelector(focusTarget)?.focus({preventScroll:true});notify(message);return true;
  }
  function confirmVersion(restore) {
    const value=restore?state.previous:current(), changes=coverChanges(state.published,value);
    if(!changes.length){error.textContent='A capa já está publicada com esse conteúdo.';return;}
    const title=restore?'Restaurar versão anterior?':'Publicar alterações?';
    show(title,'<p>'+ (restore?'A página inicial voltará a mostrar esta capa.':'A página inicial do piloto passará a mostrar esta capa.')+'</p><div class="cover-summary"><img alt="" width="116" height="85" src="'+(value.photo||originalPhoto)+'"><strong>'+escapeHTML(value.title)+'</strong></div><p>O que muda</p><ul>'+changes.map(c=>'<li>'+c+'</li>').join('')+'</ul><div class="cover-ops"><button class="btn outline" type="button" data-act="close">Voltar</button><button class="btn" type="button" id="confirm-cover">'+(restore?'Restaurar capa':'Confirmar publicação')+'</button></div>');
    $('#confirm-cover').onclick=()=>{
      dialog.close();
      persist({...state,published:value,publishedAt:new Date().toISOString(),previous:state.published,draft:restore?state.draft:null,draftAt:restore?state.draftAt:null},restore?'Versão anterior restaurada.':'Capa publicada no piloto.');
    };
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(loading){error.textContent='Aguarde a preparação da foto.';return;}
    for(const field of [fields.title,fields.alt]){
      if(!field.value.trim()){field.setCustomValidity('Preencha este campo.');field.reportValidity();return;}
    }
    confirmVersion(false);
  };
  form.querySelector('[data-cover="draft"]').onclick=()=>{
    if(loading){error.textContent='Aguarde a preparação da foto.';return;}
    persist({...state,draft:current(),draftAt:new Date().toISOString()},'Rascunho guardado.');
  };
  if($('#restore-cover')) $('#restore-cover').onclick=()=>confirmVersion(true);
  $('#center-crop').onclick=()=>{fields.x.value=50;fields.y.value=50;rememberEdits();updatePreview();status.textContent='Foto centralizada. Alterações ainda não salvas.';};
  $('#enlarge-preview').onclick=()=>{
    const width=Number(fields.screen.value);
    show('Prévia ampliada','<p id="preview-help">Prévia em tamanho real. Use a rolagem horizontal para conferir toda a largura.</p><div class="enlarged-preview" tabindex="0" role="region" aria-label="Prévia ampliada da capa" aria-describedby="preview-help"><iframe title="Capa em tamanho real" sandbox="allow-same-origin" tabindex="-1" style="width:'+width+'px;height:'+frame.style.height+'"></iframe></div>');
    const enlarged=$('.enlarged-preview iframe');enlarged.srcdoc=frame.contentDocument.documentElement.outerHTML;
  };
  if(coverReadError) error.textContent='Não foi possível ler a capa salva. Os dados originais foram preservados. ';
}
function positionCoverImage(image,cover) {
  if (!cover.photo && cover.x===50 && cover.y===56) image.style.removeProperty('object-position');
  else image.style.objectPosition=cover.x+'% '+cover.y+'%';
}

