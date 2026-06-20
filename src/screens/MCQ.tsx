import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

// Mock Data
const MOCK_QUESTIONS = [
  {
    id: 1,
    text: "Which Article of the Indian Constitution is related to the abolition of Untouchability?",
    options: ["Article 14", "Article 15", "Article 16", "Article 17"],
    correctAnswer: 3,
    explanation: "Article 17 abolishes 'untouchability' and its practice in any form is forbidden."
  },
  {
    id: 2,
    text: "The term 'Mixed Economy' denotes:",
    options: ["Co-existence of both rural and urban sectors", "Co-existence of both private and public sectors", "Co-existence of both heavy and light industries", "Co-existence of both developed and underdeveloped sectors"],
    correctAnswer: 1,
    explanation: "A mixed economy brings together the features of both capitalist and socialist economic systems."
  },
  {
    id: 3,
    text: "What is the unit of measure of a magnetic field?",
    options: ["Ampere/m", "Tesla", "Ohm", "Weber"],
    correctAnswer: 1,
    explanation: "The SI unit of magnetic field is Tesla."
  }
]

export const MCQ = () => {
  const { user } = useAuth()
  const [currentQIndex, setCurrentQIndex] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [isDone, setIsDone] = useState(false)

  const handleSelect = (idx: number) => {
    if (selectedOpt !== null) return // already answered this question
    setSelectedOpt(idx)
    if (idx === MOCK_QUESTIONS[currentQIndex].correctAnswer) {
      setScore(s => s + 1)
    }
    setShowResult(true)
  }

  const handleNext = async () => {
    if (currentQIndex < MOCK_QUESTIONS.length - 1) {
      setCurrentQIndex(currentQIndex + 1)
      setSelectedOpt(null)
      setShowResult(false)
    } else {
      setIsDone(true)
      // Save stats to DB
      await supabase.from('mcq_sessions').insert({
        user_id: user?.id,
        subject: "Mixed GS",
        score: score + (selectedOpt === MOCK_QUESTIONS[currentQIndex].correctAnswer ? 1 : 0) - (selectedOpt === MOCK_QUESTIONS[currentQIndex].correctAnswer ? 1 : 0), // handle score state update delay gracefully
        total: MOCK_QUESTIONS.length
      })
    }
  }

  if (isDone) {
    return (
      <div className="flex-1 p-6 flex flex-col justify-center items-center animate-fade-in pb-24 gap-6">
        <div className="w-32 h-32 bg-orange-50 rounded-full flex items-center justify-center mb-4">
          <span className="text-5xl font-bold text-saffron">{score}/{MOCK_QUESTIONS.length}</span>
        </div>
        <h2 className="h2 text-navy text-center mb-2">Practice Complete!</h2>
        <p className="text-muted text-center mb-8">
          You scored {(score / MOCK_QUESTIONS.length) * 100}%. Keep practicing to improve your accuracy.
        </p>
        <Button onClick={() => window.location.reload()}>Take Another Set</Button>
        <Button variant="outline">Review Answers</Button>
      </div>
    )
  }

  const q = MOCK_QUESTIONS[currentQIndex]

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in pb-24 h-full">
      <div className="flex justify-between items-center mt-2">
        <h1 className="h2 text-navy">Daily MCQs</h1>
        <span className="bg-navy/10 text-navy font-bold px-3 py-1 rounded-full text-sm">
          {currentQIndex + 1} / {MOCK_QUESTIONS.length}
        </span>
      </div>

      <div className="bg-gray-200 h-2 w-full rounded-full overflow-hidden mt-2">
        <div 
          className="h-full bg-saffron transition-all duration-300"
          style={{ width: `${((currentQIndex) / MOCK_QUESTIONS.length) * 100}%` }}
        />
      </div>

      <Card className="flex-1 flex flex-col bg-white border border-gray-100 shadow-md">
        <h3 className="text-lg font-bold text-navy leading-relaxed mb-6 flex-1">
          Q{q.id}. {q.text}
        </h3>

        <div className="flex flex-col gap-3 mt-auto">
          {q.options.map((opt, idx) => {
            let btnClass = "border-2 border-gray-200 text-navy bg-white hover:bg-gray-50"
            if (showResult) {
              if (idx === q.correctAnswer) {
                btnClass = "border-success bg-success/10 text-success"
              } else if (idx === selectedOpt && idx !== q.correctAnswer) {
                btnClass = "border-error bg-error/10 text-error"
              }
            }

            return (
              <button
                key={idx}
                disabled={showResult}
                onClick={() => handleSelect(idx)}
                className={`p-4 rounded-xl text-left font-medium transition-all duration-200 ${btnClass}`}
              >
                <div className="flex gap-4">
                  <span className="font-bold opacity-50">{['A', 'B', 'C', 'D'][idx]}</span>
                  <span>{opt}</span>
                </div>
              </button>
            )
          })}
        </div>

        {showResult && (
          <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100 animate-fade-in">
            <h4 className={`font-bold mb-2 ${selectedOpt === q.correctAnswer ? 'text-success' : 'text-error'}`}>
              {selectedOpt === q.correctAnswer ? '✔️ Correct' : '❌ Incorrect'}
            </h4>
            <p className="text-sm text-navy leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </Card>

      <Button 
        disabled={!showResult} 
        onClick={handleNext}
        className="mt-2"
      >
        {currentQIndex === MOCK_QUESTIONS.length - 1 ? 'Finish' : 'Next Question'}
      </Button>
    </div>
  )
}
