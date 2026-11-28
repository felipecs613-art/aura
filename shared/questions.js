export const DEFAULT_QUESTIONS = 27;
export function questionResult(answered, correct, at = new Date().toISOString()) {
  if (!Number.isSafeInteger(answered) || answered < 1 || answered > 100000 ||
      !Number.isSafeInteger(correct) || correct < 0 || correct > answered) {
    throw new Error('Informe questões inteiras (1 a 100.000) e acertos entre zero e o total respondido.');
  }
  return { answered, correct, at, legacy: false };
}
export const resultAccuracy = result => result?.correct === null || !result ? null : result.correct / result.answered * 100;
