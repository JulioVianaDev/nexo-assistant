const STOP_WORDS = new Set(
  'a o as os um uma de do da dos das em no na nos nas e ou que para por com sem meu minha meus minhas nao sim esta estou foi ser ao se ja mais muito como qual quero preciso problema erro chamado'.split(
    ' ',
  ),
);

/** Lowercase words without accents, stop words or plural "s". */
export function textTokens(text: string): Set<string> {
  const words = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
    .map((word) =>
      word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word,
    );
  return new Set(words);
}

/** Share of the smaller text present in the other one, from 0 to 1. */
export function textSimilarity(a: string, b: string): number {
  const left = textTokens(a);
  const right = textTokens(b);
  const smaller = Math.min(left.size, right.size);
  if (smaller === 0) return 0;
  let common = 0;
  for (const token of left) if (right.has(token)) common += 1;
  return common / smaller;
}
