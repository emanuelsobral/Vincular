const services = [
 {slug:'infancia',name:'Infância',icon:'sprout',blurb:'Um espaço para a criança e para quem acompanha seu crescimento.',body:'Quem busca atendimento para uma criança pode começar conversando com Danielle sobre o que motivou a procura. Nesse primeiro contato, vocês combinam como será a participação dos responsáveis.',
  firstQuestion:'Como os responsáveis participam do primeiro encontro?',
  firstAnswer:'Se você busca acompanhamento para uma criança, conte isso na primeira mensagem. Danielle pode explicar como começa o atendimento infantil e combinar com você quem participa da primeira conversa.'},
 {slug:'adolescencia',name:'Adolescência',icon:'arch',blurb:'Escuta e respeito às descobertas e mudanças dessa fase.',body:'A adolescência traz mudanças nas relações, na rotina e na forma de se perceber. O primeiro contato é uma oportunidade para conhecer o atendimento e tirar dúvidas sobre como começar.',
  firstQuestion:'Posso entrar em contato se sou adolescente? E se sou responsável?',
  firstAnswer:'Se você é adolescente, pode escrever para perguntar como funciona o primeiro encontro e como os responsáveis participam. Se você é responsável, pode começar dizendo que procura atendimento para um adolescente.'},
 {slug:'vida-adulta',name:'Vida adulta',icon:'sun',blurb:'Tempo para olhar para si, suas escolhas e suas relações.',body:'A psicoterapia oferece um espaço de conversa sobre questões do cotidiano, relações e experiências. Você pode procurar Danielle para saber mais sobre o primeiro encontro e as modalidades disponíveis.',
  firstQuestion:'O que posso dizer na primeira mensagem?',
  firstAnswer:'Um “Olá, estou procurando psicoterapia para mim” já abre a conversa. Se preferir atendimento presencial ou online, mencione sua preferência e pergunte sobre os horários.'},
 {slug:'familia',name:'Atendimento familiar',cardTitle:'Família',icon:'family',blurb:'Um espaço para a família conversar sobre o que vive e ouvir o que cada pessoa tem a dizer.',body:'O atendimento familiar é voltado à família como um todo. Nas conversas, os familiares podem falar sobre mudanças na rotina, ouvir como cada pessoa vive a mesma situação e pensar juntos em como lidar com ela.',
  firstQuestion:'Quem participa da primeira conversa?',
  firstAnswer:'Ao entrar em contato, você pode contar quem gostaria de participar. Danielle conversa com vocês sobre como organizar o primeiro encontro em família.'},
 {slug:'orientacao-parental',name:'Orientação parental',icon:'book',body:'Pais e responsáveis podem conversar sobre o cuidado e as relações familiares. Se a sua dúvida é sobre como acompanhar uma criança ou um adolescente, você pode começar por aqui.',
  firstQuestion:'A orientação parental é um espaço para mim?',
  firstAnswer:'Se você cuida de uma criança ou de um adolescente e quer conversar sobre limites, rotina ou relações em casa, pode começar por aqui. Diga à Danielle que você busca orientação para si, como responsável.'}
];
const articles = [
 {title:'Como é o primeiro contato com a psicóloga?',cat:'Primeiros passos',paragraphs:['Você pode começar com uma pergunta simples sobre disponibilidade, modalidade ou como funciona o primeiro encontro. A mensagem inicial pode ser breve.','Se você procura atendimento para alguém da família, conte apenas para quem é o atendimento. Os próximos passos podem ser combinados diretamente com Danielle.']},
 {title:'Um tempo para escutar em família',cat:'Relações',paragraphs:['Às vezes, uma conversa começa quando há espaço para ouvir uma história até o fim. Uma pergunta aberta sobre o dia pode ser um convite.','Cada família tem seu próprio ritmo. Na orientação parental, há espaço para conversar sobre as relações e as perguntas que surgem no cotidiano.']}
];
const profiles = [
  {id:'caio',name:'Caio Almeida',role:'Paciente adulto'},
  {id:'helena',name:'Helena Costa',role:'Responsável'}
];
const materials = [
  {owner:'caio',kind:'Arquivo',title:'Guia de boas-vindas',body:'Como acessar materiais e responder às suas tarefas.',guide:true},
  {owner:'helena',kind:'Artigo',articleId:1,title:articles[1].title,body:'Uma leitura sobre escuta para quem cuida.'}
];
const tasks = [{
  owner:'caio',title:'Um momento da semana',
  body:'Conte uma situação que gostaria de lembrar na próxima conversa. Use um exemplo fictício.',
  reply:null
}];
function currentSpace(){
  const [route,second,third,fourth,fifth] = (location.hash.slice(1)||window.VINCULAR_ROUTE||'').split('/');
  const profile = profiles.find(p=>p.id===second);
  if(route==='meu-espaco' && profile)
    return {route,profile,tab:third,detail:fourth,id:fifth,root:route+'/'+profile.id};
  return {route,invalidProfile:route==='meu-espaco',profile:route==='meu-espaco'?null:profiles[0],tab:second,detail:third,id:fourth,
    root:route==='meu-espaco'?route+'/'+profiles[0].id:route};
}
const ownerName = record => profiles.find(p=>p.id===record.owner).name;
const taskStatus = task => !task.reply ? 'Aguardando resposta' : task.reply.reviewedAt ? 'Revisada por Danielle' : 'Aguardando revisão';
const formatDate = value => !value || !Number.isFinite(new Date(value).getTime()) ? 'data indisponível' : new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(value));
const articleSlug = (i) => 'leitura/'+i;

