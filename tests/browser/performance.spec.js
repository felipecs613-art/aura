import { test, expect } from '@playwright/test';
import { emptyState, validateState } from '../../shared/state.js';

async function account(page) {
  let data = validateState({ ...emptyState(), currentExamId: 'a', tceGoSeeded: true, seededMissionSets: ['TCE_GO_Analise_FCC_Espacado_v1'],
    exams: [{ id: 'a', name: 'Concurso A' }, { id: 'b', name: 'Concurso B' }],
    tasks: ['Redes', 'Direito', 'Português'].map((subject, i) => ({ id: `t${i}`, title: `Estudar ${subject}`, subject, examId: 'a', cycle: 1, done: false, importance: 'medium', accuracyByCycle: i === 1 ? { 1: 75.5 } : {} })) });
  let revision = 0;
  await page.route('**/api/session', route => route.fulfill({ json: { user: { id: 1, login: 'alice' } } }));
  await page.route('**/api/data', route => {
    if (route.request().method() === 'POST') { data = validateState(route.request().postDataJSON().data); revision++; }
    return route.fulfill({ json: { data, revision: `r${revision}` } });
  });
  await page.goto('/');
  await expect(page.locator('.task-title')).toHaveCount(3);
  return { get data() { return data; } };
}

test('questões variáveis, percentual calculado, gráficos e concurso persistem', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const cloud = await account(page);
  await expect(page.locator('#taskGrid')).toContainText('27 questões por missão');
  await expect(page.locator('#taskGrid')).toContainText('27 questões (padrão legado)');
  await page.locator('[data-task-id="t0"] [data-toggle-task]').click();
  await expect(page.locator('#completionAnswered')).toHaveValue('27');
  await page.locator('#completionCorrect').fill('28');
  await page.locator('#confirmCompletionButton').click();
  await expect(page.locator('#completionModal')).toBeVisible();
  await page.locator('#completionAnswered').fill('30');
  await page.locator('#completionCorrect').fill('24');
  await expect(page.locator('#completionPercent')).toHaveText('Acerto calculado: 80%');
  await page.locator('#confirmCompletionButton').click();
  await expect(page.locator('#completionModal')).toBeHidden();
  await expect(page.locator('#syncIndicator')).toHaveText('Sincronizado');
  expect(cloud.data.tasks[0].questionResultsByCycle[1]).toMatchObject({ answered: 30, correct: 24, legacy: false });
  expect(cloud.data.tasks[0].accuracyByCycle[1]).toBe(80);
  expect(cloud.data.tasks[0].cycle).toBe(2);
  await page.locator('[data-view="performance"]').click();
  await expect(page.locator('#performanceView')).toBeVisible();
  await expect(page.locator('.chart-panel')).toHaveCount(6);
  await expect(page.getByRole('img', { name: /Radar de acerto/ })).toBeVisible();
  await expect(page.locator('#performanceContent')).toContainText('24 acertos / 30 respondidas');
  await expect(page.locator('.activity-day')).toHaveCount(84);
  await page.locator('#performanceCycle').selectOption('2');
  await expect(page.locator('#performanceContent')).toContainText('0 de 3 missões avaliadas');
  await page.locator('#performanceCycle').selectOption('latest');
  await page.screenshot({ path: 'test-results/performance-desktop.png', fullPage: true });
  await page.reload();
  await page.locator('[data-view="performance"]').click();
  await expect(page.locator('#performanceContent')).toContainText('24 acertos / 30 respondidas');
  await page.locator('[data-view="exams"]').click();
  await page.locator('[data-exam-action="promote"][data-exam-id="b"]').click();
  await page.locator('[data-view="performance"]').click();
  await expect(page.locator('.performance-context')).toHaveText('Concurso B');
  await expect(page.locator('#performanceContent')).toContainText('0 de 0 missões avaliadas');
  expect(errors).toEqual([]);
});

test('edição mantém legado, aceita zero acertos e funciona no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cloud = await account(page);
  await page.locator('[data-task-id="t1"] [data-task-menu]').click();
  await page.locator('[data-action="edit"]').click();
  await expect(page.locator('#taskAnswered')).toHaveValue('27');
  await expect(page.locator('#taskCorrect')).toHaveValue('');
  await page.locator('#saveTaskButton').click();
  await expect(page.locator('#syncIndicator')).toHaveText('Sincronizado');
  expect(cloud.data.tasks[1].accuracyByCycle[1]).toBe(75.5);
  await page.locator('[data-task-id="t2"] [data-toggle-task]').click();
  await page.locator('#completionCorrect').fill('0');
  await page.locator('#confirmCompletionButton').click();
  await expect(page.locator('#syncIndicator')).toHaveText('Sincronizado');
  expect(cloud.data.tasks[2].questionResultsByCycle[1].correct).toBe(0);
  await page.locator('[data-view="performance"]').click();
  await expect(page.locator('#performanceView')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/performance-mobile.png', fullPage: true });
});
