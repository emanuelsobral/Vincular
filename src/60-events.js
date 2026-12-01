document.addEventListener('keydown',event=>{
  const menu=$('#mobile-menu.open');
  if(event.key!=='Escape'||!menu)return;
  const toggle=$('[aria-controls="mobile-menu"]');
  toggle.click();
  toggle.focus();
});
function notify(message){$('#notice').textContent=message;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#notice').textContent='',3200)}
function validDrive(value){try{const u=new URL(value);return u.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(u.hostname)&&!u.username&&!u.password&&u.pathname.length>1}catch{return false}}
function fileDownload(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function form(id,fields,save){return '<form class="forms" autocomplete="off" id="'+id+'">'+fields+'<p class="error" role="alert"></p><button class="btn">'+save+'</button></form>'}
const fieldTitle='<label>Título<input name="title" maxlength="120" required></label>';
const recipientField='<label>Quem vai receber?<select name="owner" required><option value="">Selecione o destinatário</option>'+profiles.map(p=>'<option value="'+p.id+'">'+p.name+' · '+p.role+'</option>').join('')+'</select></label>';
function methodFields(reply){
 const first=reply?'<option value="text">Escrever resposta</option>':'<option value="article">Artigo do site</option>';
 return '<label>'+(reply?'Como prefere responder?':'Tipo de material')+'<select name="method">'+first+'<option value="file">Anexar arquivo</option><option value="drive">Link do Google Drive</option></select></label><div id="attachment-field"></div>';
}
function syncAttachment(){
 const el=$('#attachment-field');
 const method=$('#modal [name=method]').value;
 const host=el.closest('form');
 const drafts=host.attachmentDrafts ||= {};
 const previous=el.querySelector('input,textarea,select');
 if(previous)drafts[el.dataset.method]={value:previous.value,files:previous.files};
 const fields={
   text:'<label>Sua resposta<textarea name="answer" maxlength="8000" required></textarea></label>',
   article:'<label>Artigo<select name="articleId">'+articles.filter(a=>!a.archived).map(a=>'<option value="'+a.id+'">'+escapeHTML(a.title)+'</option>').join('')+'</select></label>',
   file:'<label>Arquivo de exemplo<input type="file" name="attachment" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp,.docx" required><small>PDF, TXT, imagens ou DOCX. Até 5 MB.</small></label>',
   drive:'<label>Link do Google Drive<input type="url" name="drive" inputmode="url" spellcheck="false" autocomplete="off" placeholder="https://drive.google.com/…" required></label><p class="note">A permissão de leitura é definida no Drive.</p>'
 };
 el.innerHTML=fields[method];el.dataset.method=method;
 const restored=el.querySelector('input,textarea,select'), saved=drafts[method];
 if(saved){if(restored.type==='file'){if(saved.files)restored.files=saved.files;}else restored.value=saved.value;}
 const title=$('#material-form [name=title], #library-form [name=title]');
 if(title){title.required=method!=='article';title.closest('label').hidden=method==='article'}
}
function dispatchForm(task){
 const id=task?'task-form':'material-form';
 const fields=recipientField+(task?fieldTitle:methodFields(false)+fieldTitle)+'<label>'+(task?'Instruções':'Orientação')+'<textarea name="body" required maxlength="1500"></textarea></label>';
 show(task?'Criar tarefa':'Compartilhar material',form(id,'<div class="form-fields">'+fields+'</div><div class="dispatch-review" hidden></div>','Conferir envio'));
 if(!task)syncAttachment();
}
function dispatchStage(f,record){
 const editing=!record;
 f.querySelector('.form-fields').hidden=!editing;
 const summary=f.querySelector('.dispatch-review');
 summary.hidden=editing;
 if(record){
   const p=profiles.find(p=>p.id===record.owner);
   summary.innerHTML='<p class="type">Confira antes de enviar</p><h3>'+escapeHTML(record.title)+'</h3><p>Destinatário: <strong>'+p.name+'</strong> · '+p.role+'</p><p class="reply-text">'+escapeHTML(record.body)+'</p><button type="button" class="under" data-act="edit-dispatch">Editar envio</button>';
 }
 f.dataset.stage=editing?'edit':'confirm';
 const submit=f.querySelector('button:not([type="button"])');
 submit.textContent=editing?'Conferir envio':'Confirmar envio';submit.focus();
}
function replyEvents(reply) {
  const events = [{at:reply.sentAt, kind:'sent'}];
  if (reply.reviewedAt) events.push({at:reply.reviewedAt, kind:'reviewed'});
  return events;
}
function replyHistory(task, patient) {
  const events = (task.previousEvents || []).concat(replyEvents(task.reply));
  const author = patient ? 'Você' : escapeHTML(ownerName(task));
  const items = events.map((event, index) => {
    let label = author + (index ? ' substituiu a resposta' : ' enviou a resposta');
    if (event.kind === 'reviewed') label = 'Danielle revisou a resposta';
    return '<li>'+label+' em <time datetime="'+event.at+'">'+formatDate(event.at)+'</time></li>';
  });
  return '<h3 class="group-heading">Histórico da tarefa</h3><ol class="task-history">'+items.join('')+'</ol>';
}
function replyView(t,i,patient){
 const r=t.reply;
 const details=r.method==='text'?'<p class="reply-text">'+escapeHTML(r.text)+'</p>':r.file?'<p>'+escapeHTML(r.file.name)+'</p>'+action('open-reply','Baixar arquivo',i):'<p class="reply-text">'+escapeHTML(r.url)+'</p>'+action('open-reply','Abrir link do Drive',i);
 const history=replyHistory(t,patient);
 const next=patient?action('replace','Substituir devolução',i):r.reviewedAt?'':action('mark-reviewed','Marcar como revisada',i);
 show(t.title,'<p class="type">'+escapeHTML(ownerName(t))+' · '+taskStatus(t)+'</p>'+details+history+'<div class="dialog-acts">'+next+'</div>');
}
function replyForm(t,i){
 show(t.title,'<p>'+escapeHTML(t.body)+'</p>'+form('reply-form',methodFields(true),'Entregar resposta'));
 $('#reply-form').dataset.index=tasks[i].id;syncAttachment();
 if(t.reply?.method==='text')$('#modal [name=answer]').value=t.reply.text;
}
document.addEventListener('change',e=>{if(e.target.name==='method')syncAttachment()});
document.addEventListener('input',e=>{if(e.target.hasAttribute('aria-invalid')){e.target.removeAttribute('aria-invalid');e.target.removeAttribute('aria-describedby');}});
document.addEventListener('click',async e=>{
 if(e.target.closest('.skip')){e.preventDefault();main.focus();main.scrollIntoView({block:'start'});return}
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,i=taskActions.has(a)?tasks.findIndex(t=>t.id===b.dataset.index):materialActions.has(a)?materials.findIndex(m=>m.id===b.dataset.index):Number(b.dataset.index);
 const {route,profile}=currentSpace(),pro=!window.VINCULAR_PUBLIC&&route==='painel',patient=!window.VINCULAR_PUBLIC&&route==='meu-espaco';
 const t=tasks[i],m=materials[i];
 const canRead=r=>r&&(pro||(patient&&r.owner===profile?.id));
 if(a==='menu'){const open=$('#mobile-menu').classList.toggle('open');b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Fechar menu':'Abrir menu')}
 if(a==='close')dialog.close();
 if(a==='material'&&canRead(m)){
   const button=m.file?action('download-material','Baixar arquivo',i):m.url?action('material-link','Abrir link do Drive',i):m.guide?action('download-guide','Baixar guia de exemplo',i):'';
   show(m.title,'<p>'+escapeHTML(m.body)+'</p>'+button);
 }
 if(a==='download-guide'&&canRead(m)&&m.guide)fileDownload(new Blob(['Guia de boas-vindas · Vincular\n\nConsulte arquivos em Meus materiais e responda às atividades em Minhas tarefas.\nMaterial demonstrativo.'],{type:'text/plain;charset=utf-8'}),'Guia-de-boas-vindas.txt');
 if(a==='download-material'&&canRead(m)&&m.file)fileDownload(m.file,m.file.name);
 if(a==='material-link'&&canRead(m)&&m.url)window.open(m.url,'_blank','noopener,noreferrer');
 if(a==='add-material'&&pro)dispatchForm(false);
 if(a==='add-task'&&pro)dispatchForm(true);
 if(a==='edit-dispatch'&&pro)dispatchStage(b.closest('form'),null);
 if(a==='add-article'&&pro)show('Criar artigo de exemplo',form('article-form',fieldTitle+'<label>Tema<input name="category" required maxlength="60"></label><label>Texto<textarea name="body" required maxlength="8000"></textarea></label>'+articleMetadataFields(),'Publicar no piloto'));
 if((a==='reply'||a==='replace')&&patient&&canRead(t)){if(t.reply&&a!=='replace')replyView(t,i,true);else replyForm(t,i)}
 if(a==='task-preview'&&pro&&t){if(t.reply)replyView(t,i,false);else show(t.title,'<p>'+escapeHTML(t.body)+'</p><p class="pilot">Aguardando resposta de '+ownerName(t)+'.</p>')}
 if(a==='open-reply'&&canRead(t)&&t.reply){if(t.reply.file)fileDownload(t.reply.file,t.reply.file.name);else if(t.reply.url)window.open(t.reply.url,'_blank','noopener,noreferrer')}
 if(a==='mark-reviewed'&&pro&&t?.reply&&!t.reply.reviewedAt){const old=t.reply.reviewedAt;try{t.reply.reviewedAt=new Date().toISOString();await savePilot();render(false);replyView(t,i,false);notify('Devolução marcada como revisada.');}catch(err){t.reply.reviewedAt=old;notify(err.message);}}
});
function readSubmission(d){
 const method=d.get('method');
 if(method==='text'){
   const text=String(d.get('answer')||'').trim();
   if(!text)throw Error('Escreva sua resposta antes de entregar.');
   return {method,text};
 }
 if(method==='file'){
   const file=d.get('attachment');
   if(!file?.name)throw Error('Escolha um arquivo de exemplo.');
   validateAttachment(file);
   return {method,file};
 }
 if(method==='drive'){
   const url=String(d.get('drive')||'').trim();
   if(!validDrive(url))throw Error('Use um link HTTPS de drive.google.com ou docs.google.com.');
   return {method,url};
 }
 if(method==='article'){
   const raw=d.get('articleId'),articleId=String(raw);
   if(raw===null||!articleById(articleId)||articleById(articleId).archived)throw Error('Selecione um artigo.');
   return {method,articleId};
 }
 throw Error('Escolha a forma de envio.');
}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['reply-form','article-form','task-form','material-form'].includes(f.id)||window.VINCULAR_PUBLIC)return;e.preventDefault();
 const before=pilotSnapshot();
 const d=new FormData(f),{route,profile}=currentSpace();
 const title=String(d.get('title')||'').trim(),body=String(d.get('body')||'').trim();
 let message;
 try{
   if(f.id==='reply-form'){
     const index=tasks.findIndex(t=>t.id===f.dataset.index),t=tasks[index];
     if(route!=='meu-espaco'||t?.owner!==profile?.id)return;
     const reply=readSubmission(d);
     if(reply.method==='article')return;
     if(t.reply) t.previousEvents=(t.previousEvents || []).concat(replyEvents(t.reply));
     t.reply={...reply,sentAt:new Date().toISOString(),reviewedAt:null};
     await savePilot();render(false);replyView(t,index,true);notify('Resposta entregue a Danielle.');return;
   }
   if(route!=='painel')return;
   if(f.id==='article-form'){
     const category=String(d.get('category')||'').trim();
     if(!title||!body||!category)throw Error('Preencha todos os campos.');
     articles.push({id:recordId('article'),title,cat:category,paragraphs:body.split(/\n+/).filter(Boolean),...readArticleMetadata(d)});message='Artigo publicado no piloto.';
   }else{
     const owner=d.get('owner');
     if(!profiles.some(p=>p.id===owner))throw Error('Escolha quem vai receber o envio.');
     const task=f.id==='task-form';
     if(!task&&f.id!=='material-form')return;
     const asset=task?{}:readSubmission(d);
     const record={owner,title:asset.method==='article'?articleById(asset.articleId).title:title,body,...asset};
     if(!record.title||!body)throw Error('Preencha o título e a orientação.');
     if(f.dataset.stage!=='confirm'){dispatchStage(f,record);return}
     if(task)tasks.push({...record,id:recordId('task'),reply:null});
     else materials.push({...record,id:recordId('material'),kind:{file:'Arquivo',drive:'Link do Drive',article:'Artigo'}[asset.method]});
     message='Envio confirmado para '+ownerName(record)+'.';
   }
   await savePilot();
 }catch(error){
   applyPilot(before);
   const message=f.querySelector('.error');message.id=f.id+'-error';message.textContent=error.message;
   const target=f.querySelector('[name=drive], [name=answer], [name=attachment]') || [...f.querySelectorAll('[required]')].find(input=>!input.value.trim());
   if(target){target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby',message.id);target.focus();}
   return
 }
 dialog.close();render(false);notify(message);
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
window.addEventListener('hashchange',()=>render());
loadPilot().then(()=>{if(window.VINCULAR_PUBLIC){articles.splice(0,articles.length,...(window.VINCULAR_CONTENT?.articles||[]).filter(a=>a.reviewed&&!a.archived));}render(false);if(pilotStorageError)notify(pilotStorageError);});
