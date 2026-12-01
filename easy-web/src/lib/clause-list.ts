/** Identificador estável de cláusula nova: letras, números e hífen, no máximo 40 caracteres. */
export const newClauseId = () => `c-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

/** Troca o item de lugar com o vizinho. Fora dos limites, devolve a mesma lista. */
export const moveItem = <T,>(list: T[], index: number, direction: -1 | 1): T[] => {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};
