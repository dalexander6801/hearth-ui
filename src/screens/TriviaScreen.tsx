import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Card, Label, Press } from '../components/ui.tsx'
import { cheerFor, newRound, type RoundQuestion } from '../trivia/game.ts'
import { CATEGORIES, QUESTIONS, type Category } from '../trivia/questions.ts'

type Topic = Category | 'mix'
type Phase = 'pick' | 'play' | 'done'

/**
 * Reads text aloud with the browser's own voices. Kiosk browsers often have none installed, in
 * which case `available` stays false and the Read aloud button is not shown.
 */
function useSpeech() {
  const synth =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
  const [available, setAvailable] = useState(() => (synth?.getVoices().length ?? 0) > 0)
  useEffect(() => {
    if (!synth) return
    const update = () => setAvailable(synth.getVoices().length > 0)
    synth.addEventListener('voiceschanged', update)
    return () => {
      synth.removeEventListener('voiceschanged', update)
      synth.cancel()
    }
  }, [synth])
  const say = useCallback(
    (text: string) => {
      if (!synth) return
      synth.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 0.9
      synth.speak(utterance)
    },
    [synth],
  )
  return { available, say }
}

const askAloud = (question: RoundQuestion) =>
  `${question.text} Is it ${question.choices.slice(0, -1).join(', ')}, or ${question.choices.at(-1)}?`

function Pips({ round, results }: { round: RoundQuestion[]; results: boolean[] }) {
  return (
    <div className="pips">
      {round.map((question, index) =>
        results[index] ? (
          <span key={question.id} className="emoji pip">
            ⭐
          </span>
        ) : (
          <span
            key={question.id}
            className={index < results.length ? 'pip dot-miss' : 'pip dot-todo'}
          />
        ),
      )}
    </div>
  )
}

export function TriviaScreen() {
  const speech = useSpeech()
  const [phase, setPhase] = useState<Phase>('pick')
  const [topic, setTopic] = useState<Topic>('mix')
  const [round, setRound] = useState<RoundQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [readAloud, setReadAloud] = useState(false)
  // Questions asked this visit, so the next round starts with ones not seen yet.
  const recent = useRef(new Set<string>())

  const question = round[index]
  const stars = results.filter(Boolean).length
  const reading = readAloud && speech.available

  useEffect(() => {
    if (reading && phase === 'play' && question && picked === null) speech.say(askAloud(question))
    // Only when a new question appears (or reading is switched on), not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, phase, question])

  const start = (next: Topic) => {
    const questions = newRound(QUESTIONS, next, recent.current)
    questions.forEach((asked) => recent.current.add(asked.id))
    if (recent.current.size >= QUESTIONS.length) recent.current.clear()
    setTopic(next)
    setRound(questions)
    setIndex(0)
    setPicked(null)
    setResults([])
    setPhase('play')
  }

  const choose = (choice: string) => {
    if (!question || picked !== null) return
    const right = choice === question.answer
    setPicked(choice)
    setResults([...results, right])
    if (reading) {
      speech.say(
        right
          ? `Yes! That's right! ${question.fact}`
          : `Nice try! The answer is ${question.answer}. ${question.fact}`,
      )
    }
  }

  const next = () => {
    if (index + 1 >= round.length) {
      setPhase('done')
      if (reading) speech.say(`You got ${stars} stars! ${cheerFor(stars, round.length)}`)
      return
    }
    setIndex(index + 1)
    setPicked(null)
  }

  if (phase === 'pick') {
    return (
      <>
        <div className="screen-head">
          <h1>Trivia time! Pick a topic</h1>
        </div>
        <div className="grid trivia-topics">
          <Card kind="trivia" className="tile-card">
            <Press className="tile" onPress={() => start('mix')}>
              <span className="emoji">🎲</span>
              Mix it up
            </Press>
          </Card>
          {CATEGORIES.map((category) => (
            <Card kind="trivia" className="tile-card" key={category.id}>
              <Press className="tile" onPress={() => start(category.id)}>
                <span className="emoji">{category.picture}</span>
                {category.name}
              </Press>
            </Card>
          ))}
        </div>
      </>
    )
  }

  if (phase === 'done' || !question) {
    return (
      <Card kind="trivia" className="grow">
        <Label>All done!</Label>
        <div className="grow center" style={{ textAlign: 'center' }}>
          <div className="stack" style={{ alignItems: 'center', gap: 28 }}>
            <motion.div
              className="emoji"
              style={{ fontSize: 200 }}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            >
              {stars === round.length ? '🏆' : '⭐'}
            </motion.div>
            <div className="big">
              {stars} <small>of {round.length} stars</small>
            </div>
            <Pips round={round} results={results} />
            <div className="t wrap" style={{ fontSize: 40 }}>
              {cheerFor(stars, round.length)}
            </div>
            <div className="row" style={{ gap: 20, marginTop: 12 }}>
              <Press className="pill primary big-pill" onPress={() => start(topic)}>
                Play again
              </Press>
              <Press className="pill big-pill" onPress={() => setPhase('pick')}>
                Pick a topic
              </Press>
            </div>
          </div>
        </div>
      </Card>
    )
  }

  const answered = picked !== null
  const right = picked === question.answer

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)' }}>
      <Card kind="trivia">
        <Label aside={<Pips round={round} results={results} />}>
          Question {index + 1} of {round.length}
        </Label>
        <div className="grow center" style={{ position: 'relative' }}>
          <span className="emoji" style={{ fontSize: 230 }}>
            {question.picture}
          </span>
          <AnimatePresence>
            {answered && right && (
              <motion.span
                key={question.id}
                className="emoji burst"
                initial={{ scale: 0.2, opacity: 0, rotate: -30 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 12 }}
              >
                ⭐
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="trivia-q">{question.text}</div>
        <div className="row" style={{ marginTop: 20 }}>
          {speech.available && (
            <Press
              className={readAloud ? 'pill on' : 'pill'}
              pressed={readAloud}
              onPress={() => setReadAloud(!readAloud)}
            >
              <span className="emoji">🔊</span>
              Read aloud
            </Press>
          )}
          <Press className="pill" onPress={() => setPhase('pick')}>
            New topic
          </Press>
        </div>
      </Card>

      <div className="stack" style={{ gap: 20, minHeight: 0 }}>
        {question.choices.map((choice) => (
          <Press
            key={choice}
            className={
              !answered
                ? 'answer'
                : choice === question.answer
                  ? 'answer right'
                  : choice === picked
                    ? 'answer wrong'
                    : 'answer faded'
            }
            onPress={() => choose(choice)}
          >
            {choice}
          </Press>
        ))}
        <Card kind="trivia" className="trivia-feedback">
          {answered ? (
            <>
              <div className="t" style={{ fontSize: 34 }}>
                {right ? 'Yes! That’s right!' : `Nice try! The answer is: ${question.answer}`}
              </div>
              <div className="row grow" style={{ gap: 20, alignItems: 'center' }}>
                <div className="s wrap grow" style={{ fontSize: 24, opacity: 0.9 }}>
                  {question.fact}
                </div>
                <Press className="pill primary big-pill" onPress={next}>
                  {index + 1 >= round.length ? 'Finish' : 'Next'}
                </Press>
              </div>
            </>
          ) : (
            <div className="grow center t" style={{ fontSize: 32 }}>
              Tap the answer you think is right!
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
