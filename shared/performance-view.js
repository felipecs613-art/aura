import { performanceData } from './performance.js';
const esc = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const pct = value => value === null ? 'Sem dados' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const empty = text => `<p class="chart-empty">${text}</p>`;
const svg = (content, label, height = 330) => `<svg class="performance-svg" viewBox="0 0 600 ${height}" role="img" aria-label="${esc(label)}">${content}</svg>`;
const colors = ['#63e2ba', '#7cacf9', '#f5c96b', '#b9a0ff'];
function radar(subjects) {
  if (!subjects.some(s => s.average !== null)) return empty('Registre um resultado para visualizar o radar.');
  const n = subjects.length, radius = 112, cx = 300, cy = 165;
  const point = (i, r) => [cx + Math.cos(i / n * Math.PI * 2 - Math.PI / 2) * r, cy + Math.sin(i / n * Math.PI * 2 - Math.PI / 2) * r];
  let content = [25, 50, 75, 100].map(v => `<circle cx="${cx}" cy="${cy}" r="${radius * v / 100}" fill="none" stroke="#334155"/><text x="${cx + 4}" y="${cy - radius * v / 100 - 3}" class="chart-tick">${v}%</text>`).join('');
  content += subjects.map((s, i) => {
    const [x, y] = point(i, radius), [tx, ty] = point(i, radius + 29);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#334155"/><text x="${tx}" y="${ty}" text-anchor="${tx < cx - 10 ? 'end' : tx > cx + 10 ? 'start' : 'middle'}" class="chart-label"><title>${esc(s.name)}</title>${esc(s.name.length > 20 ? s.name.slice(0, 18) + '…' : s.name)}</text>`;
  }).join('');
  // Só desenha polígono quando todos os eixos possuem dados. Ausência não vira zero.
  if (n >= 3 && subjects.every(s => s.average !== null)) content += `<polygon points="${subjects.map((s, i) => point(i, radius * s.average / 100).join(',')).join(' ')}" fill="#63e2ba" fill-opacity=".15" stroke="#63e2ba" stroke-width="2"/>`;
  content += subjects.map((s, i) => {
    if (s.average === null) return '';
    const [x, y] = point(i, radius * s.average / 100);
    return `<circle cx="${x}" cy="${y}" r="5" fill="#63e2ba"><title>${esc(s.name)}: ${pct(s.average)} · ${s.evaluated} de ${s.tasks.length} missões avaliadas</title></circle>`;
  }).join('');
  return svg(content, 'Radar de acerto médio por disciplina, escala de zero a cem por cento');
}
const bar = (name, value, detail, color = colors[0]) => `<div class="metric-row"><div class="metric-row-label"><strong>${esc(name)}</strong><span>${value === null ? 'Sem dados' : pct(value)}</span></div><div class="metric-track"><span style="width:${value ?? 0}%;background:${color}"></span></div><small>${esc(detail)}</small></div>`;
function evolution(weeks) {
  const valid = weeks.filter(w => w.average !== null);
  if (!valid.length) return empty('A evolução aparecerá com conclusões datadas no histórico.');
  const x = i => 55 + i * 490 / Math.max(1, weeks.length - 1), y = v => 220 - v * 1.8;
  let content = [0, 25, 50, 75, 100].map(v => `<line x1="55" y1="${y(v)}" x2="550" y2="${y(v)}" stroke="#334155"/><text x="10" y="${y(v) + 4}" class="chart-tick">${v}%</text>`).join('');
  content += `<polyline points="${weeks.flatMap((w, i) => w.average === null ? [] : [`${x(i)},${y(w.average)}`]).join(' ')}" fill="none" stroke="#7cacf9" stroke-width="3"/>`;
  content += weeks.map((w, i) => w.average === null ? '' : `<circle cx="${x(i)}" cy="${y(w.average)}" r="5" fill="#7cacf9"><title>Semana ${w.week}: ${pct(w.average)} · ${w.values.length} avaliações · ${w.answered} questões com contagem exata</title></circle><text x="${x(i)}" y="245" text-anchor="middle" class="chart-tick">${w.week.slice(8)}/${w.week.slice(5, 7)}</text>`).join('');
  return svg(content, 'Evolução semanal do percentual médio das conclusões', 270) + `<ul class="chart-data-list">${weeks.map(w => `<li>Semana ${esc(w.week)}: ${pct(w.average)} · ${w.values.length} avaliações</li>`).join('')}</ul>`;
}
export function renderPerformance(container, state, options = {}) {
  const data = performanceData(state, options);
  const exam = state.exams.find(e => e.id === state.currentExamId);
  const card = (name, value, detail) => `<article class="panel performance-stat"><small>${name}</small><strong>${value}</strong><span>${detail}</span></article>`;
  const subjects = data.subjects;
  container.innerHTML = `<div class="performance-context">${esc(exam?.name || 'Missões sem concurso vinculado')}</div>
    <div class="performance-stats">
      ${card('Acerto médio', pct(data.average), 'Último resultado de cada missão no recorte')}
      ${card('Taxa por questões', pct(data.weighted), `${data.correct} acertos / ${data.answered} respondidas com contagem exata`)}
      ${card('Cobertura de avaliação', pct(data.coverage), `${data.selected.length} de ${data.tasks.length} missões avaliadas`)}
      ${card('Constância', `${data.activeDays}/7 dias`, 'Dias com conclusão na última semana')}
      ${card('Evolução C1 → C2', data.pairedChange === null ? 'Sem dados' : `${data.pairedChange > 0 ? '+' : ''}${data.pairedChange.toFixed(1)} p.p.`, `${data.pairedCount} missões avaliadas nos dois ciclos`)}
    </div>
    <p class="performance-note">Os gráficos de acerto usam a média dos percentuais por missão. A taxa por questões pondera apenas contagens exatas. ${data.legacy} resultado(s) legado(s) no recorte mantêm o percentual original e o padrão de 27 questões, sem acertos presumidos. Atividade considera todos os ciclos deste concurso.</p>
    <div class="performance-grid">
      <section class="panel chart-panel"><h2>Radar por disciplina</h2><p>Escala de 0 a 100%. Disciplinas sem avaliação permanecem sem dados.</p>${radar(subjects)}<details><summary>Ver valores e amostra por disciplina</summary><ul class="chart-data-list">${subjects.map(s => `<li>${esc(s.name)}: ${pct(s.average)} · ${s.evaluated}/${s.tasks.length} avaliadas</li>`).join('') || '<li>Nenhuma disciplina cadastrada.</li>'}</ul></details></section>
      <section class="panel chart-panel"><h2>Onde melhorar</h2><p>Disciplinas com menor acerto primeiro.</p>${[...subjects].sort((a, b) => (a.average ?? 101) - (b.average ?? 101)).map(s => bar(s.name, s.average, `${s.evaluated} de ${s.tasks.length} missões avaliadas`)).join('') || empty('Nenhuma missão neste concurso.')}</section>
      <section class="panel chart-panel"><h2>Evolução semanal</h2><p>Média das avaliações concluídas em cada semana; até 12 semanas com registros. Pontos com amostras diferentes.</p>${evolution(data.weeks)}</section>
      <section class="panel chart-panel"><h2>Progresso por disciplina · ciclo ${data.progressCycle}</h2><p>Cobertura das missões deste ciclo, separada do percentual de acerto.</p>${subjects.map(s => bar(s.name, s.done + s.pending ? s.done / (s.done + s.pending) * 100 : null, `${s.done} concluídas · ${s.pending} pendentes`, colors[2])).join('') || empty('Nenhuma missão neste concurso.')}</section>
      <section class="panel chart-panel"><h2>Atividade · últimas 12 semanas</h2><p>Cada quadrado é um dia. Intensidade indica conclusões; passe o cursor para ver a data.</p><div class="activity-heatmap">${data.heatmap.map(d => `<span class="activity-day activity-level-${Math.min(4, d.count)}" tabindex="0" aria-label="${d.day}: ${d.count} conclusões" title="${d.day}: ${d.count} conclusões">${d.count || ''}</span>`).join('')}</div><small>De ${data.heatmap[0].day} a ${data.heatmap.at(-1).day} · calendário local</small></section>
      <section class="panel chart-panel"><h2>Comparação entre ciclos</h2><p>Média por disciplina em cada ciclo. As amostras podem variar; evolução C1 → C2 acima usa as mesmas missões.</p>${subjects.length ? '<div class="comparison-scroll"><table class="comparison-table"><thead><tr><th scope="col">Disciplina</th>' + [1,2,3,4].map(c => '<th scope="col">Ciclo ' + c + '</th>').join('') + '</tr></thead><tbody>' + subjects.map(s => '<tr><th scope="row">' + esc(s.name) + '</th>' + s.cycles.map((value, i) => '<td><strong>' + pct(value) + '</strong><div class="metric-track"><span style="width:' + (value ?? 0) + '%;background:' + colors[i] + '"></span></div><small>' + s.tasks.filter(t => t.accuracyByCycle?.[i+1] !== undefined).length + ' avaliações</small></td>').join('') + '</tr>').join('') + '</tbody></table></div>' : empty('Registre avaliações para comparar os ciclos.')}</section>
    </div>`;
  return data;
}
