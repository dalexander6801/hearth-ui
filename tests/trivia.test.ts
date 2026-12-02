import { describe, expect, it } from 'vitest'
import { cheerFor, newRound, ROUND_SIZE, shuffle } from '../src/trivia/game.ts'
import { CATEGORIES, QUESTIONS } from '../src/trivia/questions.ts'

/** A repeatable stand-in for Math.random. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32
    return state / 2 ** 32
  }
}

describe('the question bank', () => {
  it('has unique ids', () => {
    expect(new Set(QUESTIONS.map((question) => question.id)).size).toBe(QUESTIONS.length)
  })

  it('gives every question three different answers', () => {
    for (const question of QUESTIONS) {
      expect(new Set([question.answer, ...question.wrong]).size, question.id).toBe(3)
    }
  })

  it('keeps answers short enough for a button', () => {
    for (const question of QUESTIONS) {
      for (const choice of [question.answer, ...question.wrong]) {
        expect(choice.length, `${question.id}: ${choice}`).toBeLessThanOrEqual(18)
      }
    }
  })

  it('keeps questions to two lines on the panel', () => {
    for (const question of QUESTIONS) {
      expect(question.text.length, question.id).toBeLessThanOrEqual(52)
    }
  })

  it('has at least five questions in every topic', () => {
    for (const category of CATEGORIES) {
      const count = QUESTIONS.filter((question) => question.category === category.id).length
      expect(count, category.id).toBeGreaterThanOrEqual(5)
    }
  })
})

describe('shuffle', () => {
  it('keeps every item', () => {
    const items = [1, 2, 3, 4, 5, 6]
    expect(shuffle(items, seeded(1)).sort()).toEqual(items)
  })
})

describe('newRound', () => {
  it('asks ten different questions from the whole bank for a mix', () => {
    const round = newRound(QUESTIONS, 'mix', new Set(), ROUND_SIZE, seeded(2))
    expect(round).toHaveLength(ROUND_SIZE)
    expect(new Set(round.map((question) => question.id)).size).toBe(ROUND_SIZE)
  })

  it('stays in the chosen topic, and asks fewer when the topic is small', () => {
    const round = newRound(QUESTIONS, 'dinosaurs', new Set(), ROUND_SIZE, seeded(3))
    const dinosaurs = QUESTIONS.filter((question) => question.category === 'dinosaurs')
    expect(round).toHaveLength(Math.min(ROUND_SIZE, dinosaurs.length))
    expect(round.every((question) => question.category === 'dinosaurs')).toBe(true)
  })

  it('offers the answer among exactly three choices', () => {
    for (const question of newRound(QUESTIONS, 'mix', new Set(), ROUND_SIZE, seeded(4))) {
      expect(question.choices).toHaveLength(3)
      expect(question.choices).toContain(question.answer)
    }
  })

  it('asks questions not seen yet before repeating any', () => {
    const first = newRound(QUESTIONS, 'animals', new Set(), 5, seeded(5))
    const seen = new Set(first.map((question) => question.id))
    const second = newRound(QUESTIONS, 'animals', seen, 5, seeded(6))
    expect(second.some((question) => seen.has(question.id))).toBe(false)
  })
})

describe('cheerFor', () => {
  it('celebrates a perfect round', () => {
    expect(cheerFor(10, 10)).toMatch(/Perfect/)
    expect(cheerFor(2, 10)).toMatch(/Good try/)
  })
})
