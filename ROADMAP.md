# Roadmap — Aula Tracker

Revisado em 2026-11-28, sobre o código de `be6caf8`. Nenhuma melhoria funcional abaixo foi implementada nesta revisão. Prioridades indicam impacto, não compromisso de prazo. Fontes: inspeção local dos módulos, testes e configuração; nenhuma auditoria de conta ou infraestrutura de produção foi realizada.

## Prioridade alta — integridade e segurança

| ID | Evidência atual e risco | Melhoria proposta / critério de conclusão |
| --- | --- | --- |
| R01 | `duplicateCycle`, `moveCycle` e `deleteCycle` em `app.js` usam `state.tasks` global, enquanto a lista filtra o concurso atual. Uma ação de ciclo pode atingir concursos invisíveis. | Definir explicitamente o escopo da ação na interface; testar dois concursos e comprovar que registros fora do escopo não mudam. |
| R02 | Exclusão de concurso preserva `task.examId`; `validateState` aceita esse vínculo. A lista não permite selecionar o concurso excluído. CSV legado pode criar missões sem vínculo, invisíveis enquanto houver concurso atual. | Criar visão de missões sem vínculo/órfãs e ferramenta de reassociação, sem migração destrutiva ou associação automática. Testar exclusão, CSV e recuperação. |
| R03 | `saveState()` sinaliza falha, mas vários handlers já mutaram `state` e não restauram o snapshot (ex.: edição/exclusão de concurso, restauração JSON). Conclusão de missão já possui rollback próprio. | Padronizar mutações transacionais; simular quota de localStorage, erro de validação e conflito entre abas, garantindo coerência entre tela, memória e cache. |
| R04 | `shared/csv.js:encode` coloca aspas nas células, mas não neutraliza fórmulas iniciadas por `=`, `+`, `-`, `@`. Dados importados/exportados podem ser interpretados por planilhas. | Definir política de exportação segura e compatibilidade de reimportação, com testes em células maliciosas; não confundir aspas CSV com proteção de fórmula. |
| R05 | `scripts/build.mjs` copia uma lista permitida, mas não limpa `dist/`; Wrangler publica o diretório inteiro. Um resíduo local pode entrar no deploy. | Gerar saída limpa ou verificar manifesto antes do deploy; comprovar exclusão de arquivo residual e impossibilidade de publicar dados locais. |
| R06 | JSON no Gist secreto e cache local não recebem criptografia de aplicação. Escopo OAuth `gist` é amplo; sessão Pages é legível pelo JavaScript. | Definir necessidade de confidencialidade, avaliar armazenamento com ACL ou criptografia e recuperação de chaves. Revisar XSS, dependências e origem; não prometer privacidade apenas pelo termo “secreto”. |
| R07 | O Worker aplica CSP a seus assets, mas o frontend principal é servido pelo Pages. `isPages()` e CORS reconhecem a origem inteira `felipecs613-art.github.io`, não apenas `/aura/`. | Avaliar domínio dedicado e política de segurança para o frontend público. Documentar a fronteira de confiança entre projetos na mesma origem e testar as duas modalidades. |

## Prioridade média — previsibilidade e manutenção

| ID | Evidência atual e risco | Melhoria proposta / critério de conclusão |
| --- | --- | --- |
| R08 | Previsão (`shared/planning.js`) conta conclusões positivas por missão/ciclo no dia; evento posterior de reabertura não as anula. Estatísticas em `completedInCycle` também podem usar acerto preenchido como evidência de conclusão. | Definir semântica de “realizada/concluída”, auditar migrações e testar reabertura, preenchimento manual e múltiplas conclusões. Preservar histórico. |
| R09 | `seedInitialMissions()` e o concurso TCE-GO estão embutidos em `app.js`; o identificador de missão inicial é fixo. | Tornar plano inicial uma escolha explícita/template; testar marcador, exclusão e deduplicação sem repopular contas existentes. |
| R10 | `/api/data` transfere o estado completo; limite 750.000 bytes e histórico até 2.000 eventos por missão. Cache é síncrono em localStorage. | Medir latência e tamanho; avisar antes dos limites, avaliar arquivo/arquivo histórico ou armazenamento alternativo, com caminho de migração e backup. |
| R11 | Revisão/hash protege clientes do mesmo Worker, mas não há comparação e gravação atômica contra edições diretas no GitHub. Conflitos requerem escolher uma cópia inteira. | Melhorar comparação visual de versões e recuperação; investigar garantias disponíveis antes de prometer merge automático ou atomicidade externa. |
| R12 | `app.js` concentra domínio, UI, seeds e eventos; `npm run check` cobre só três arquivos. | Extrair módulos aos poucos e ampliar análise estática/formatador com mudança controlada. Manter contratos e testes de comportamento. |
| R13 | Não existe workflow de CI versionado em `.github/workflows/`; Pages é configurado fora do repositório. Deploy de Worker e Pages é separado. | Criar CI de testes/build e procedimento de deploy coordenado/rollback. Não inserir segredos em workflows ou logs. |
| R14 | Dependências têm intervalos no manifest, mas instalação reproduzível depende do lock; `package.json` não declara `engines`. Não foi feita auditoria de vulnerabilidades nesta revisão. | Declarar runtime suportado e rotina de revisão do lock/advisories, testando upgrades antes de publicar. Não inferir vulnerabilidade só pela versão. |
| R15 | Alertas e datas dependem do relógio/fuso do navegador; nenhuma notificação funciona com a página fechada. | Documentar e testar mudança de fuso/dia; considerar meta diária configurável e avisos externos apenas mediante requisito próprio. |
| R16 | Sessões OAuth iniciais e Gists dependem de serviços externos; não há limitador próprio por cliente no código da API. `/api/health` só verifica presença de configuração. | Avaliar abuso/custos, limites da plataforma e observabilidade sem dados sensíveis; distinguir saúde da API de disponibilidade real do GitHub/Gist. |

## Evoluções de produto a avaliar

- [x] Relatórios por disciplina/concurso e evolução de acerto; média por missão separada da taxa por questões exatas.
- [ ] Planejamento por dias de estudo e metas configuráveis, preservando a meta atual de três enquanto não houver mudança autorizada.
- [ ] Melhor acessibilidade dos modais (foco, teclado e leitor de tela), testes mobile e regressão visual.
- [ ] Comparação de backups antes de restaurar e assistente de importação com prévia/deduplicação.
- [ ] Melhor experiência para Gist ambíguo ou removido, mantendo recuperação manual segura.
- [ ] Documentar limites de uso e recuperação de conta, com teste de restauração usando apenas dados sintéticos.

## Já disponível (não tratar como pendência)

- [x] Aba Desempenho e seis gráficos por concurso, contagens de questões/acertos, esquema 4 e migração sem inventar acertos (2026-11-28).

R08 permanece relevante para a semântica histórica de conclusão; a nova atividade deduplica por missão/ciclo e respeita reabertura. R14: a instalação do lockfile nesta etapa reportou três avisos de vulnerabilidade (dois moderados e um alto); dependências não foram atualizadas incidentalmente e a análise dos advisories permanece pendente.

- [x] GitHub OAuth com PKCE e sessões de aplicação; tokens GitHub no servidor.
- [x] Gist secreto por conta, cache isolado, retentativas e resolução explícita de conflitos.
- [x] Missões, quatro ciclos, acertos, histórico, moedas e recompensas.
- [x] Inscrição inicial/final, edital e alertas de prazo de concursos.
- [x] CSV separado de missões e concursos, backup JSON e importação de dados antigos.
- [x] Ciclo atual/próximo, ordem Z–A no próximo e previsão descontando trabalho diário.
- [x] Nome Aula Tracker e favicon.
- [x] Lista, estatísticas e previsão por concurso atual.
- [x] Documentação permanente organizada nesta revisão.

Para cada implementação futura, vincular o ID do item ao changelog, registrar testes e revisar estas prioridades. Nenhum item autoriza, por si só, alteração de dados reais ou implantação.

### Remoção solicitada em 2026-11-28

A loja de recompensas foi retirada da interface por solicitação do usuário. O marco histórico de recompensas acima não significa funcionalidade atual. Não reintroduzir sem solicitação; dados antigos continuam preservados.
