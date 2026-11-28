# Histórico de alterações — Aula Tracker

Registro baseado no histórico Git local, sem numeração SemVer inventada. Datas são as datas de commit registradas; não comprovam sozinhas publicação em produção. Operações pessoais em dados/Gists não são releases de código e não são reproduzidas aqui.

## Não publicado

### 2026-11-28 — Remoção da aba Recompensas

- Removidas navegação, loja, formulários e handlers de recompensas, saldo visível e referências a moedas nos cartões/formulários de missões.
- Preservados esquema 4, dados antigos de recompensas/resgates e saldos nos backups e na sincronização; contabilização interna de moedas mantida por compatibilidade.
- Verificação: checagem sintática, 34 testes Node e 19 testes de navegador aprovados; teste de preservação de recompensas/resgates repetido após os ajustes finais; build e dry-run aprovados. Publicação em andamento.

## 2026-11-28 — Desempenho e questões

- Nova aba por concurso atual com radar, barras, evolução semanal, progresso, atividade e comparação entre ciclos; indicadores de média, taxa ponderada, cobertura, constância e evolução pareada.
- Questões respondidas e corretas por missão/ciclo; 27 como padrão ajustável e percentual calculado. Cartões e histórico exibem contagens; aceitam zero acertos.
- Esquema 4 aceita versões 1–3. Percentuais antigos são preservados com 27 como padrão legado e acertos desconhecidos; nenhum acerto foi fabricado. CSV ampliado para 26 colunas; backup/Gist preservam resultados.
- Cópia de trabalho em `Documents/projetos/aula-tracker`, preservando os identificadores OAuth/Worker/Gist.
- Validação: 34 testes Node e 19 testes de navegador aprovados; dois de desempenho repetidos após ajuste visual; build e dry-run aprovados. Publicado no Pages em b41b382 e no Worker versão d56e6039-dfdf-4bf8-8e48-3df971cb1f14. Smoke público com dados fictícios: HTTP 200, seis painéis, radar e zero erros JavaScript; /api/health com esquema 4. Nenhum Gist real foi lido ou alterado pelo smoke test.

### 2026-11-28 — Organização documental

- Criados `AGENTS.md`, `ROADMAP.md` e este `CHANGELOG.md`.
- Reorganizado `README.md` para explicar arquitetura, execução, contratos de dados, funcionalidades, dependências, testes e publicação.
- Ampliado `.gitignore` para variantes de configuração local, credenciais, backups e artefatos temporários; exemplos de configuração continuam versionáveis.
- Riscos identificados por inspeção registrados no roadmap, incluindo operações globais de ciclo, vínculos órfãos, rollback, CSV e resíduos de build.
- Escopo: documentação e regras de exclusão do Git. Sem mudanças em código executável, testes, dependências ou funcionalidades; sem deploy nesta etapa.
- Validação: ver seção “Última revisão documental” do README.

## 2026-11-14

- `be6caf8`: missões filtradas pelo concurso atual; estatísticas e previsão acompanham a seleção. Nova missão pré-seleciona esse concurso; sem atual são mostradas apenas as sem vínculo. Trocar o concurso limpa a busca e atualiza a interface; outros registros continuam salvos.

## 2026-10-25

- `005a3fd`: previsão de término com meta de três missões/dia e calendário local.
- `bad00ff`: contador de realizadas hoje e desconto dessas conclusões da capacidade do dia na previsão.
- `daace57`: nome público alterado de Aura Tracker para Aula Tracker; favicon SVG; leitura compatível com envelopes de Gist antigos e novos.
- `dce62b8`, `fbfd491`: título da aba simplificado, com resultado final **Aula Tracker**.

## 2026-10-24

- `dd5cd21`: rodapé alterna ciclo atual/próximo; próximo ordenado Z–A; remoção da contagem redundante no cartão de progresso.

## 2026-10-23

- `bf6bbfd`: interface 2.0, concursos, quatro ciclos, acertos, histórico e moedas; Pages integrado a OAuth/Worker/Gists e testes automatizados.
- `353023a`: início e fim de inscrição, link do edital, avisos de prazo e esquema de estado 3.
- `aefbfaa`: exportação completa de missões e concursos em CSV.
- `cc275a2`: CSV de missões passa a relacionar concurso somente por ID; metadados completos permanecem no CSV de concursos.

## 2026-10-21

- `cef3ee9`: ajustes de acesso GitHub/CORS e recuperação de identificação de Gist.
- `9f7e5e7`: sincronização centralizada em Cloudflare Worker e diagnóstico. Fluxos históricos foram substituídos pela implementação posterior; não reutilizar como guia atual de autenticação.

## 2026-10-17

- `e816bac`, `5119d6a`: correções de inicialização/listeners de login.
- `4ed2d92`: reorganização visual e remoção de elementos redundantes.

## 2026-10-16

- `dbb56ff`: atualização inicial de arquivos.
- `b84fcb9`: primeira integração de login GitHub e Gist. O título histórico usava “privado”; o armazenamento implementado hoje usa **Gist secreto**, sem criptografia de aplicação.

## 2026-10-15

- `9a214ba`: commit inicial.
