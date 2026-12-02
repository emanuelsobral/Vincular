function entry(pro){
 const choice = pro ? '<a class="btn" href="#painel/materiais">Entrar na demonstração</a>' :
   '<div class="profiles">'+profiles.map(p=>'<a class="profile-choice" href="#meu-espaco/'+p.id+'/materiais">'+icon('user')+'<span><strong>'+p.name+'</strong><small>'+p.role+'</small></span>'+icon('arrow')+'</a>').join('')+'</div>';
 return page('<div class="entry"><div class="kicker">Acesso de demonstração</div><h1>'+(pro?'Painel da Danielle':'Área do paciente')+'</h1><p>'+(pro?'Compartilhe materiais, proponha tarefas e revise as respostas.':'Escolha um perfil fictício para ver o que Danielle compartilhou com essa pessoa.')+'</p>'+choice+'<p class="meta">Use exemplos fictícios. Os dados e anexos ficam neste navegador. Exporte uma cópia em Dados e cópias. Nada é enviado a outros aparelhos.</p></div>');
}
const taskActions=new Set(['reply','replace','task-preview','open-reply','mark-reviewed']);
const materialActions=new Set(['material','download-material','material-link','download-guide']);
const action=(act,label,i)=>'<button type="button" class="btn outline" data-act="'+act+'" data-index="'+(taskActions.has(act)?tasks[i]?.id:materialActions.has(act)?materials[i]?.id:i)+'">'+label+'</button>';
function recordRow(row,html){return '<div data-record="'+row.id+'" data-owner="'+row.owner+'" data-status="'+(!row.reply?'pending':row.reply.reviewedAt?'reviewed':'delivered')+'">'+html+'</div>';}
function item(type,title,desc,button){return '<div class="item"><div><span class="type">'+escapeHTML(type)+'</span><h3>'+escapeHTML(title)+'</h3><p>'+escapeHTML(desc)+'</p></div>'+button+'</div>'}
function portal(pro,tab,articleId){
 const {root,profile}=currentSpace();
 const tabs=pro?[['materiais','Materiais','book'],['tarefas','Tarefas','task'],['devolucoes','Devoluções','mail'],['blog','Artigos','file'],['biblioteca','Biblioteca','book'],['dados','Dados e cópias','file'],['editar','Editar meu site','arch']]:[['materiais','Meus materiais','book'],['tarefas','Minhas tarefas','task']];
 const picked=tabs.find(t=>t[0]===tab)||tabs[0];tab=picked[0];
 const visible=r=>!r.archived&&(pro||r.owner===profile?.id);
 let content='',desc='',featured='';
 if(tab==='materiais'){
   desc=pro?'Escolha a pessoa que receberá cada arquivo ou leitura.':'Arquivos e leituras que Danielle compartilhou com você.';
   if(pro)content+=action('add-material','Compartilhar material',0);
   const rows=materials.map((m,i)=>{
     if(!visible(m))return '';
     const open=m.articleId!==undefined?'<a class="btn outline" href="#'+root+'/materiais/'+articleSlug(m.articleId)+'">Ler artigo</a>':action('material','Abrir',i);
     return recordRow(m,item(pro?ownerName(m)+' · '+m.kind:m.kind,m.title,m.body,open)+(pro?managementTools('materials',m):''));
   }).join('');
   content+=rows||'<p class="empty">Seus materiais aparecerão aqui.</p>';
   const index=tasks.findIndex(t=>t.owner===profile.id&&!t.reply);
   if(!pro&&index>=0)featured='<div class="next-task"><div><span>'+icon('task')+'Tarefa para responder</span><h2>'+escapeHTML(tasks[index].title)+'</h2></div>'+action('reply','Abrir tarefa',index)+'</div>';
 }
 if(tab==='tarefas'){
   desc=pro?'Proponha uma atividade e acompanhe a entrega.':'Abra uma atividade para responder ou consultar sua entrega.';
   if(pro)content+=action('add-task','Criar tarefa',0);
   const rows=tasks.map((t,i)=>visible(t)?recordRow(t,item((pro?ownerName(t)+' · ':'')+taskStatus(t),t.title,t.reply?'Entregue em '+formatDate(t.reply.sentAt):t.body,action(pro?'task-preview':'reply',pro?'Ver tarefa':t.reply?'Ver devolução':'Responder',i))+(pro?managementTools('tasks',t):'')):'').join('');
   content+=rows||'<p class="empty">Danielle ainda não enviou tarefas para este perfil.</p>';
 }
 if(tab==='devolucoes'){
   desc='Confira o que chegou e registre a revisão.';
   for(const reviewed of [false,true]){
     const rows=tasks.map((t,i)=>!t.archived&&t.reply&&Boolean(t.reply.reviewedAt)===reviewed?recordRow(t,item(ownerName(t),t.title,'Entregue em '+formatDate(t.reply.sentAt),action('task-preview',reviewed?'Ver devolução':'Revisar',i))):'').join('');
     if(rows)content+='<h3 class="group-heading">'+(reviewed?'Revisadas':'Para revisar')+'</h3>'+rows;
   }
   if(!content)content='<p class="empty">As respostas às tarefas aparecerão aqui.</p>';
 }
 if(tab==='blog'){desc='Experimente publicar uma leitura no site da Vincular.';content=action('add-article','Criar artigo de exemplo',0)+articles.filter(a=>!a.archived).map(a=>'<div class="item"><a class="under" href="#painel/blog/'+articleSlug(a.id)+'">'+escapeHTML(a.title)+'</a>'+managementTools('articles',a)+'</div>').join('')}
 let body=featured+'<h2 class="work-title">'+picked[1]+'</h2><p class="work-desc">'+desc+'</p>'+(pro&&['materiais','tarefas','devolucoes'].includes(tab)?filterTools():'')+content;
 if(articleId!==undefined&&(tab==='materiais'||tab==='blog')){
   const id=String(articleId),backPath=root+'/'+tab;
   const available=articleById(id)&&!articleById(id).archived&&(tab==='blog'||materials.some(m=>String(m.articleId)===id&&visible(m)));
   body=available?reading(articleById(id),backPath,'Voltar para '+picked[1],'h2'):'<p class="empty">Esta leitura está indisponível. <a class="under" href="#'+backPath+'">Voltar para '+picked[1]+'</a></p>';
 }
 if(pro&&tab==='biblioteca')body=libraryPage();
 if(pro&&tab==='dados')body=dataPage();
 if(pro && tab==='editar'){const section=currentSpace().detail;body=section==='pagina-inicial'?coverEditor():['apresentacao','atendimentos','contato'].includes(section)?siteEditor(section):coverOverview();}
 const side=tabs.map(([k,n,ic])=>'<a href="#'+root+'/'+k+'" '+(k===tab?'aria-current="page"':'')+'>'+icon(ic)+n+'</a>').join('');
 const switcher=pro?'':'<a class="back" href="#paciente">Trocar perfil de demonstração</a>';
 return page('<div class="page-head"><div class="kicker">'+(pro?'Vincular · Espaço profissional':'Área do paciente · '+profile.role)+'</div><h1>'+(pro?'Painel da Danielle':profile.name)+'</h1>'+switcher+'</div><div class="workspace"><nav class="side" aria-label="Área reservada"><span class="meta">Navegação</span>'+side+'</nav><section>'+body+'</section></div>');
}
function show(title,html){
  $('#modal').innerHTML='<div class="modal-heading"><h2 id="modal-heading" tabindex="-1">'+escapeHTML(title)+'</h2><button class="icon-btn close" type="button" data-act="close" aria-label="Fechar">'+icon('close')+'</button></div>'+html;
  if(!dialog.open)dialog.showModal();
  $('#modal-heading').focus({preventScroll:true});
  dialog.scrollTop=0;
}
let leaveTimer=0,leaveScroll=false;
const calmMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
/* Anima a saída do conteúdo atual e só depois desenha a nova rota. */
function render(scroll=true){
  clearTimeout(leaveTimer);
  if(main.dataset.leave){delete main.dataset.leave;const s=scroll||leaveScroll;leaveScroll=false;renderNow(s);return;}
  if(!scroll||calmMotion.matches||!main.firstElementChild){renderNow(scroll);return;}
  const {route}=currentSpace();
  const role={profissional:'painel',paciente:'meu-espaco',painel:'painel','meu-espaco':'meu-espaco'}[route];
  const links=[...main.querySelectorAll('.side a')];
  let kind='page';
  if(role&&links.length&&main.dataset.space===role){renderNow(scroll);return;}
  main.dataset.leave=kind;leaveScroll=true;
  leaveTimer=setTimeout(()=>{delete main.dataset.leave;leaveScroll=false;renderNow(true);},kind==='page'?180:170);
}
function renderNow(scroll=true){
 if(window.VINCULAR_PUBLIC&&/^#(invite_token|recovery_token|confirmation_token|access_token)=/.test(location.hash)){location.replace('/portal/'+location.hash);return;}
 if(disconnectPreview){disconnectPreview();disconnectPreview=null;}
 const {route,tab:sub,detail,id,invalidProfile}=currentSpace();let view;
 const entryPage = route === 'profissional' || route === 'paciente';
 const role = {profissional:'painel',paciente:'meu-espaco',painel:'painel','meu-espaco':'meu-espaco'}[route];
 renderFrame(role, entryPage, route === 'atendimento' ? sub : undefined);
 if(window.VINCULAR_PUBLIC&&['painel','meu-espaco','profissional','paciente'].includes(route))view=page('<h1>Acesso indisponível</h1><p>O portal ainda não está disponível. Entre em contato com Danielle.</p>'+whatsappButton());
 else if(invalidProfile)view=page('<h1>Perfil indisponível</h1><p>Escolha um perfil de demonstração para continuar.</p><a class="btn" href="#paciente">Escolher perfil</a>');
 else if(route==='atendimentos')view=page(back+'<div class="page-head"><h1>Atendimentos</h1><p class="intro">Conheça os atendimentos para crianças, adolescentes, adultos e a orientação parental.</p></div>'+cards('h2')+'<div class="item"><div><h2 class="work-title">Orientação parental</h2><p>Para pais e responsáveis que buscam apoio nas questões do dia a dia com crianças e adolescentes.</p></div><a class="btn outline" href="#atendimento/orientacao-parental">Conhecer a orientação parental</a></div>');
 else if(route==='atendimento'&&services.some(s=>s.slug===sub))view=service({...services.find(s=>s.slug===sub),...siteContent().services.find(s=>s.slug===sub)});
 else if(route==='contato')view=contactPage();
 else if(route==='sobre')view=about();
 else if(route==='conteudos')view=page(back+'<div class="page-head readings-head"><div class="readings-heading"><div class="kicker">Conteúdos</div>'+careScene('leitura','detail-scene')+'</div><h1>Leituras para o cotidiano</h1><p class="intro">Reflexões sobre cuidado, vínculos e desenvolvimento.</p></div>'+articleList());
 else if(route==='leitura'&&articleById(sub)&&!articleById(sub).archived)view=page(reading(articleById(sub),'conteudos','Todos os conteúdos','h1'));
 else if(route==='profissional'||route==='paciente')view=entry(route==='profissional');
 else if(route==='painel'||route==='meu-espaco')view=portal(route==='painel',sub,detail==='leitura'?id:undefined);
 else if(!route||route==='inicio')view=home();
 else view=page('<h1>Conteúdo indisponível</h1><p>Este endereço não corresponde a uma página disponível.</p><a class="btn" href="#inicio">Voltar ao início</a>');
 const wasWorkspace=Boolean(main.querySelector('.workspace'));
 const tabIndex=()=>[...main.querySelectorAll('.side a')].findIndex(a=>a.hasAttribute('aria-current'));
 const prevTab=tabIndex();
 const sameSpace=main.dataset.space===(role || '');
 main.dataset.space=role || '';
 main.dataset.enter=(!route || route==='inicio')?'home':scroll && role && sameSpace && wasWorkspace?'tab':(scroll || window.VINCULAR_PUBLIC)?'page':'';
 careObserver?.disconnect();
 main.innerHTML=view;
 if(window.VINCULAR_PUBLIC)for(const a of document.querySelectorAll('a[href^="#"]')){
   const hash=a.getAttribute('href').slice(1);
   if(['inicio','atendimentos','sobre','conteudos','contato'].includes(hash)||/^(atendimento|leitura)\/[a-zA-Z0-9-]+$/.test(hash))a.setAttribute('href',hash==='inicio'?'/':'/'+hash+'/');
 }
 const nextTab=tabIndex();
 main.dataset.dir=main.dataset.enter==='tab'&&prevTab>=0&&nextTab>=0&&nextTab!==prevTab?(nextTab>prevTab?'next':'prev'):'';
 main.querySelectorAll('.care-card,.service-start,.readings-head,.about-note').forEach(card => careObserver?.observe(card));
 document.title=(main.querySelector('h1')?.innerText.replace(/\n/g,' ')||'Início')+' · Vincular';
 if($('#cover-form')) mountCoverEditor();
 if($('#site-form'))mountSiteEditor();
 if($('#blocks-stage'))mountInfanciaBlocks();
 mountFilters();
 if(scroll){
   if(dialog.open)dialog.close();
   window.scrollTo({top:0,behavior:'instant'});
   const heading=main.querySelector('.workspace .work-title, .workspace section h2') || main.querySelector('h1') || main;
   heading.tabIndex=-1;
   heading.focus({preventScroll:true});
   if(role && sameSpace && wasWorkspace && window.matchMedia('(max-width:780px)').matches){
     heading.scrollIntoView({block:'nearest',behavior:'instant'});
   }
 }
}
