# Instruções de desenvolvimento — Aula Tracker

## Comece aqui

- Leia este arquivo, `README.md`, `ROADMAP.md` e as entradas recentes de `CHANGELOG.md` antes de alterar o projeto. Confirme o estado real em código, testes e `git status`; documentação e histórico de chat não substituem essa conferência.
- Interface e documentação são em português brasileiro. O nome público é **Aula Tracker**. O nome anterior era Aura Tracker.
- Não implemente itens do roadmap automaticamente: são propostas, não autorização para alterar funcionalidades.
- Não sobrescreva alterações locais nem dados de usuário. O diretório local `Microsoft/` não pertence ao aplicativo; não adicionar, remover ou analisar seu conteúdo como parte deste projeto.

## Arquitetura e localização das regras

- Frontend: `index.html`, `styles.css`, `favicon.svg` e `app.js` (módulos ES, sem framework ou dependências de runtime npm).
- `app.js` concentra renderização, eventos, missões, concursos, moedas, recompensas e dados iniciais. Inicializa pela função `bootstrapAuth()`.
- `shared/state.js` é a fronteira única de validação de estado para navegador e Worker; esquema atual 4, com leitura das versões 1, 2, 3 e 4.
- `shared/auth.js`: OAuth e transporte diferente para Pages e mesma origem.
- `shared/client.js` e `shared/sync.js`: API, cache por conta, fila, retentativas e conflitos.
- `shared/csv.js`, `shared/registration.js`, `shared/planning.js`: formatos CSV, alertas e previsão por calendário local.
- `worker/index.js`: API, GitHub OAuth, sessão e Gists através do Durable Object `AuraStore`.
- `scripts/build.mjs`: cópia explícita de assets para `dist/`. Todo novo módulo público deve entrar nessa lista. O build não limpa arquivos antigos.

## Contratos que devem ser preservados

- Manter login GitHub e persistência. Tokens GitHub e Client Secret ficam somente no servidor; nunca colocar em HTML, JavaScript público, logs, documentação ou testes reais.
- Preservar `aura-data.json`, `auraTracker.user.<github-id>.v1`, `auraTracker.data.v1`, `aura.session.v2`, `aura.oauth.v2`, cookies `aura_session`/`aura_oauth`, Worker `aura-auth`, binding `AURA`, classe `AuraStore` e migração `v1`. Alterá-los exige migração explícita; renomeação visual não deve alterá-los.
- O Worker aceita envelopes `app: "Aura Tracker"` e `app: "Aula Tracker"`, além de estado legado sem envelope. Novos Gists usam o segundo nome.
- Validar campos novos nas duas pontas e preservar backups, CSV, histórico, IDs e saldos. `validateState` descarta campos desconhecidos: frontend novo com backend antigo pode perder campos. Planejar compatibilidade e implantação coordenada.
- Nunca recriar Gist inválido, público, ausente ou ambíguo silenciosamente. Nunca resolver conflito substituindo dados sem a escolha explícita prevista pela interface.
- Cache e pendências são separados por ID GitHub. Não atribuir automaticamente cache legado a uma conta.
- Não substituir revisão/hash por gravação cega. Preservar alterações feitas durante uma requisição e coordenação entre abas.
- Missões, estatísticas e previsão acompanham o concurso atual; sem concurso atual, a lista mostra apenas missões sem vínculo. Exportações e backups são globais. Operações em lote de ciclos ainda são globais: não mudar seu escopo incidentalmente.
- Concluir missão nos ciclos 1–3 registra acerto/histórico, concede moedas e move a mesma missão para o ciclo seguinte, pendente e sem prazo. No ciclo 4 ela permanece concluída. Preservar XP legado.
- Datas de inscrição e previsão usam dias locais; não converter datas civis em deslocamentos UTC que mudem o dia. Previsão: meta de três, descontadas conclusões de hoje do concurso atual.
- Preservar marcadores `tceGoSeeded` e `seededMissionSets`; não executar cargas iniciais novamente nem modificar dados reais para testar.
- Escapar conteúdo de usuário antes de `innerHTML`; validar links HTTP/HTTPS. A política CSP do Worker não é automaticamente aplicada pelo GitHub Pages.

## Ambiente e verificações

Node.js >=22; npm; dependências fixadas por `package-lock.json`. Use `npm ci`, não atualize dependências incidentalmente.

```sh
npm run check
npm test
npm run build
npm run test:browser
```

- Escolha verificações proporcionais à alteração. Mudança só em documentação não exige navegador ou deploy; confira links, comandos, diff e regras do `.gitignore`.
- Para mudanças de interface, OAuth ou persistência, execute testes de navegador. Eles usam conta/API simuladas, sem dados ou credenciais de produção.
- Playwright inicia Worker exclusivo em `127.0.0.1:8793`, com `reuseExistingServer: false`. Não reutilizar nem encerrar servidores de outros projetos; a porta padrão 8787 pode estar ocupada.
- No PowerShell, Edge instalado pode ser usado com `$env:PLAYWRIGHT_CHANNEL = 'msedge'`. Alternativa: `npx playwright install chromium`.
- `npm run dev` serve o conteúdo de `dist/`; execute novo build após mudar o frontend. Abrir HTML diretamente não oferece API.
- Não criar testes que apenas repitam texto ou implementação de alterações visuais triviais. Para comportamento novo, testar o resultado e limites relevantes.

## Publicação e proteção de dados

- Publicar somente quando fizer parte do escopo autorizado. Revisar arquivos explicitamente; evitar `git add .` e pushes forçados.
- Produção: Pages em `https://felipecs613-art.github.io/aura/`; API em `https://aura-auth.felipecs613.workers.dev/api`. Callback OAuth do Pages configurado sem barra final: `https://felipecs613-art.github.io/aura`.
- Antes do deploy funcional: verificar testes aplicáveis, `npm run build` e `npx wrangler deploy --dry-run`; revisar `dist/` para garantir que só contenha assets públicos. Build por cópia não remove resíduos.
- Preferir `npx wrangler deploy --keep-vars` para preservar variáveis existentes; segredos são configurados no ambiente Cloudflare. `npm run deploy` não inclui `--keep-vars` atualmente.
- Mudanças em estado/API exigem implantação coordenada Worker/Pages. Após publicar, verificar os assets efetivamente servidos e `/api/health`; push sozinho não confirma publicação.
- Nunca versionar `.dev.vars`, `.env`, credenciais, dumps, perfis de navegador, backups reais ou conteúdo de Gists. Use fixtures sintéticas. `.gitignore` não remove segredos já rastreados: se houver exposição, remover e revogar/rotacionar a credencial.
- Não publicar dados reais em comentários, screenshots ou documentação. Gist secreto não é armazenamento privado e o JSON atual não tem criptografia de aplicação.

## Documentação contínua (parte de cada alteração)

### Contratos de Desempenho e questões

- `shared/questions.js`, `shared/performance.js` e `shared/performance-view.js` implementam contagens, agregação e gráficos SVG sem CDN.
- Esquema atual 4: preservar `questionsPerMission` (padrão 27) e `questionResultsByCycle` em estado, CSV e backups. Percentual exato é derivado de corretas/respondidas.
- Nunca inferir acertos de percentual legado: esses registros têm `correct: null`, `legacy: true` e 27 como padrão legado. Não incluí-los na taxa ponderada por questões.
- Média por missão e taxa por questões possuem denominadores distintos e devem ser rotuladas. Todos os gráficos respeitam o concurso atual; ausência não é zero e datas antigas não são fabricadas.
- Cópia de trabalho desde 2026-11-28: `C:/Users/felip/Documents/projetos/aula-tracker`. A cópia anterior em `Documents/aura` pode estar desatualizada.

1. Atualize `README.md` quando comportamento, arquitetura, dados, configuração ou comandos mudarem.
2. Registre o resultado em `CHANGELOG.md` em **Não publicado**, com data e validação real; não invente versões, commits ou sucesso de deploy.
3. Atualize o status dos itens em `ROADMAP.md`; diferencie riscos observados de hipóteses e marque como concluído apenas o que foi implementado e verificado.
4. Atualize este `AGENTS.md` quando contratos ou procedimentos permanentes mudarem. Evite guardar aqui detalhes temporários ou credenciais.
5. Na entrega, informe arquivos alterados, verificações executadas e pendências. Mantenha contexto suficiente no repositório para a próxima conversa, sem exigir histórico de chat.

Base desta orientação: revisão documental de 2026-11-28 sobre `be6caf8`. Consulte o changelog para evoluções posteriores.

## Recompensas removidas da interface

A navegação contém Missões, Concursos e Desempenho. Não recriar loja, formulários de recompensa ou saldo visível sem novo requisito. Campos rewards, redemptions e coins permanecem no esquema e nos backups para compatibilidade; não apagá-los incidentalmente.
