import type { Category, Question } from './questions.ts'

// Trivia rounds, kept pure so they can be tested: which questions a round asks, in what order,
// and the order its answer buttons appear in. `random` is injectable for the tests.

export const ROUND_SIZE = 10

export interface RoundQuestion extends Question {
  /** The answer and the two wrong ones, in the order the buttons show them. */
  choices: string[]
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

/**
 * Up to `size` questions from one category (or every category for 'mix'), shuffled, with the
 * ones in `recent` saved for last so a child playing round after round sees new questions first.
 */
export function newRound(
  bank: readonly Question[],
  category: Category | 'mix',
  recent: ReadonlySet<string> = new Set(),
  size = ROUND_SIZE,
  random: () => number = Math.random,
): RoundQuestion[] {
  const pool = shuffle(
    bank.filter((question) => category === 'mix' || question.category === category),
    random,
  )
  const fresh = pool.filter((question) => !recent.has(question.id))
  const seen = pool.filter((question) => recent.has(question.id))
  return [...fresh, ...seen].slice(0, size).map((question) => ({
    ...question,
    choices: shuffle([question.answer, ...question.wrong], random),
  }))
}

/** A cheer for the end of a round, by how many stars were earned. */
export function cheerFor(stars: number, total: number): string {
  if (total > 0 && stars === total) return 'Perfect score! You are a trivia champion!'
  if (stars >= total * 0.7) return 'Amazing! You really know your stuff!'
  if (stars >= total * 0.4) return 'Great job! You learned some new things!'
  return 'Good try! Every round makes your brain stronger!'
}
