const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
export const localDay = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const subjectKey = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
export function taskResults(task) {
  return [1, 2, 3, 4].flatMap(cycle => {
    const result = task.questionResultsByCycle?.[cycle];
    const accuracy = result && result.correct !== null ? result.correct / result.answered * 100 : task.accuracyByCycle?.[cycle];
    return typeof accuracy === 'number' && Number.isFinite(accuracy) ? [{ cycle, accuracy, result }] : [];
  });
}
export function completedCycle(task, cycle) {
  return (Number(task.cycle) === cycle && task.done) || taskResults(task).some(r => r.cycle === cycle) ||
    (task.history || []).some(e => e.type === 'status' && e.done && Number(e.cycle) === cycle);
}
export function participatedCycle(task, cycle) {
  return Number(task.cycle) === cycle || completedCycle(task, cycle) ||
    (task.history || []).some(e => e.type === 'cycle_transfer' && (e.from === cycle || e.to === cycle));
}
export function performanceData(state, { cycle = 'latest', now = new Date() } = {}) {
  const tasks = state.tasks.filter(t => (t.examId || '') === (state.currentExamId || ''));
  const progressCycle = cycle === 'latest' ? Number(state.currentCycle) : Number(cycle);
  const groups = new Map();
  const selected = [];
  const events = [];
  const weekly = new Map();
  const activity = new Map();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cutoff = new Date(today); cutoff.setDate(cutoff.getDate() - 83);
  for (const task of tasks) {
    const subject = String(task.subject || '').trim().replace(/\s+/g, ' ') || 'Sem disciplina';
    const key = subjectKey(subject);
    if (!groups.has(key)) groups.set(key, { name: subject, tasks: [], values: [], cycles: [[], [], [], []], pending: 0, done: 0 });
    const group = groups.get(key); group.tasks.push(task);
    const results = taskResults(task);
    for (const result of results) group.cycles[result.cycle - 1].push(result.accuracy);
    const result = cycle === 'latest' ? results.at(-1) : results.find(r => r.cycle === Number(cycle));
    if (result) { selected.push({ task, ...result }); group.values.push(result.accuracy); }
    if (participatedCycle(task, progressCycle)) {
      if (completedCycle(task, progressCycle)) group.done++; else group.pending++;
    }
    // Uma conclusão por missão/ciclo; reabertura posterior desse ciclo a invalida.
    const completions = new Map();
    for (const event of task.history || []) {
      if (event.type !== 'status') continue;
      const c = Number(event.cycle || task.cycle);
      if (event.done) completions.set(c, event); else completions.delete(c);
    }
    for (const [c, event] of completions) {
      const date = new Date(event.at);
      if (!Number.isFinite(date.getTime()) || date > now) continue;
      const day = localDay(date);
      if (date >= cutoff) activity.set(day, (activity.get(day) || 0) + 1);
      if (cycle !== 'latest' && c !== Number(cycle)) continue;
      events.push({ ...event, taskId: task.id, cycle: c });
      const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
      const week = localDay(monday);
      if (!weekly.has(week)) weekly.set(week, { week, values: [], answered: 0, correct: 0, count: 0 });
      const bucket = weekly.get(week); bucket.count++;
      const accuracy = event.questions ? event.questions.correct / event.questions.answered * 100 : event.accuracy;
      if (typeof accuracy === 'number') bucket.values.push(accuracy);
      if (event.questions) { bucket.answered += event.questions.answered; bucket.correct += event.questions.correct; }
    }
  }
  const exact = selected.filter(s => s.result && s.result.correct !== null);
  const answered = exact.reduce((sum, s) => sum + s.result.answered, 0);
  const correct = exact.reduce((sum, s) => sum + s.result.correct, 0);
  const subjects = [...groups.values()].map(g => ({ ...g, average: mean(g.values), evaluated: g.values.length, cycles: g.cycles.map(mean) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const paired = tasks.flatMap(t => {
    const results = taskResults(t), a = results.find(r => r.cycle === 1), b = results.find(r => r.cycle === 2);
    return a && b ? [b.accuracy - a.accuracy] : [];
  });
  let activeDays = 0;
  for (let i = 0; i < 7; i++) { const day = new Date(today); day.setDate(day.getDate() - i); if (activity.has(localDay(day))) activeDays++; }
  const heatmap = Array.from({ length: 84 }, (_, i) => { const day = new Date(cutoff); day.setDate(day.getDate() + i); return { day: localDay(day), count: activity.get(localDay(day)) || 0 }; });
  return { tasks, selected, subjects, progressCycle, average: mean(selected.map(s => s.accuracy)), answered, correct,
    weighted: answered ? correct / answered * 100 : null, legacy: selected.length - exact.length,
    coverage: tasks.length ? selected.length / tasks.length * 100 : 0, activeDays, pairedChange: mean(paired), pairedCount: paired.length,
    weeks: [...weekly.values()].sort((a, b) => a.week.localeCompare(b.week)).slice(-12).map(w => ({ ...w, average: mean(w.values) })), heatmap, events };
}
