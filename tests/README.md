# Testes da Vincular

Testes do HTML real, usando Python, Playwright e Chrome instalado. Cada teste usa um contexto novo, dados fictícios e armazenamento isolado. Não há envio de mensagens, publicação externa nem uso de dados de pacientes.

## Instalação no Windows

Execute na raiz do projeto:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tests/requirements.txt
```

O padrão usa o canal `chrome`. Para outro executável compatível, defina `BROWSER_EXECUTABLE` com o caminho completo. Não é necessário instalar Node ou um framework para rodar o site.

## Suíte completa

```powershell
.\.venv\Scripts\python.exe tests/test_project.py
```

Abre `index.html` por `file://`, como no uso local do projeto. Grava `audit/test-results.json` e `audit/environment-file.json`. A suíte contém 28 testes, incluindo uma matriz de 25 rotas × 6 larguras e alternância da prévia em 4 larguras.

**Na revisão de 28/11/2026: 21 passaram e 7 falharam por defeitos reproduzidos no produto.** Portanto, o comando termina com código 1. Esses casos não foram marcados como `expectedFailure`, ignorados ou adaptados ao comportamento incorreto. O objetivo é que passem após as correções descritas em `audit/README.md`.

Para executar um caso isolado:

```powershell
.\.venv\Scripts\python.exe -m unittest tests.test_project.ProjectTests.test_draft_reload_publish_restore -v
```

## Verificação por HTTP

Em um terminal na raiz do projeto:

```powershell
python -m http.server 18746 --bind 127.0.0.1
```

Em outro terminal:

```powershell
.\.venv\Scripts\python.exe tests/run_http_smoke.py
```

São 5 fluxos: WhatsApp (verificação dos links, sem abrir/enviar), prévias, rascunho/publicação/restauração, tarefa/devolução/revisão e compartilhamento de artigo. Resultado em `audit/http-smoke-results.json`. Use `VINCULAR_BASE_URL` para apontar a outra instância local; nenhum teste autoriza uso contra produção com dados reais.

## Evidências de design e acessibilidade

```powershell
.\.venv\Scripts\python.exe tests/inspect_design.py
```

O script baixa axe-core 4.10.3 uma vez, confere SHA-256 e guarda em `.audit-cache`. Executa 20 verificações de páginas e uma de diálogo; gera `audit/accessibility-results.json`, `audit/project-facts.json` e capturas em `audit/screenshots`. Os campos `incomplete` significam que a avaliação automática não concluiu aquele ponto; ausência de violações não é certificação de acessibilidade.

As capturas e dependências são ignoradas pelo `.gitignore`; os relatórios JSON e os testes podem ser versionados. São testes em Chrome com viewports simulados, sem validação em aparelho físico, Safari, Firefox ou leitor de tela. O cenário de 640 CSS px avalia reflow, não simula integralmente zoom real de 200%.

## Como interpretar os resultados

- Os testes de isolamento verificam o filtro da demonstração dentro do perfil selecionado. Não comprovam autenticação, que ainda não existe.
- A persistência testada é a da capa no `localStorage`. Tarefas, materiais e artigos ainda ficam na memória da página.
- As falhas injetadas de cota e JSON inválido verificam recuperação; não alteram o navegador pessoal do usuário.
- As prévias aguardam o tamanho final do iframe, sem depender de um atraso fixo de renderização.
- O teste de perda de edição da capa aceita aviso nativo ou preservação do texto. Se a correção adotar um diálogo HTML próprio, adapte o cenário para escolher permanecer na edição e confirmar a preservação, sem remover essa exigência.
