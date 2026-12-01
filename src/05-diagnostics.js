// Never collect form values, errors containing user text, or patient identifiers.
const diagnostics=[];
function recordDiagnostic(kind){
  const route=(location.hash.slice(1)||window.VINCULAR_ROUTE||'inicio').split('/')[0];
  diagnostics.push({kind,area:['inicio','painel','meu-espaco'].includes(route)?route:'pagina',at:new Date().toISOString()});
  if(diagnostics.length>50)diagnostics.shift();
}
window.addEventListener('error',()=>recordDiagnostic('script-error'));
window.addEventListener('unhandledrejection',()=>recordDiagnostic('promise-rejection'));
