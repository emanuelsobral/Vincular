// Demo persistence: structured-clone preserves File objects in IndexedDB.
const pilotKey='vincular-pilot';
const library=[];
let pilotRevision=0,pilotDatabase,pilotStorageError='';
const recordId=prefix=>prefix+'-'+crypto.randomUUID();
for(const [name,rows] of Object.entries({article:articles,material:materials,task:tasks}))rows.forEach((row,i)=>row.id=String(i));
function articleById(id){return articles.find(a=>a.id===String(id));}
function pilotSnapshot(){return structuredClone({version:1,revision:pilotRevision,articles,materials,tasks,library});}
function validatePilot(s){
  if(!s||s.version!==1||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error('Versão de dados não reconhecida.');
  for(const key of ['articles','materials','tasks','library']){
    const rows=s[key];
    if(!Array.isArray(rows)||rows.length>3000)throw Error('Quantidade de registros inválida.');
    const ids=new Set();
    for(const r of rows){
      if(!r||typeof r.id!=='string'||!/^[a-zA-Z0-9-]{1,90}$/.test(r.id)||ids.has(r.id)||typeof r.title!=='string'||r.title.length>120)throw Error('Registro inválido.');
      ids.add(r.id);
      if(key==='articles'){
        if(typeof r.cat!=='string'||r.cat.length>60||!Array.isArray(r.paragraphs)||r.paragraphs.some(p=>typeof p!=='string')||r.paragraphs.join('\n').length>8000)throw Error('Artigo inválido.');
        for(const key of ['author','source','sourceUrl'])if(r[key]!==undefined&&(typeof r[key]!=='string'||r[key].length>500))throw Error('Fonte inválida.');
        if(r.sourceUrl&&!safeHTTPS(r.sourceUrl))throw Error('Fonte inválida.');
        for(const key of ['publishedAt','postedAt'])if(r[key]&&(!/^\d{4}-\d{2}-\d{2}$/.test(r[key])||!Number.isFinite(Date.parse(r[key]))))throw Error('Data de artigo inválida.');
      }else if(typeof r.body!=='string'||r.body.length>1500)throw Error('Orientação inválida.');
      if(['tasks','materials'].includes(key)&&!profiles.some(p=>p.id===r.owner))throw Error('Destinatário inválido.');
      for(const asset of [r,r.reply].filter(Boolean)){
        if(asset.url&&!validDrive(asset.url))throw Error('Link de arquivo inválido.');
        if(asset.file)validateAttachment(asset.file);
        if(asset.text&&(typeof asset.text!=='string'||asset.text.length>8000))throw Error('Resposta inválida.');
      }
    }
  }
  return s;
}
function applyPilot(s){
  validatePilot(s);
  for(const [key,rows] of Object.entries({articles,materials,tasks,library}))rows.splice(0,rows.length,...s[key]);
  pilotRevision=s.revision;
}
async function loadPilot(){
  if(window.VINCULAR_PUBLIC)return;
  try{
    pilotDatabase=await new Promise((resolve,reject)=>{
      const req=indexedDB.open(pilotKey,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('state');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    const value=await new Promise((resolve,reject)=>{
      const req=pilotDatabase.transaction('state').objectStore('state').get('current');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    if(value)applyPilot(value);
  }catch{pilotStorageError='Não foi possível recuperar os dados locais. Exporte uma cópia antes de limpar o armazenamento.';}
}
async function savePilot(){
  if(pilotStorageError||!pilotDatabase)throw Error('Armazenamento local indisponível. Sua alteração não foi gravada.');
  const snapshot=pilotSnapshot();snapshot.revision++;validatePilot(snapshot);
  await new Promise((resolve,reject)=>{
    const tx=pilotDatabase.transaction('state','readwrite'), store=tx.objectStore('state');
    let conflict=false;
    const read=store.get('current');
    read.onsuccess=()=>{
      if(read.result&&read.result.revision!==pilotRevision){conflict=true;tx.abort();return;}
      store.put(snapshot,'current');
    };
    tx.oncomplete=resolve;
    tx.onabort=tx.onerror=()=>reject(Error(conflict?'Outra aba alterou os dados. Recarregue antes de tentar novamente.':'Não foi possível salvar. Verifique o espaço do navegador.'));
  });
  pilotRevision=snapshot.revision;
}
function validateAttachment(file){
  if(!(file instanceof Blob)||!file.name||!file.size)throw Error('Escolha um arquivo não vazio.');
  if(file.size>5*1024*1024)throw Error('O arquivo deve ter no máximo 5 MB.');
  if(!/\.(pdf|txt|png|jpe?g|webp|docx)$/i.test(file.name))throw Error('Use PDF, TXT, PNG, JPG, WebP ou DOCX.');
}
function encodeFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:file.name,type:file.type,data:reader.result});reader.onerror=reject;reader.readAsDataURL(file);});}
async function exportPilot(){
  const data=pilotSnapshot();
  for(const rows of [data.materials,data.tasks,data.library])for(const row of rows)for(const asset of [row,row.reply].filter(Boolean))if(asset.file)asset.file=await encodeFile(asset.file);
  const backup={format:'vincular-demo',version:1,createdAt:new Date().toISOString(),data,site:localStorage.getItem('vincular.site.v1'),cover:localStorage.getItem(coverKey)};
  fileDownload(new Blob([JSON.stringify(backup)],{type:'application/json'}),'vincular-backup.json');
}
async function decodeBackup(file){
  if(file.size>35*1024*1024)throw Error('A cópia deve ter no máximo 35 MB.');
  const backup=JSON.parse(await file.text());
  if(backup.format!=='vincular-demo'||backup.version!==1)throw Error('Cópia não reconhecida.');
  for(const rows of [backup.data.materials,backup.data.tasks,backup.data.library])for(const row of rows)for(const asset of [row,row.reply].filter(Boolean))if(asset.file){
    const f=asset.file;
    if(typeof f.data!=='string'||!/^data:[\w.+/-]*;base64,[A-Za-z0-9+/=]+$/.test(f.data))throw Error('Arquivo de backup inválido.');
    const bytes=Uint8Array.from(atob(f.data.split(',')[1]),c=>c.charCodeAt(0));
    asset.file=new File([bytes],f.name,{type:f.type});
  }
  validatePilot(backup.data);
  if(backup.site)validateSiteState(JSON.parse(backup.site));
  if(backup.cover)validateCoverState(JSON.parse(backup.cover));
  return backup;
}
