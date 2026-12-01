function articleMetadataFields(a={}){
  return editField('Autoria','author',a.author||'',120)+editField('Origem ou publicação','source',a.source||'',200)+editField('Link da fonte (HTTPS)','sourceUrl',a.sourceUrl||'',500,0,'url')+editField('Publicado em — data original','publishedAt',a.publishedAt||'',10,0,'date')+editField('Postado em — inclusão na Vincular','postedAt',a.postedAt||new Date().toISOString().slice(0,10),10,0,'date')+'<label><input type="checkbox" name="reviewed" '+(a.reviewed?'checked':'')+'> Texto revisado e autorizado para o site público</label>';
}
function readArticleMetadata(d){
  const result={};for(const key of ['author','source','sourceUrl','publishedAt','postedAt'])result[key]=String(d.get(key)||'').trim();
  if(result.sourceUrl&&!safeHTTPS(result.sourceUrl))throw Error('Use um endereço HTTPS para a fonte.');
  for(const key of ['publishedAt','postedAt'])if(result[key]&&(!/^\d{4}-\d{2}-\d{2}$/.test(result[key])||!Number.isFinite(Date.parse(result[key]))))throw Error('Informe uma data válida.');
  result.reviewed=d.get('reviewed')==='on';return result;
}
function articleMetadata(a){
  const date=v=>new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC'}).format(new Date(v));
  const rows=[a.author&&'Autoria: '+escapeHTML(a.author),a.source&&'Origem: '+escapeHTML(a.source),a.publishedAt&&'Publicado em '+date(a.publishedAt),a.postedAt&&'Postado em '+date(a.postedAt)].filter(Boolean);
  return (rows.length?'<p class="meta">'+rows.join(' · ')+'</p>':'')+(a.sourceUrl&&safeHTTPS(a.sourceUrl)?'<p><a class="under" href="'+escapeHTML(a.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Consultar fonte original</a></p>':'');
}
function managementTools(type,row){return '<div class="record-tools"><button type="button" class="under" data-manage="edit" data-type="'+type+'" data-id="'+row.id+'">Editar</button><button type="button" class="under" data-manage="archive" data-type="'+type+'" data-id="'+row.id+'">'+(row.archived?'Reativar':'Arquivar')+'</button></div>';}
function libraryPage(){
  return '<h2 class="work-title">Biblioteca de materiais</h2><p class="work-desc">Guarde uma orientação uma vez e escolha os destinatários em cada envio.</p><button class="btn" type="button" data-manage="new-library">Guardar material na biblioteca</button>'+library.filter(r=>!r.archived).map(r=>item(r.kind,r.title,r.body,'<button class="btn outline" type="button" data-manage="send-library" data-id="'+r.id+'">Compartilhar</button>')+managementTools('library',r)).join('')+(library.some(r=>!r.archived)?'':'<p class="empty">Nenhum material guardado. Comece por uma leitura, arquivo ou link.</p>');
}
function dataPage(){
  return '<h2 class="work-title">Dados e cópias</h2><p class="work-desc">Demonstração local: use somente dados fictícios. Uma cópia inclui registros e anexos deste navegador.</p>'+(pilotStorageError?'<p class="error">'+escapeHTML(pilotStorageError)+'</p>':'')+'<div class="cover-ops"><button type="button" class="btn" data-manage="export">Exportar cópia completa</button><button type="button" class="btn outline" data-manage="export-site">Exportar conteúdo do site</button></div><form class="forms" id="restore-data"><label>Restaurar cópia JSON<input type="file" name="backup" accept="application/json,.json" required></label><p class="error" role="alert"></p><button class="btn outline">Conferir restauração</button></form><h3>Arquivados</h3>'+Object.entries({articles,materials,tasks,library}).map(([type,rows])=>rows.filter(r=>r.archived).map(r=>'<div class="item"><strong>'+escapeHTML(r.title)+'</strong>'+managementTools(type,r)+'</div>').join('')).join('');
}
const collections={articles,materials,tasks,library};
function filterTools(){return '<form class="filter-tools" role="search"><label>Buscar<input type="search" name="query" placeholder="Título ou orientação"></label><label>Pessoa<select name="person"><option value="">Todas</option>'+profiles.map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join('')+'</select></label><label>Situação<select name="status"><option value="">Todas</option><option value="pending">Aguardando resposta</option><option value="delivered">Para revisar</option><option value="reviewed">Revisadas</option></select></label><p role="status" class="filter-count"></p></form>';}
function mountFilters(){
  const f=$('.filter-tools');if(!f)return;
  f.onsubmit=e=>e.preventDefault();
  f.oninput=f.onchange=()=>{
    let count=0;for(const row of main.querySelectorAll('[data-record]')){
      const matches=row.textContent.toLocaleLowerCase('pt-BR').includes(f.elements.query.value.toLocaleLowerCase('pt-BR'))&&(!f.elements.person.value||row.dataset.owner===f.elements.person.value)&&(!f.elements.status.value||row.dataset.status===f.elements.status.value);
      row.hidden=!matches;if(matches)count++;
    }
    f.querySelector('.filter-count').textContent=count+' registro'+(count===1?'':'s');
  };f.oninput();
}
function manageEdit(type,row){
  const fields=editField('Título','title',row.title,120)+(type==='articles'?editField('Tema','category',row.cat,60)+editField('Texto','body',row.paragraphs.join('\n\n'),8000,8)+articleMetadataFields(row):editField('Orientação','body',row.body,1500,5));
  show('Editar registro',form('manage-form',fields,'Salvar alterações'));
  const f=$('#manage-form');f.dataset.type=type;f.dataset.id=row.id;
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-manage]');if(!b||currentSpace().route!=='painel')return;
  const {manage:act,type,id}=b.dataset,rows=collections[type],row=rows?.find(r=>r.id===id);
  if(act==='edit'&&row)manageEdit(type,row);
  if(act==='archive'&&row){
    show(row.archived?'Reativar registro?':'Arquivar registro?','<p>'+escapeHTML(row.title)+'</p><p>O registro será preservado na cópia local. Arquivados podem ser reativados em Dados e cópias.</p><button class="btn" type="button" id="confirm-archive">Confirmar</button>');
    $('#confirm-archive').onclick=async()=>{const old=row.archived;try{row.archived=!old;await savePilot();dialog.close();render(false);notify('Registro atualizado.');}catch(err){row.archived=old;notify(err.message);}};
  }
  if(act==='new-library'){show('Guardar material',form('library-form',methodFields(false)+fieldTitle+'<label>Orientação<textarea name="body" required maxlength="1500"></textarea></label>','Guardar material'));syncAttachment();}
  if(act==='send-library'){
    const r=library.find(r=>r.id===id);if(!r)return;
    show('Compartilhar material',form('library-send','<div class="form-fields">'+recipientField+'<p><strong>'+escapeHTML(r.title)+'</strong></p>'+editField('Orientação para esta pessoa','body',r.body,1500,4)+'</div><div class="dispatch-review" hidden></div>','Conferir envio'));
    $('#library-send').dataset.id=id;
  }
  if(act==='export'){try{await exportPilot();}catch(err){notify('Não foi possível exportar: '+err.message);}}
  if(act==='export-site')fileDownload(new Blob([JSON.stringify({version:1,site:loadSite().published,cover:loadCover().published,articles:articles.filter(a=>!a.archived)})],{type:'application/json'}),'vincular-site.json');
});
document.addEventListener('submit',async e=>{
  const f=e.target;if(!['manage-form','library-form','library-send','restore-data'].includes(f.id))return;
  e.preventDefault();if(currentSpace().route!=='painel')return;
  const d=new FormData(f),before=pilotSnapshot(),error=f.querySelector('.error');
  try{
    if(f.id==='restore-data'){
      const backup=await decodeBackup(d.get('backup'));
      show('Restaurar esta cópia?','<p>Os registros locais serão substituídos: '+backup.data.articles.length+' artigos, '+backup.data.tasks.length+' tarefas e '+backup.data.materials.length+' materiais. Exporte a cópia atual antes de continuar.</p><button class="btn" id="confirm-backup" type="button">Restaurar cópia</button><p role="alert" class="error"></p>');
      $('#confirm-backup').onclick=async()=>{
        const oldSite=localStorage.getItem(siteKey),oldCover=localStorage.getItem(coverKey);
        try{
          if(backup.site)localStorage.setItem(siteKey,backup.site);
          if(backup.cover)localStorage.setItem(coverKey,backup.cover);
          applyPilot({...backup.data,revision:pilotRevision});await savePilot();siteWorkingCopy=null;coverWorkingCopy=null;dialog.close();render(false);notify('Cópia restaurada.');
        }catch(err){applyPilot(before);try{for(const [key,value] of [[siteKey,oldSite],[coverKey,oldCover]]){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}}catch{}$('#modal .error').textContent=err.message;}
      };return;
    }
    if(f.id==='manage-form'){
      const row=collections[f.dataset.type].find(r=>r.id===f.dataset.id);if(!row)throw Error('Registro indisponível.');
      const title=String(d.get('title')).trim(),body=String(d.get('body')).trim();if(!title||!body)throw Error('Preencha o título e o texto.');
      row.title=title;
      if(f.dataset.type==='articles')Object.assign(row,{cat:String(d.get('category')).trim(),paragraphs:body.split(/\n+/).filter(Boolean)},readArticleMetadata(d));else row.body=body;
    }
    if(f.id==='library-form'){
      const asset=readSubmission(d),title=asset.method==='article'?articleById(asset.articleId).title:String(d.get('title')).trim(),body=String(d.get('body')).trim();
      if(!title||!body)throw Error('Preencha o título e a orientação.');
      library.push({id:recordId('library'),title,body,...asset,kind:{file:'Arquivo',drive:'Link do Drive',article:'Artigo'}[asset.method]});
    }
    if(f.id==='library-send'){
      const original=library.find(r=>r.id===f.dataset.id),owner=d.get('owner'),body=String(d.get('body')).trim();
      if(!original||!profiles.some(p=>p.id===owner)||!body)throw Error('Escolha a pessoa e preencha a orientação.');
      if(f.dataset.stage!=='confirm'){
        dispatchStage(f,{...original,owner,body});return;
      }
      materials.push({...original,id:recordId('material'),owner,body,archived:false});
    }
    await savePilot();dialog.close();render(false);notify('Alteração salva neste navegador.');
  }catch(err){applyPilot(before);error.textContent=err.message;error.tabIndex=-1;error.focus();}
});
