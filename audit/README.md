# Revisão técnica e de design da Vincular

> **Registro inicial, anterior às correções.** A segunda revisão implementou melhorias e corrigiu as sete falhas abaixo. Consulte [Melhorias implementadas e validação atual](IMPROVEMENTS.md). Os arquivos JSON e as capturas desta pasta refletem a execução mais recente, não os números históricos deste documento.

Revisão de 28/11/2026 do projeto local: `index.html` e `favicon.ico`. A identidade visual está coerente com a direção Botânica editorial já aprovada. O principal trabalho agora é evitar perda de edição, completar a experiência de administração e substituir a simulação por serviços reais antes de receber dados de pacientes.

Foram criados e executados testes; o HTML e o favicon não foram alterados nesta revisão. As recomendações abaixo são um plano de correções e evolução, não funcionalidades já implementadas.

## Resultado dos testes

| Verificação | Resultado e alcance |
|---|---|
| Suíte funcional | **28 testes: 21 passaram, 7 falharam, 0 erros de infraestrutura na execução final.** As falhas estão descritas abaixo. |
| Responsividade | 25 rotas × 6 larguras: 320, 390, 620, 780, 1024 e 1440 px. Um H1 por página, sem rolagem horizontal e sem erro JavaScript nessa matriz. São 150 combinações dentro de um teste. |
| Prévias da capa | Alternância celular/computador em 4 larguras; dimensões e altura final do iframe, atualização de frase e legenda. Passou. |
| Publicação da capa | Rascunho após recarregar, publicação, troca de foto e restauração de texto e imagem. Passou no armazenamento local. |
| Falhas de armazenamento | JSON corrompido, cota insuficiente e conflito de revisão. Passaram; data inválida no rascunho revelou uma falha adicional. |
| Paciente e Dany | Criar tarefa, conferir destinatário, responder, revisar, substituir resposta e consultar histórico. Passou. |
| Materiais | Compartilhar artigo com orientação individual, bloquear leitura não atribuída dentro do perfil selecionado e baixar resposta anexada. Passou. Isso não é autenticação. |
| Conteúdo e links | Mensagens de WhatsApp específicas para 5 serviços, família separada de orientação parental, artigo de exemplo, conteúdo longo, escape de HTML e rejeição de domínios que imitam o Drive. Passaram. |
| Teclado e movimento | Link de pular conteúdo, menu com Enter/Escape, fechamento de diálogo e retorno ao botão. Passaram. Movimento reduzido desativou as animações medidas. |
| HTTP local | 5 fluxos principais repetidos por HTTP: 5 passaram. Não equivale a teste de uma publicação na Netlify. |
| axe-core 4.10.3 | 10 páginas em 2 larguras e um diálogo: 21 verificações. Dois tipos de achado de boas práticas, repetidos nas duas larguras. Há verificações inconclusivas de contraste e iframe. |

Ambiente: Chrome 158.0.8127.37 via Playwright 1.65.2. A suíte completa usa `file://`; o smoke test usa HTTP local. Nenhuma mensagem de WhatsApp foi enviada. Não foram usados dados reais.

Artefatos: `tests/test_project.py`, `tests/inspect_design.py`, `tests/run_http_smoke.py`, `audit/test-results.json`, `audit/http-smoke-results.json`, `audit/accessibility-results.json` e `audit/project-facts.json`. Instruções de execução em `tests/README.md`.

## Bugs reproduzidos

Prioridades: **P1** para perda de trabalho ou seleção indevida de pessoa; **P2** para quebra de fluxo e acessibilidade; **P3** para refinamento. Uma limitação de demonstração não é apresentada como uma vulnerabilidade de um servidor existente.

| ID e prioridade | Local | Como reproduzir e o que acontece | Correção recomendada e motivo |
|---|---|---|---|
| F1 · P1 | `index.html:1062` | Alterar a frase da capa, entrar em Materiais e voltar ao editor. A edição desaparece sem aviso. `test_unsaved_cover_survives_navigation_or_warns` falha. | Preservar rascunho de trabalho ou oferecer permanecer/descartar ao navegar. Cobrir também recarga e fechamento. Evita que a Dany perca trabalho. |
| F2 · P1 | `index.html:1125` | Digitar uma resposta, mudar para Link do Drive e voltar a Escrever resposta. O textarea volta vazio. `test_reply_method_switch_preserves_text` falha. | Guardar o conteúdo de cada método antes de substituir o DOM. Alternar a forma de resposta não deve apagar texto. |
| F3 · P1 | `index.html:581` | Abrir `#meu-espaco/inexistente/materiais`. O roteador usa Caio como padrão e mostra o material dele. `test_invalid_profile_does_not_select_another_person` falha. | Para identidade desconhecida, exibir acesso/perfil indisponível, sem assumir outra pessoa. No portal real, obter a identidade da sessão autenticada. |
| F4 · P2 | `index.html:721` | Salvar rascunho, deixar `draftAt` inválido no armazenamento e recarregar o editor. Ocorre `Invalid time value` e a tela não renderiza. `test_corrupt_draft_date_does_not_crash_editor` falha. | Validar datas e a estrutura completa do estado, com recuperação e mensagem de erro. Evita uma tela quebrada por dados antigos ou corrompidos. |
| F5 · P2 | `index.html:1074` | Abrir `#leitura/99999`. A página inicial aparece sem explicar que o artigo não existe. `test_invalid_article_has_unavailable_state` falha. | Exibir estado de conteúdo indisponível com retorno a Conteúdos. Aplicar o mesmo princípio às outras rotas desconhecidas. |
| F6 · P2 | `index.html:881` | Guardar um rascunho. O formulário é recriado e o foco passa para `BODY`. `test_successful_save_restores_keyboard_focus` falha. | Restaurar foco em um controle equivalente ou status apropriado, preservando também a rolagem. Quem usa teclado não deve recomeçar a navegação. |
| F7 · P2 | `index.html:1258` | Enviar `https://example.com/arquivo` como link do Drive. A mensagem aparece, mas o foco permanece no botão. `test_error_focus_points_to_invalid_field` falha. | Focar o campo inválido e associar a mensagem com `aria-describedby` e `aria-invalid`. Facilita encontrar e corrigir o erro. |

Os testes permanecem vermelhos para esses sete comportamentos. Não foram usados `skip`, `expectedFailure` ou asserts ajustados para aceitar os defeitos.

## O que precisa existir antes do uso real

| Prioridade | Melhoria | Evidência atual | Por que usar |
|---|---|---|---|
| P1 antes do portal | Autenticação e autorização no servidor | `index.html:985` permite entrar na demonstração; `index.html:1176` decide ações pela rota e pelo perfil escolhido. | As telas de Caio, Helena e Dany são acessos de demonstração. Filtros no navegador não protegem pacientes reais. |
| P1 antes do portal | Persistência de tarefas, materiais, respostas e artigos | Arrays em `index.html:559`, `index.html:567` e `index.html:571`; gravações em memória a partir de `index.html:1237`. | Recarregar perde os dados e outro aparelho não recebe as alterações. |
| P1 antes do portal | Armazenamento privado de arquivos com validação e limites | `index.html:1208` só verifica se existe um nome de arquivo. | Dá previsibilidade para upload, consumo e acesso. Definir formatos e tamanho antes do envio; permitir nova tentativa e conferir autorização também no download. |
| P1 antes da publicação pública | Separar produção da demonstração | Rodapé em `index.html:523` oferece o painel; a entrada usa perfis fictícios. | Impede que visitantes confundam uma simulação com serviço ativo. Esconder o link sozinho não protege o painel. |
| P1 antes de publicar pelo painel | Publicação compartilhada e versionada | `index.html:876` grava somente no `localStorage`. | A edição da Dany precisa aparecer para todos, com histórico, restauração e tratamento de concorrência. Manter a última versão pública disponível se o serviço de edição falhar. |
| P1 antes de dados reais | Backup e teste de restauração de banco e arquivos | Não há backend, backup ou configuração operacional no projeto local. | Permite recuperar uma tarefa com seu anexo e suas permissões, não apenas um texto isolado. |
| P2 | Convites, recuperação de senha, desativação e papéis | O projeto contém apenas os dois perfis fictícios. | Implementa a decisão de Dany cadastrar a pessoa e ela criar a própria senha; permite distinguir paciente e responsável. |
| P2 | Definir retenção, acesso e suporte operacional | Ainda não há política operacional implementada. | Dany deve saber quem pode ver cada material, por quanto tempo ele fica guardado e quem atende uma falha. Definir isso antes de inserir dados reais. |

Netlify e Neon foram escolhas do planejamento anterior. Esta revisão não verificou preços nem capacidades atuais de autenticação e arquivos desses serviços. Confirmar a integração e os limites antes de definir o backend; não tratar o plano anterior como infraestrutura já instalada.

## Avaliação do design

A combinação de oliva, papel claro, Playfair Display e Montserrat tem contexto na marca aprovada. A recomendação é preservar a identidade, o arco da capa, os cards retangulares e as ilustrações relacionadas a cada atendimento. A foto ilustrativa está identificada como tal. A chamada para WhatsApp é clara e aparece antes da imagem no celular.

Como referência de consistência, o próprio CSS já fornece uma base utilizável: papel `#F8F5ED`, superfície `#FFFDF6`, tinta `#243425`, oliva `#405437`, verde escuro `#304431` e argila `#815039`. O verde do manual citado no histórico é `#4E563E`; escolher uma referência oficial com a Dany e centralizá-la. Playfair fica nos títulos, Montserrat nos textos e controles. Manter leitura e formulários alinhados à esquerda, com o destaque visual concentrado na capa pública.

| Prioridade | Melhoria visual ou de experiência | Por que usar |
|---|---|---|
| P1 para lançar | Trocar o placeholder pelo retrato autorizado, confirmar nome profissional e CRP | A página apresenta uma clínica de uma profissional; reconhecer quem atende é mais útil agora do que acrescentar outra ilustração. Evidência: `index.html:969`. |
| P2 | Confirmar localização/região e modalidades por atendimento | A home informa Presencial/Online, mas não esclarece onde nem quais serviços têm cada modalidade. Reduz perguntas básicas antes do contato. |
| P2 | Alinhar o título de Cuidado em cada fase à margem editorial no desktop | Em 1440 px, a capa começa perto de 96 px e a seção de cards perto de 26 px. Manter os cards largos aprovados e alinhar só o título dá continuidade à leitura. Evidência: `index.html:348`; o ajuste equivalente já existe para celular em `index.html:447`. |
| P2 | Tornar o cabeçalho do painel mais compacto | O nome do painel, o menu, o título da página e o resumo da capa ocupam bastante espaço antes do primeiro campo. Na área de trabalho, chegar à tarefa deve ser rápido. |
| P2 | Manter Salvar e Publicar acessíveis no editor móvel | Os botões ficam depois da prévia completa, muito abaixo dos campos. Uma barra de ações discreta, respeitando foco e área segura, reduz deslocamentos e deixa o estado do rascunho visível. Evidência: `index.html:768`. |
| P2 | Oferecer ampliar a prévia e alternância sem perder a posição de leitura | A prévia de computador precisa ser reduzida para caber no celular. Uma visualização ampliada permite conferir detalhes, e preservar rolagem evita saltos na troca de modo. O dimensionamento atual passou nos testes. |
| P2 | Reorganizar os campos quando a prévia de computador ocupa a linha inteira | Na captura desktop, os campos continuam na metade esquerda e a prévia vai para baixo, deixando uma área vazia grande à direita. Distribuir os campos em duas colunas nesse modo ou oferecer a prévia ampliada em outra superfície aproveita melhor a tela. Evidência: `index.html:177`. |
| P2 | Usar textarea curto para frase e descrição da foto | Os inputs de uma linha escondem boa parte do texto, principalmente no celular. A descrição atual já excede a largura visível. Evidência: `index.html:755`. |
| P2 | Exibir nome/miniatura da nova foto e estado de processamento | Após processar a imagem, `index.html:867` limpa o input de arquivo. O controle nativo volta a indicar nenhum arquivo selecionado, embora a foto esteja em uso. Uma confirmação persistente evita dúvida. |
| P2 | Melhorar os controles de enquadramento | Exibir valores, oferecer Centralizar e explicar quando cada eixo altera o recorte. A pessoa consegue reproduzir e desfazer um ajuste sem mover controles às cegas. Evidência: `index.html:760`. |
| P2 | Completar Minha apresentação, Atendimentos, Artigos e Contato | `index.html:738` oferece somente Página inicial. Essas áreas são necessárias à autonomia definida para a Dany; manter o mesmo padrão de conteúdo atual, rascunho, prévia e publicação. |
| P2 | Padronizar Blog e Artigos | A navegação usa Blog, as ações usam artigo e a área pública usa Conteúdos. Escolher uma nomenclatura de tarefa consistente reduz dúvidas sem mudar o tom da marca. |
| P2 | Completar biblioteca reutilizável e edição dos registros | Hoje Compartilhar material já pede destinatário. Separar guardar de enviar, permitir revisar/arquivar e reaproveitar orientações evita cadastro repetido e envio acidental. |
| P2 | Incluir autoria, origem e as duas datas dos artigos | O modelo em `index.html:559` contém título, categoria e parágrafos. Implementar Publicado em e Postado em conforme a decisão anterior, distinguindo publicação original de inclusão na Vincular. |
| P3 | Reduzir amplitude e duração das transições no painel | Entradas de página de 600 ms e deslocamentos laterais de até 64 px (`index.html:252`, `index.html:274`) chamam atenção em tarefas frequentes. Transições mais curtas ajudam a acompanhar a troca sem competir com o formulário. |
| P2 de acessibilidade | Resolver o movimento automático contínuo preservando a preferência aprovada | Foram medidos três movimentos infinitos na home após 5 segundos. Você pediu os loops e removeu o botão de pausa; por isso não o reintroduzi. Uma preferência discreta de movimento ou uma animação finita são alternativas a decidir. Movimento reduzido do sistema já funciona. |
| P3 | Mostrar contagens e filtros quando houver volume real | Tarefas pendentes, entregues e revisadas ganham clareza com contagens, busca e filtro por pessoa. Não há necessidade de virtualização ou painel analítico complexo para os poucos itens atuais. |

## Acessibilidade e diretrizes de interface

Achados concisos por arquivo, conforme o formato da habilidade web-design-guidelines:

```text
index.html:708 - P2: cards usam h3 também em Atendimentos, diretamente após h1; permitir h2 nessa página.
index.html:972 - P3: axe sinaliza aside como landmark complementar dentro de main; revisar a semântica do bloco de apresentação.
index.html:1062 - P1: navegação recria o editor sem proteger mudanças não salvas.
index.html:881 - P2: salvar rascunho recria o formulário e perde o foco.
index.html:1258 - P2: erro personalizado não foca nem identifica programaticamente o campo inválido.
index.html:336 - P2: movimento infinito sem controle local; respeitar a decisão anterior ao escolher alternativa.
index.html:755 - P3: declarar autocomplete adequado nos campos editoriais; o formulário gerado em 1109 pode centralizar essa convenção.
index.html:9 - P3: fonte via @import cria uma etapa adicional de descoberta; considerar link explícito ou fontes locais.
```

O salto de H1 para H3 é causado pela reutilização dos mesmos cards: na home há um H2 de seção antes deles, mas na página Atendimentos não. O alerta do `aside` é de boas práticas do axe, não prova isolada de HTML inválido; um bloco comum ou uma seção nomeada pode representar melhor esse conteúdo.

Não surgiram violações automáticas confirmadas de contraste nas páginas verificadas, mas vários elementos ficaram como `incomplete`; o iframe também requer verificação complementar. Não afirmar conformidade integral a partir desse resultado. Faltam leitor de tela real, zoom real de 200%, modo de alto contraste, Safari/Firefox e aparelhos físicos.

## Código, desempenho e publicação

| Prioridade | Melhoria | Por que usar |
|---|---|---|
| P2 | Consolidar CSS por componente e breakpoint | Existem regras sucessivas para `.hero`, `.care-card`, `.side`, cores e espaçamentos. Isso aumenta a chance de um ajuste corrigir desktop e quebrar mobile. Manter uma definição base e exceções claras facilita manutenção. |
| P2 | Separar lógica de dados, navegação e renderização | O HTML tem 1.263 linhas e mistura estado, SVGs, formulários e eventos globais. Extrair módulos no código-fonte torna mudanças testáveis. Se o HTML único continuar necessário, gerar essa distribuição a partir do código organizado. Não é necessário introduzir um framework só para separar arquivos. |
| P2 | IDs estáveis para artigos, tarefas e materiais | `index.html:587` e `index.html:990` usam índices de arrays em links e ações. Editar a ordem ou excluir itens no futuro pode apontar para o registro errado. IDs independentes da posição evitam esse problema. |
| P2 | Validar e versionar todo estado persistido | Além de corrigir a data inválida, validar campos, limites de texto, versão e migração. Um schema claro permite recuperar conteúdo entre versões do site sem derrubar o editor. |
| P2 | Servir imagens como assets na versão publicada | O arquivo tem 870.749 bytes; aproximadamente 88% dos caracteres vêm de três imagens em base64. Arquivos separados permitem cache e atualização independentes. Preservar uma versão autocontida se abrir com dois cliques continuar sendo requisito. A revisão não mediu ganho de LCP em rede real. |
| P2 | Usar a logo oficial em vetor ou recorte otimizado | `index.html:497` coloca um JPEG de 900×1600 dentro de SVGs recortados. Isso não transforma a imagem em vetor. Um arquivo oficial adequado melhora nitidez e evita embutir áreas que não aparecem. |
| P3 | Simplificar o favicon distribuído | Há `favicon.ico` de 120.278 bytes e uma cópia incorporada no HTML. Para o site hospedado, referenciar um asset enxuto permite cache; conferir legibilidade em 16 e 32 px. |
| P2 | Otimizar carregamento das fontes | O @import depende do Google Fonts. Considerar link de stylesheet com descoberta antecipada ou WOFF2 local com pesos necessários. O fallback offline abriu sem overflow, mas muda a tipografia. |
| P1 para compartilhar o lançamento | Metadados de compartilhamento e endereço canônico | Há título, descrição e theme-color, mas não Open Graph, imagem de compartilhamento ou canonical. Configurar URLs públicas de imagem e testar a prévia no WhatsApp depois do deploy. |
| P2 | Páginas públicas com URLs próprias e conteúdo inicial no HTML | Hoje as páginas são produzidas por JavaScript e identificadas por hash. Páginas estáticas geradas para atendimentos/artigos permitem metadados e prévias específicos por URL. O painel pode continuar dinâmico. |
| P2 | Mensagem útil caso JavaScript falhe | Header, main e footer começam vazios em `index.html:475`. Renderizar conteúdo público inicial ou um fallback com contato evita uma tela sem orientação quando o script não executa. |
| P2 | Adicionar pipeline de testes e revisão visual | Executar a suíte em mudanças, com dependências fixadas e capturas relevantes. Primeiro corrigir os sete casos vermelhos; depois exigir aprovação da suíte para publicação. |
| P2 | Configuração de deploy e exclusão dos artefatos de auditoria | O projeto original não tinha configuração da Netlify. Definir a pasta publicada e excluir testes, relatórios, dependências e caches do deploy. `.gitignore` não substitui a configuração do diretório de publicação. |
| P2 | Monitorar erros reais após publicar | Medir falhas de carregamento, gravação, autenticação e anexos. Alertas devem evitar textos de pacientes e permitir localizar a operação que falhou. |

## Ordem de execução sugerida

1. Corrigir F1 a F7 e obter a suíte funcional aprovada.
2. Ajustar hierarquia de títulos, foco/erros e os pontos do editor que dificultam uso no celular.
3. Fechar retrato, identificação profissional, textos, endereço/modalidades e artigos com a Dany.
4. Preparar a landing page pública na Netlify, com metadados e sem acessos de demonstração.
5. Integrar publicação compartilhada e autenticação da Dany; validar em dois aparelhos.
6. Implementar convites, persistência, biblioteca e arquivos privados; validar permissões e restauração antes de dados reais.
7. Tratar agenda por link como etapa separada, mantendo WhatsApp no fluxo atual.

## Referências e limites

O design foi avaliado com as habilidades locais `frontend-design` e `web-design-guidelines`, considerando as decisões já aprovadas no histórico. As [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) foram consultadas em 28/11/2026. Os apontamentos de comportamento e código têm evidência nos testes e linhas do projeto; as mudanças visuais propostas são julgamento de design, não resultados de teste com pacientes.

Hash SHA-256 do `index.html` revisado: `8c94292bbd17cb7aefcbfff817b6719732a66b055b55168a963dd3e46514d8d3`.

Esta revisão não é um teste de invasão, auditoria jurídica, teste de carga, medição de Core Web Vitals em produção ou validação clínica dos textos. Nenhum desses resultados é presumido a partir dos testes locais.
