import { Escalao } from '../types';

export const FORMATION_ESCALOES: Escalao[] = [
  'Petizes',
  'Traquinas',
  'Benjamins',
  'Infantis',
  'Iniciados',
  'Juvenis',
  'Juniores'
];

export const FEMALE_FORMATION_ESCALOES: Escalao[] = [
  'Juvenis Femininos',
  'Juniores Femininos'
];

export const ALL_ESCALOES: Escalao[] = [
  'Petizes',
  'Traquinas',
  'Benjamins',
  'Infantis',
  'Iniciados',
  'Juvenis',
  'Juniores',
  'Seniores',
  'Veteranos',
  'Juvenis Femininos',
  'Juniores Femininos',
  'Seniores Femininos'
];

/**
 * Retorna os escalões em que um jogador pode estar inscrito segundo as regras da Federação:
 * Na formação: no escalão deles e nos dois escalões seguintes (até Juniores).
 */
export function getAllowedEscaloesForPlayer(baseEscalao: Escalao): Escalao[] {
  const formIdx = FORMATION_ESCALOES.indexOf(baseEscalao);
  if (formIdx !== -1) {
    // No escalão próprio e nos dois seguintes até Juniores
    return FORMATION_ESCALOES.slice(formIdx, Math.min(FORMATION_ESCALOES.length, formIdx + 3));
  }

  const femaleIdx = FEMALE_FORMATION_ESCALOES.indexOf(baseEscalao);
  if (femaleIdx !== -1) {
    const list: Escalao[] = FEMALE_FORMATION_ESCALOES.slice(femaleIdx, femaleIdx + 3);
    if (!list.includes('Seniores Femininos') && baseEscalao === 'Juniores Femininos') {
      list.push('Seniores Femininos');
    }
    return list;
  }

  if (baseEscalao === 'Seniores') {
    return ['Seniores'];
  }

  if (baseEscalao === 'Veteranos') {
    return ['Veteranos', 'Seniores'];
  }

  if (baseEscalao === 'Seniores Femininos') {
    return ['Seniores Femininos'];
  }

  return [baseEscalao];
}

/**
 * Calcula o escalão natural aproximado pelo ano de nascimento e época.
 * Ex: Época 2025/2026 (ano de referência 2025):
 * Petizes: Sub-7 (≤ 6 anos)
 * Traquinas: Sub-9 (7-8 anos)
 * Benjamins: Sub-11 (9-10 anos)
 * Infantis: Sub-13 (11-12 anos)
 * Iniciados: Sub-15 (13-14 anos)
 * Juvenis: Sub-17 (15-16 anos)
 * Juniores: Sub-19 (17-18 anos)
 * Seniores: 19+
 */
export function estimateNaturalEscalao(birthDate: string, seasonName: string = ''): Escalao {
  if (!birthDate) return 'Seniores';
  const birthYear = new Date(birthDate).getFullYear();
  if (isNaN(birthYear)) return 'Seniores';

  let referenceYear = new Date().getFullYear();
  if (seasonName && seasonName.includes('/')) {
    const parts = seasonName.split('/').map(Number);
    if (!isNaN(parts[0])) referenceYear = parts[0];
  }

  const ageInSeasonYear = referenceYear - birthYear;

  if (ageInSeasonYear <= 6) return 'Petizes';
  if (ageInSeasonYear <= 8) return 'Traquinas';
  if (ageInSeasonYear <= 10) return 'Benjamins';
  if (ageInSeasonYear <= 12) return 'Infantis';
  if (ageInSeasonYear <= 14) return 'Iniciados';
  if (ageInSeasonYear <= 16) return 'Juvenis';
  if (ageInSeasonYear <= 18) return 'Juniores';
  if (ageInSeasonYear >= 35) return 'Veteranos';
  return 'Seniores';
}

/**
 * Verifica se um jogador com determinado escalão base pode ser inscrito/associado a um escalão alvo.
 */
export function isEligibleForEscalao(baseEscalao: Escalao, targetEscalao: Escalao): boolean {
  const allowed = getAllowedEscaloesForPlayer(baseEscalao);
  return allowed.includes(targetEscalao);
}
