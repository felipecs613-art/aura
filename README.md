# Aula Tracker

Aplicação pessoal de estudos para concursos: missões, quatro ciclos de revisão, percentuais de acerto, histórico, desempenho e backups. Usa GitHub OAuth e sincroniza um estado JSON por conta em um **Gist secreto**. O nome anterior era Aura Tracker; identificadores internos antigos são preservados para manter sessões e dados compatíveis.

## Contexto e documentação

- [AGENTS.md](AGENTS.md): instruções permanentes, contratos e rotina de desenvolvimento.
- [ROADMAP.md](ROADMAP.md): riscos observados e propostas futuras, sem implementação automática.
- [CHANGELOG.md](CHANGELOG.md): histórico reconstruído dos commits e mudanças ainda não publicadas.

Base da revisão: 2026-11-28, código `be6caf8`. Esta documentação descreve o código local, não uma auditoria de contas ou das configurações remotas. Não há versão SemVer de produto declarada no `package.json`; esquema de dados 4 é um contrato distinto da versão do aplicativo.

## Funcionalidades atuais

### Desempenho e questões (2026-11-28)

- Aba **Desempenho** acompanha o concurso atual (ou missões sem vínculo quando não há atual). Seletor permite último resultado por missão ou um ciclo específico. Comparação dos quatro ciclos e atividade geral mantêm o contexto indicado nas legendas.
- Seis visualizações sem bibliotecas/CDN: radar por disciplina de 0–100%, barras por menor acerto, evolução semanal, progresso por disciplina, atividade de 84 dias e comparação entre ciclos com barras em tabela.
- Indicadores: média por missão, taxa ponderada por questões exatas, cobertura, dias ativos nos últimos sete dias e evolução C1 → C2 em pontos percentuais, usando apenas missões avaliadas nos dois ciclos.
- Radar e barras usam média simples dos percentuais por missão, incluindo o legado. Ausência não vira zero; polígono só liga eixos quando todos têm avaliações e existem ao menos três disciplinas. Valores e amostras também estão disponíveis em texto. Evolução semanal usa conclusões datadas, não datas fabricadas.
- Agrupa disciplinas sem distinguir caixa, acentos e espaços redundantes, sem modificar o cadastro. Atividade deduplica por missão/ciclo e respeita reabertura; não representa cada tentativa individual.
- Cada cartão exibe o padrão da missão e questões/acertos por ciclo. Formulários recebem quantidades, não percentual manual. Respondidas: inteiro entre 1 e 100.000; corretas: inteiro entre zero e respondidas. O último total passa a ser o padrão da missão.
- **27 questões** é o padrão inicial ajustável. Migração dos percentuais antigos adiciona 27 como padrão legado, com `correct: null` e `legacy: true`; não estima acertos inteiros. Registros legados não entram na taxa ponderada. Missões sem avaliação mostram 27 como padrão, sem afirmar que foram respondidas.
- Esquema 4 preserva `questionsPerMission` e `questionResultsByCycle` em cache, backup, CSV e Gist; cada resultado exato tem `answered`, `correct`, `at` e `legacy: false`. O percentual é derivado da divisão. CSV de missões passa a 26 colunas, adicionando padrão, respondidas/corretas dos quatro ciclos e Resultados por ciclo (JSON).
- Implantar Worker/Pages juntos e recarregar abas antigas. Não fazer downgrade depois de gravar estado 4; versões antigas não compreendem os campos novos.

Implementação na cópia de trabalho `C:/Users/felip/Documents/projetos/aula-tracker`, branch `codex/performance`. A cópia antiga em `Documents/aura` não foi modificada nesta etapa e pode estar desatualizada.

### Missões e ciclos

- Cadastro, edição, duplicação, exclusão, busca, ordenação, disciplina, relevância, prazo, link de estudo e vínculo com concurso.
- A aba Missões mostra somente o concurso atual definido em Concursos. Contadores, progresso, realizadas hoje e previsão seguem esse concurso. Trocar o concurso limpa a busca; novas missões o pré-selecionam. Sem concurso atual, aparecem apenas as missões sem vínculo.
- Rodapé alterna ciclo atual/próximo. O próximo usa título Z–A e desabilita a ordenação; no quarto ciclo o próximo fica indisponível. O seletor superior altera `currentCycle`, que é global, não uma configuração por concurso.
- Conclusão exige respondidas e corretas; o percentual é calculado automaticamente. Nos ciclos 1–3, registra histórico e acerto, concede moedas e move a mesma missão para o ciclo seguinte, pendente e sem prazo. No quarto ciclo, permanece concluída. Existe ação temporária de desfazer.
- Moedas por relevância: baixa 5, média 10, alta 15. XP legado é conservado; a conclusão atual não acrescenta XP.
- Progresso considera participação/conclusão histórica no ciclo; o contador de concluídas inclui missões com alguma conclusão anterior. Não equivale a contar somente `task.done`.
- A previsão usa três missões por dia, desconta o que já foi realizado hoje e começa amanhã quando a meta diária já foi atingida. Conta conclusões no histórico, inclusive de missões já transferidas. Busca não altera a previsão. Calendário e fuso são os do navegador; atualização ao renderizar, voltar à aba e a cada minuto.
- Configurações oferecem duplicação, transferência e exclusão de ciclos. **Essas operações em lote ainda abrangem todos os concursos**, apesar do filtro visual da lista. Veja R01 no roadmap.

### Concursos e dados iniciais

- Concurso atual e radar, banca, inscrição realizada, início/fim das inscrições, edital HTTP/HTTPS, prova e taxa.
- Aviso na tela inicial para inscrições abertas (quando há início informado), sem inscrição realizada, com encerramento de hoje até sete dias à frente, inclusive. Considera também concursos do radar; não é notificação do sistema e não funciona com a página fechada.
- A aba Recompensas e os elementos de moedas foram retirados da interface. Dados antigos de recompensas, resgates e saldos continuam no esquema, na sincronização e nos backups. A contabilização interna de moedas na conclusão foi mantida por compatibilidade; não há loja ou resgate disponível.
- Primeiro carregamento elegível insere concurso/plano de missões TCE-GO embutido em `app.js`. Marcadores `tceGoSeeded` e `seededMissionSets` impedem reinserção normal. Dados de edital/data embutidos são conteúdo inicial histórico, não consulta atualizada a fonte oficial.

### Exportação, importação e recuperação

- Backup JSON contém todo o estado (incluindo concursos, missões, histórico, saldos, perfil, recompensas e resgates), com identificação do aplicativo e data de exportação. Restaurar substitui o estado após confirmação; não é importação aditiva.
- CSV de missões: 26 colunas — Item do Edital, Link do Notebook, Disciplina, Importância / Relevância, Ciclo, Prazo, Concluída, ID da missão, ID do concurso, acertos dos quatro ciclos, Criada em, Atualizada em e Histórico (JSON), Questões padrão, Respondidas/Corretas nos quatro ciclos e Resultados por ciclo (JSON). O único dado de relacionamento com concurso é o ID.
- CSV de concursos: 11 colunas — Concurso, ID do concurso, Banca, Início das inscrições, Último dia de inscrição, Link do edital, Data da prova, Taxa de inscrição, Inscrição realizada, Concurso atual e Concurso criado em.
- Ambos usam UTF-8 com BOM, ponto e vírgula, células entre aspas e decimal com vírgula. As exportações incluem todos os registros, independentemente do concurso/ciclo visualizado.
- Importação CSV é aditiva, aceita formatos atuais e legados, valida antes de aplicar e não altera XP/moedas. Colisões de ID de missão geram outro ID; reimportar pode duplicar missões. Concursos idênticos podem ser reutilizados, colisões diferentes geram outro registro. Link de estudo inválido pode ser omitido e contabilizado no aviso.
- CSV sem ID do concurso não recebe automaticamente o concurso atual. Para transporte completo em CSV, use ambos os arquivos; JSON é o formato completo de recuperação.
- Cache legado `auraTracker.data.v1` só é importado por ação explícita para a conta autenticada; o cache antigo é preservado. Credenciais antigas `gh_token`, `gh_user`, `gist_id` e `oauth_state` são removidas na inicialização.

## Arquitetura e arquivos

Frontend sem framework, bundler ou biblioteca externa de runtime. O navegador executa módulos ES. O backend usa APIs Web de Cloudflare Workers e Durable Objects, sem servidor Node em produção.

| Arquivo/diretório | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura das abas, formulários, modais, login e carregamento de `app.js` |
| `styles.css`, `favicon.svg` | Tema escuro responsivo, layout e ícone da aba |
| `app.js` | IIFE de inicialização, dados iniciais, regras de estudo, renderização e eventos |
| `shared/state.js` | Esquema, migração/normalização, limites e validação comum |
| `shared/auth.js` | Escolha de origem da API, sessão Pages e OAuth PKCE |
| `shared/client.js` | `api`, `ApiError`, `SyncClient`, cache isolado, envio e recuperação |
| `shared/sync.js` | Reconciliação pura e fila serial `SaveQueue` |
| `shared/csv.js` | Leitura, normalização, importação e exportação CSV |
| `shared/registration.js` | Elegibilidade e ordenação de alertas de inscrição |
| `shared/planning.js` | Conclusões do dia e previsão de término |
| `shared/questions.js` | Contagens de questões e percentual calculado |
| `shared/performance.js`, `shared/performance-view.js` | Agregação e gráficos SVG de desempenho |
| `worker/index.js` | Rotas, OAuth, sessões, chamadas GitHub e `AuraStore` |
| `wrangler.jsonc` | Worker, assets e binding/migração de Durable Objects SQLite |
| `scripts/build.mjs` | Copia 14 assets explicitamente permitidos para `dist/` |
| `package.json`, `package-lock.json` | Comandos e versões reproduzíveis das ferramentas |
| `playwright.config.js` | Navegador e servidor local exclusivo para testes |
| `tests/*.test.js` | Testes Node de estado, autenticação, Gists, sincronização, CSV e datas |
| `tests/browser/*.spec.js` | Testes de interface com API/contas simuladas |
| `.dev.vars.example` | Modelo sem credenciais reais para desenvolvimento |
| `.gitignore`, `.nojekyll` | Exclusões locais e publicação estática sem Jekyll |

`node_modules/`, `dist/`, `.wrangler/` e relatórios são gerados localmente. `Microsoft/` é um diretório local fora do aplicativo e não integra sua arquitetura. Não há workflow de CI versionado em `.github/workflows/`.

### Dependências e pré-requisitos

Node.js **22 ou superior** e npm para desenvolvimento. O `package.json` usa módulos ES e declara apenas ferramentas de desenvolvimento: `@playwright/test` (`^1.64.1`) e `wrangler` (`^4.0.0`). O lockfile fixa atualmente Playwright 1.64.1 e Wrangler 4.151.3; atualizar os intervalos não substitui revisar o lock e testar.

Produção depende de GitHub Pages (assets), Cloudflare Workers/Durable Objects (API e sessões), GitHub OAuth e API de Gists. O frontend requer navegador moderno com módulos, Web Crypto, Fetch, localStorage e sessionStorage; Web Locks é usado quando disponível. Não há service worker/PWA nem funcionamento totalmente offline: a entrada exige uma sessão verificável, embora alterações possam ser preservadas após queda da conexão.

## Fluxo de execução

1. `index.html` carrega `app.js` e seus módulos; a interface fica bloqueada pelo login.
2. `bootstrapAuth()` remove credenciais legadas, trata retorno OAuth e consulta `/api/session`.
3. Com identidade válida, instancia `SyncClient` por ID GitHub, lê cache validado e carrega `/api/data`. Pendências locais são reconciliadas por revisão; conflito não é resolvido silenciosamente.
4. Após leitura válida, aplica dados iniciais somente quando os marcadores permitem; `showApp()`/`renderAll()` renderizam abas, perfil, estatísticas e alertas. Falha de leitura pode usar cache da conta; sem cache válido ou com sessão inválida, mantém o bloqueio.
5. Ações alteram o estado em memória e chamam `saveState()`. `SyncClient.save()` valida, grava cache com `dirty` e agenda envio com debounce de 1,2 s.
6. `flush()` serializa envios e usa Web Locks quando disponível. A API autentica sessão; um Durable Object por usuário relê o Gist, valida propriedade/visibilidade e compara a revisão hash antes do PATCH/criação.
7. Confirmação atualiza revisão; edições durante a requisição continuam pendentes. Até cinco retentativas são agendadas para erros transitórios específicos. HTTP 401 exige login, 409 exige escolha de versão; não há merge automático.
8. Logout cancela agendamentos e aguarda a fila em andamento, invalida sessão e limpa a interface. Pendências ficam no cache da conta; não há promessa de envio antes de sair. A página avisa ao fechar se há pendências.

### Sessões e API

No Pages, `shared/auth.js` reconhece `https://felipecs613-art.github.io` e usa o Worker externo. `POST /auth/start` cria fluxo de dez minutos com PKCE S256; o navegador guarda state/verifier em `aura.oauth.v2`. O Worker troca o código pelo token GitHub e devolve somente sessão opaca em `aura.session.v2` (`sessionStorage`), enviada como Bearer e vinculada à origem. Fechar a aba pode exigir novo login.

Em mesma origem (Worker/local), login usa redirecionamento e cookies `aura_oauth` e `aura_session`: HttpOnly, SameSite=Lax e Secure em HTTPS. Token GitHub fica apenas no Durable Object de sessão. Sessões duram no máximo sete dias ou a expiração menor informada pelo GitHub; alarmes removem sessões/fluxos expirados. Não há renovação automática nem pedido de `offline_access`.

| Método e rota | Efeito |
| --- | --- |
| `GET /api/health` | `ok`, nome, esquema e presença das duas configurações OAuth; não testa acesso ao Gist |
| `GET /api/auth/login` | Inicia OAuth de mesma origem |
| `GET /api/auth/callback` | Valida/consome fluxo, troca código e cria cookie de sessão |
| `POST /api/auth/start` | Inicia OAuth para origem Pages autorizada |
| `POST /api/auth/exchange` | Consome state/PKCE e cria sessão opaca Pages |
| `GET /api/session` | Identidade pública da conta autenticada |
| `POST /api/auth/logout` | Invalida sessão da aplicação; não revoga OAuth no GitHub |
| `GET /api/data` | Estado, revisão e ID do Gist |
| `POST /api/data` | Recebe `{ data, revision }`, valida e grava ou responde conflito |

O mesmo binding `AURA` e classe `AuraStore` atendem objetos separados por nomes `oauth:<hash>`, `session:<hash>` e `user:<id>`. Objetos de usuário guardam vínculo com o Gist e serializam operações; o estado de estudos reside no Gist e no cache, não como banco de missões no Durable Object.

## Modelo de dados e compatibilidade

- Raiz: `version`, `profile`, `xp`, `coins`, `tasks`, `rewards`, `redemptions`, `exams`, `currentExamId`, `currentCycle`, `tceGoSeeded`, `seededMissionSets`, `createdAt`.
- Missão: ID, título, disciplina, link, prazo, ciclo, importância, conclusão, datas, `examId`, `accuracyByCycle` e `history` (status, edição e transferência).
- Concurso: ID, nome, banca, início/fim, edital, prova, taxa, inscrição realizada e criação. `registrationDate` legado é mantido como alias do início; nenhum fim é inventado na migração.
- Recompensa: ID, nome, descrição, preço, ícone e criação. Resgate: ID, vínculo, nome/preço capturados e data.

`validateState` aceita versões 1, 2, 3 e 4, normaliza para 4 e descarta campos desconhecidos. Limites: 750.000 bytes de estado normalizado, 5.000 missões, 200 concursos, 1.000 recompensas, 5.000 resgates e 2.000 eventos por missão. Links só HTTP/HTTPS; acertos 0–100; datas civis precisam existir no calendário.

O Gist usa arquivo **`aura-data.json`** e envelope `{ app: "Aula Tracker", data }`; o Worker também lê `app: "Aura Tracker"` e estado antigo sem envelope. Descoberta pagina a API e verifica conta proprietária, Gist secreto, conteúdo íntegro e limites. Múltiplos candidatos geram conflito. Gist removido/inválido/truncado não é substituído automaticamente.

Cache: `auraTracker.user.<github-id>.v1`, com estado, revisão, dirty e identificador de edição. Revisão é hash do conteúdo do arquivo. Outra aba alterando o cache provoca conflito para preservar a cópia aberta. O aviso permite baixar backup e escolher nuvem ou cópia local, com confirmação. Edições diretas no GitHub não têm garantia de comparação e escrita atômica com este Worker.

## Executar localmente

```sh
npm ci
```

Copie `.dev.vars.example` para `.dev.vars`, preenchendo `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` de uma OAuth App de desenvolvimento separada. Nunca versionar os valores. `ALLOWED_USER` é restrição opcional de login no Worker, ausente do modelo mínimo.

Para a porta padrão, configure a OAuth App com Homepage `http://127.0.0.1:8787` e callback `http://127.0.0.1:8787/api/auth/callback`:

```sh
npm run dev
```

Se a porta estiver ocupada, escolha outra e alinhe servidor, Homepage e callback. Não encerre servidores de outros projetos. Após editar frontend, rode `npm run build` novamente: Wrangler serve `dist/`, não os arquivos da raiz. Abrir `index.html` diretamente não fornece API.

## Testes e validação

```sh
npm run check
npm test
npm run build
npm run test:browser
```

`check` faz análise sintática de `app.js`, `worker/index.js` e `shared/state.js`; não é lint completo. `npm test` usa `node:test`. Playwright inicia Worker exclusivo em `127.0.0.1:8793`, sem reutilizar servidor existente. Os testes simulam GitHub/contas/Gists e não requerem acesso a dados reais. Cobrem OAuth/PKCE, isolamento de cache, conflito, falhas de rede, migração, CSV, inscrições, previsão, ciclos e troca de concurso.

Instale Chromium com `npx playwright install chromium`, ou use Edge instalado no PowerShell:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:browser
```

Para mudança de Worker/infra, complemente com `npx wrangler deploy --dry-run`. OAuth real, permissões da conta e callback precisam de verificação própria; testes simulados não comprovam esses serviços. Veja o registro da revisão ao final, sem confundir comandos recomendados com executados.

## Produção e publicação

- Site configurado: [Aula Tracker](https://felipecs613-art.github.io/aura/).
- API configurada: `https://aura-auth.felipecs613.workers.dev/api`.
- Callback OAuth Pages: `https://felipecs613-art.github.io/aura` (sem barra final).
- Repositório: `felipecs613-art/aura`, branch `main`. Pages serve a raiz com `.nojekyll`; Worker também pode servir os assets da pasta `dist/` em mesma origem.
- Worker `aura-auth`; binding `AURA`; classe `AuraStore`; migração SQLite `v1`; `compatibility_date` 2026-10-01. Não renomear sem plano de migração.

Segredos necessários no Worker: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`. Opcional: `ALLOWED_USER`. `PAGES_URL` é configuração pública em `wrangler.jsonc`. Para configurar um ambiente novo, use Wrangler login e `wrangler secret put` para cada segredo; preserve os segredos existentes ao atualizar.

Publicação funcional, quando autorizada:

1. Revisar diff, testar e gerar `dist/` somente com assets públicos; o build atual não remove resíduos antigos.
2. Conferir bundle com `npx wrangler deploy --dry-run`.
3. Publicar Worker com `npx wrangler deploy --keep-vars` e atualizar os assets do Pages em `main`, coordenando compatibilidade de esquema/API. `npm run deploy` faz build/deploy, mas não inclui `--keep-vars`.
4. Aguardar o deploy do Pages e verificar arquivos públicos, login quando aplicável e `/api/health`. Não considerar push como prova de publicação.

Mudança de domínio exige alinhar `shared/auth.js`, `PAGES_URL`, configuração Pages e callback OAuth. Modalidade só Worker requer callback `https://SEU-DOMINIO/api/auth/callback` e OAuth App adequada. Frontend e backend de versões incompatíveis podem descartar campos novos.

## Segurança e limitações conhecidas

Gists **secretos não são privados**: quem obtiver a URL pode ler conteúdo e histórico. Não há criptografia de aplicação. O escopo OAuth `gist` concede acesso amplo; o código restringe operações ao Gist identificado. O cache local também contém o estado em claro e persiste após logout.

O Worker valida origem/CORS, protege cookies em mesma origem, aplica limites de corpo e valida estado. A CSP dos assets do Worker não se aplica automaticamente aos arquivos servidos pelo Pages. A sessão Pages em sessionStorage é acessível a scripts da mesma origem; cuidado com XSS e outros projetos em `github.io` na mesma origem.

Riscos concretos e propostas estão em [ROADMAP.md](ROADMAP.md): escopo global de ações em lote, vínculos órfãos, rollback incompleto em algumas mutações, fórmulas em CSV, resíduos de build, semântica de conclusão, limites de armazenamento e ausência de CI. Não foram corrigidos nesta etapa. `.gitignore` reduz inclusões acidentais, mas não protege arquivos já rastreados nem substitui revisão de publicação e rotação de segredo exposto.

## Última revisão documental

2026-11-28: revisão dos arquivos de aplicação, módulos compartilhados, Worker, configuração, build, manifest/lock, testes e histórico Git. Excluídos da análise como fontes do aplicativo: dependências geradas, backups/dados locais, credenciais e diretório externo `Microsoft/`.

Verificações executadas: `npm run check` aprovado; `npm test` com 29 testes aprovados; quatro links locais verificados; 20 casos de `.gitignore` conferidos (12 exclusões e oito permissões, incluindo exemplos e fixtures); nenhum arquivo já rastreado passou a ser ignorado; `git diff --check` sem erros. Testes de navegador, build de deploy e acesso real a OAuth/Gists não foram executados nesta revisão documental. Não foram alteradas funcionalidades nem realizado deploy nesta etapa.

## Validação da implementação de Desempenho

2026-11-28: análise sintática aprovada; 34 testes Node e 19 testes de navegador aprovados, com dois testes de desempenho repetidos após o ajuste visual final. Build e dry-run do Worker aprovados, saída revisada com 14 arquivos públicos. Nenhuma credencial ou cópia de dados reais foi incluída. Publicação coordenada confirmada em 2026-11-28: commit b41b382 no Pages e Worker d56e6039-dfdf-4bf8-8e48-3df971cb1f14. Smoke test do endereço público com dados fictícios: HTTP 200, seis painéis, radar e nenhum erro JavaScript. API /health informa esquema 4 e OAuth configurado; isso não representa leitura ou teste do Gist real da conta.
