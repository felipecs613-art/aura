import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, validateState } from '../shared/state.js';
import { questionResult } from '../shared/questions.js';
import { performanceData } from '../shared/performance.js';
import { exportMissionsCsv, importAuraCsv } from '../shared/csv.js';
import { AuraStore } from '../worker/index.js';

const task = (id, extras = {}) => ({ id, title: id, subject: 'TI', cycle: 2, done: false, importance: 'medium', link: '', deadline: '', ...extras });
test('esquema 4 migra percentuais preservando saldos e sem inventar acertos', () => {
  const data = validateState({ ...emptyState(), version: 3, coins: 42, tasks: [task('old', { accuracyByCycle: { 1: 75.5 } })] });
  assert.equal(data.version, 4); assert.equal(data.coins, 42);
  assert.deepEqual(data.tasks[0].questionResultsByCycle[1], { answered: 27, correct: null, at: '', legacy: true });
  assert.equal(data.tasks[0].accuracyByCycle[1], 75.5);
  assert.deepEqual(validateState(data), data);
  const metrics = performanceData(data);
  assert.equal(metrics.average, 75.5); assert.equal(metrics.weighted, null); assert.equal(metrics.legacy, 1);
});
test('questões validam limites e derivam percentual sem arredondar acertos', () => {
  for (const args of [[0, 0], [27, 28], [27, -1], [27, 1.5], [2.5, 1], [100001, 1]]) assert.throws(() => questionResult(...args));
  const data = validateState({ ...emptyState(), tasks: [task('new', { questionResultsByCycle: { 1: questionResult(27, 20) }, accuracyByCycle: { 1: 1 } })] });
  assert.equal(data.tasks[0].accuracyByCycle[1], 20 / 27 * 100);
  assert.equal(questionResult(27, 0).correct, 0);
});
test('médias, taxa ponderada e cobertura separam amostras e concurso atual', () => {
  const data = validateState({ ...emptyState(), currentExamId: 'a', exams: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], tasks: [
    task('one', { examId: 'a', subject: ' TI ', questionResultsByCycle: { 1: questionResult(10, 10) } }),
    task('two', { examId: 'a', subject: 'ti', questionResultsByCycle: { 1: questionResult(90, 0) } }),
    task('none', { examId: 'a', subject: 'Direito' }),
    task('other', { examId: 'b', questionResultsByCycle: { 1: questionResult(100, 100) } }),
  ] });
  const metrics = performanceData(data);
  assert.equal(metrics.average, 50); assert.equal(metrics.weighted, 10);
  assert.equal(metrics.answered, 100); assert.equal(metrics.coverage, 2 / 3 * 100);
  assert.equal(metrics.subjects.length, 2);
  assert.equal(metrics.subjects.find(s => s.name === 'Direito').average, null);
  assert.equal(performanceData(data, { cycle: '2' }).average, null);
});
test('evolução pareada, datas locais e reabertura não duplicam atividade', () => {
  const at = new Date(2026, 10, 28, 9).toISOString();
  const first = task('one', { accuracyByCycle: { 1: 50, 2: 80 }, history: [
    { type: 'status', done: true, cycle: 1, at, accuracy: 50 },
    { type: 'status', done: true, cycle: 1, at, accuracy: 50 },
    { type: 'status', done: true, cycle: 2, at, accuracy: 80 },
    { type: 'status', done: false, cycle: 2, at },
  ] });
  const data = validateState({ ...emptyState(), tasks: [first, task('unpaired', { accuracyByCycle: { 2: 100 } })] });
  const metrics = performanceData(data, { now: new Date(2026, 10, 28, 12) });
  assert.equal(metrics.pairedChange, 30); assert.equal(metrics.pairedCount, 1);
  assert.equal(metrics.activeDays, 1); assert.equal(metrics.heatmap.at(-1).count, 1);
  assert.equal(metrics.weeks[0].average, 50);
});
test('quantidades sobrevivem CSV, JSON e leitura pelo Worker', async () => {
  const result = questionResult(35, 26, '2026-11-28T12:00:00Z');
  const data = validateState({ ...emptyState(), tasks: [task('one', { questionsPerMission: 35, questionResultsByCycle: { 1: result }, history: [{ type: 'status', done: true, cycle: 1, at: result.at, questions: result, accuracy: 26 / 35 * 100 }] })] });
  const csv = importAuraCsv(exportMissionsCsv(data), emptyState()).state;
  assert.deepEqual(csv.tasks, data.tasks);
  const store = new AuraStore({ storage: {} });
  const loaded = await store.decode({ id: 'gist', public: false, owner: { id: 1 }, files: { 'aura-data.json': { content: JSON.stringify({ app: 'Aula Tracker', data }), size: 3000, truncated: false } } }, 1);
  assert.deepEqual(loaded.data, data);
});
