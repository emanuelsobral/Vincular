# Segunda revisão da Vincular — 28/11/2026

**Atualização de 29/11/2026.** O projeto passou a incluir o retrato enviado da Danielle na página Sobre, edição local de apresentação, atendimentos e contato, artigos com autoria e datas, biblioteca reutilizável, filtros, arquivamento e cópias restauráveis com anexos. O editor da capa oferece ampliação, centralização e ações acima dos campos. A versão pública estática é gerada em `dist/` e o piloto continua disponível no `index.html` da raiz. As tabelas abaixo registram a revisão anterior. A suíte ampliada registrou 30 testes de regressão, 12 de novos fluxos e 3 de distribuição aprovados. Após a inclusão do retrato, o HTML foi regenerado e a imagem carregou em 390 e 1440 px. Permanecem pendentes o CRP, localização e modalidades confirmadas, domínio, publicação externa, autenticação, convites, autorização e arquivos privados no servidor, sincronização, backups e operação em produção.

Implementação local em HTML, CSS e JavaScript, sem framework. A revisão cobre o site público, editor da capa e fluxos demonstrativos do painel e do paciente. Foram mantidos Montserrat, Playfair Display, cores oliva/papel, ilustrações, logo e movimentos botânicos aprovados no histórico. Não foram encontrados arquivos AGENTS.md. A publicação em produção e a criação de backend não integram esta alteração.

Foram aplicadas as skills better-interface e suas sete especialidades, com orientações de emil-design-eng e review-animations. O plugin Mobbin foi consultado para referências de editor com prévia/publicação, mas respondeu que requer um plano pago. Nenhuma referência visual do Mobbin foi obtida ou usada; não se atribui a ele nenhuma decisão desta revisão.

## Cobertura

| Domínio | Evidência examinada | Resultado |
|---|---|---|
| Acessibilidade | Foco de formulários, salvamento, teclado, hierarquia de títulos, landmarks; 21 verificações axe | Corrigidos foco e dois achados estruturais; nenhuma violação automática reportada na nova execução. Leitor de tela não verificado. |
| Layout | 25 rotas em seis larguras; capturas do editor em 390 e 1440 px | Prévia de computador ocupa largura disponível e campos usam duas colunas. Sem overflow na matriz. |
| Escrita | Estados de edição, erro e endereços inexistentes | Mensagens de retomada e indisponibilidade com próxima ação. |
| Tipografia | Capturas do editor e conteúdo longo | Frase principal e descrição agora aceitam várias linhas visíveis; título do painel reduzido. Fontes aprovadas preservadas. |
| Cores | Tokens existentes e verificação axe | Paleta preservada. Nenhum novo problema automático; verificações inconclusivas do axe continuam exigindo avaliação manual. |
| UI | Campos, seletor de dispositivo, prévia, ações e diálogos | Componentes nativos e hierarquia de publicação preservados. Editor móvel continua longo: possível evolução abaixo. |
| Movimento | CSS, trocas de área, diálogo, preferência de movimento reduzido | Removida espera de saída nas trocas internas do painel; entrada do conteúdo instantânea. Diálogo passa a 250 ms, escala inicial .98 e deslocamento 6 px. Loops botânicos preservados. |

## Achados e mudanças

As linhas referem-se ao index.html desta revisão. “Implementado” descreve o estado atual; “pendente” identifica trabalho futuro, não uma funcionalidade entregue.

| Severidade | Domínio | Local | Antes | Depois | Por quê |
|---|---|---|---|---|---|
| HIGH | UI | index.html:731, editor | Navegar apagava alterações não salvas | Implementado: cópia de trabalho em memória durante a navegação; aviso nativo ao sair/recarregar; limpeza após salvar | Evita perder trabalho. O rascunho persistente ainda exige Guardar rascunho. O aviso depende do suporte/condições do navegador e não protege contra encerramento forçado. |
| HIGH | UI | index.html:1142, resposta | Mudar o tipo de resposta apagava texto/arquivo | Implementado: cada método conserva seus valores enquanto o formulário permanece aberto | Permite comparar formas de envio sem redigitar ou selecionar o arquivo novamente. |
| HIGH | UI | index.html:590, perfil | Perfil inexistente selecionava Caio | Implementado: perfil nulo e tela de indisponibilidade | Impede mostrar outra pessoa por fallback. Isso não substitui autenticação. |
| HIGH | UI | index.html:600, datas | Data inválida causava exceção e editor vazio | Implementado: data indisponível sem apagar conteúdo | Permite recuperar e salvar novamente o rascunho. |
| MEDIUM | Acessibilidade | index.html:907,1291 | Salvar enviava foco ao body; erro deixava foco no botão | Implementado: foco volta à ação de salvar; campo inválido recebe foco, aria-invalid e descrição do erro | Ajuda quem usa teclado e identifica onde corrigir. |
| MEDIUM | Escrita | index.html:1100, rotas | Artigo inexistente mostrava início | Implementado: estado de conteúdo indisponível e link de retorno | Explica o que aconteceu em vez de trocar silenciosamente a página. |
| MEDIUM | Layout | index.html:475, editor | Campos ocupavam metade da linha com grande área vazia no modo computador | Implementado: campos em duas colunas acima da prévia larga, quando há espaço | Usa a largura disponível mantendo ordem de leitura e tamanho correto da simulação. |
| MEDIUM | Tipografia | index.html:775, editor | Frase e descrição eram campos de linha única | Implementado: textareas de duas e três linhas, redimensionáveis | Permite ler e revisar textos maiores sem deslocamento horizontal dentro do campo. |
| LOW | Tipografia | index.html:477, painel | Cabeçalho administrativo muito grande | Implementado: título entre 2 e 3 rem | Deixa mais espaço para o trabalho sem mudar o caráter editorial do site público. |
| MEDIUM | Movimento | index.html:1073, painel | Cada troca esperava a animação de saída | Implementado: renderização imediata entre áreas internas | A navegação frequente responde mais rapidamente. |
| LOW | Movimento | index.html:484, diálogo | Entrada de 460 ms a partir de escala .88 | Implementado: 250 ms, escala .98 e deslocamento curto | Reduz o salto visual ao abrir formulários. |
| LOW | Acessibilidade | index.html:722,1000 | Títulos pulavam h2 em Atendimentos; aside aninhado gerava aviso | Implementado: nível dos cards depende do contexto; nota usa div | Corrige a estrutura sem alterar o conteúdo nem a identidade visual. |
| MEDIUM | Layout | Editor no celular, ações | Ações ficam após toda a prévia | Pendente: avaliar acesso às ações antes da prévia ou barra contextual, com teste de foco/teclado virtual | Pode reduzir rolagem, mas uma barra fixa pode encobrir campos; precisa ser validada em aparelho físico. |
| LOW | Movimento | Navegação pública e indicador lateral | Algumas entradas e indicador ainda têm durações elevadas | Pendente: revisar separadamente o ritmo do site público e indicador | Evita confundir o ritmo contemplativo aprovado com interações frequentes do painel. |
| HIGH | UI | Portal demonstrativo | Sem autenticação real, autorização no servidor ou persistência de tarefas/artigos | Pendente: backend, convites, permissões e armazenamento antes de uso com pacientes | O piloto não deve ser tratado como portal clínico pronto. As melhorias locais não resolvem esse limite preexistente. |

Nenhum achado adicional foi excluído pelo limite desta tabela. O inventário mais amplo de evolução e conteúdo permanece no relatório inicial: CRP, retrato e conteúdo definitivo, publicação, dados e organização do código.

## Verificação

Comandos executados a partir da raiz do projeto:

```powershell
.\.venv\Scripts\python.exe tests/test_project.py
.\.venv\Scripts\python.exe tests/inspect_design.py
python 'C:/Users/gamer/.agents/skills/webapp-testing/scripts/with_server.py' --server 'python -m http.server 18746 --bind 127.0.0.1' --port 18746 -- .venv/Scripts/python.exe tests/run_http_smoke.py
```

- Suíte original: 28/28 passaram após as correções, incluindo as sete regressões anteriores.
- Acrescentados cenários de manutenção de arquivo ao alternar método e limpeza do estado pendente após salvar. **Resultado final: 30/30 passaram, zero falhas e zero erros**, registrado em test-results.json e test-run.log.
- HTTP local: 5/5 passaram; servidor encerrado após a execução.
- Axe: 21 verificações sem violações reportadas. Isso não certifica acessibilidade; há itens automáticos inconclusivos.
- Responsividade: 25 rotas × 6 larguras, além da prévia nos dois tamanhos; sem overflow nos cenários testados.
- Inspeção visual das capturas atuais: editor a 390 px e editor com prévia de computador a 1440 px. Texto completo visível, prévia dimensionada, ações sem sobreposição.
- Movimento reduzido: zero animações em execução. Sem preferência reduzida, três movimentos decorativos contínuos permanecem, conforme escolha anterior do usuário.
- Não verificados: Safari, Firefox, celular físico, leitor de tela, zoom real do navegador e avaliação de movimento quadro a quadro. Mobbin indisponível por requisito de plano pago.

## Veredito

**Block para produção com pacientes:** permanece o achado HIGH preexistente de autenticação/autorização e persistência. As correções desta rodada estão implementadas e validadas no piloto local; isso não constitui aprovação de um portal clínico de produção.
