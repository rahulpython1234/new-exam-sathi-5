import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

const EXAMS = ['UPSC CSE', 'SSC CGL', 'SSC MTS', 'NEET', 'IIT JEE', 'State PCS', 'Other']

export const Onboarding = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  
  const [exam, setExam] = useState('')
  const [goalHours, setGoalHours] = useState(6)
  const [weekTopic, setWeekTopic] = useState('')
  const [loading, setLoading] = useState(false)

  const handleComplete = async () => {
    if (!user) return
    setLoading(true)

    try {
      // Create user profile
      const { error: profileError } = await supabase.from('users').upsert({
        id: user.id,
        phone: user.phone,
        exam_selected: exam,
        daily_goal_hours: goalHours,
      })

      if (profileError) throw profileError

      // Initialize streaks row
      const { error: streakError } = await supabase.from('streaks').insert({
        user_id: user.id,
        current_streak: 0,
        longest_streak: 0,
      })

      if (streakError && streakError.code !== '23505') throw streakError // Ignore unique violation

      // Save initial plan
      
      const { error: planError } = await supabase.from('weekly_plans').insert({
        user_id: user.id,
        week_start: new Date().toISOString().split('T')[0],
        topic: weekTopic,
        planned_hours: goalHours * 7,
      })

      if (planError) throw planError

      navigate('/')
    } catch (err) {
      console.error(err)
      alert("Error saving your profile.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-white p-6 animate-fade-in relative z-20 h-screen overflow-y-auto">
      {/* Progress */}
      <div className="flex gap-2 mb-8 mt-4">
        {[1, 2, 3, 4, 5].map((s) => (
          <div 
            key={s} 
            className={`h-2 flex-1 rounded ${s <= step ? 'bg-saffron' : 'bg-gray-200'}`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="flex-1 flex flex-col justify-center">
          <h1 className="h1 text-navy mb-4">Welcome to ExamSaathi</h1>
          <p className="text-body text-muted mb-10">Your exam. Your deadline. Your discipline.</p>
          <Button onClick={() => setStep(2)}>Let's Begin</Button>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1 flex flex-col">
          <h2 className="h2 text-navy mb-6">Which exam are you preparing for?</h2>
          <div className="flex flex-col gap-3 flex-1 overflow-y-auto pb-6">
            {EXAMS.map(e => (
              <button
                key={e}
                className={`p-4 rounded-xl border-2 text-left font-medium transition-colors ${
                  exam === e 
                    ? 'border-saffron bg-[var(--saffron)] text-white' 
                    : 'border-gray-200 text-navy hover:border-saffron'
                }`}
                onClick={() => setExam(e)}
              >
                {e}
              </button>
            ))}
          </div>
          <Button disabled={!exam} onClick={() => setStep(3)} className="mt-auto">Next</Button>
        </div>
      )}

      {step === 3 && (
        <div className="flex-1 flex flex-col">
          <h2 className="h2 text-navy mb-6">What is your daily study goal?</h2>
          <div className="flex-1 flex flex-col justify-center items-center">
            <span className="text-6xl font-bold text-saffron mb-4">{goalHours}</span>
            <span className="text-muted font-medium">Hours / Day</span>
            
            <input 
              type="range" 
              min="2" max="14" step="1"
              value={goalHours}
              onChange={(e) => setGoalHours(Number(e.target.value))}
              className="w-full mt-10 accent-saffron"
            />
          </div>
          <Button onClick={() => setStep(4)} className="mt-auto">Next</Button>
        </div>
      )}

      {step === 4 && (
        <div className="flex-1 flex flex-col">
          <h2 className="h2 text-navy mb-6">What will you study this week?</h2>
          <Input 
            label="Focus Topic" 
            placeholder="e.g. Modern History Ch 1-4"
            value={weekTopic}
            onChange={(e) => setWeekTopic(e.target.value)}
          />
          <div className="flex-1" />
          <Button disabled={!weekTopic.trim()} onClick={() => setStep(5)} className="mt-auto">Next</Button>
        </div>
      )}

      {step === 5 && (
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="h2 text-navy mb-6 text-center">Your Commitment</h2>
          <div className="bg-gray-50 border border-gray-100 p-6 rounded-2xl mb-10 shadow-sm">
            <div className="flex justify-between py-3 border-b border-gray-200">
              <span className="text-muted">Exam</span>
              <span className="font-semibold text-navy">{exam}</span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-200">
              <span className="text-muted">Daily Goal</span>
              <span className="font-semibold text-navy">{goalHours} hours</span>
            </div>
            <div className="flex justify-between py-3">
              <span className="text-muted">This Week</span>
              <span className="font-semibold text-navy text-right max-w-[150px] truncate">{weekTopic}</span>
            </div>
          </div>
          <Button onClick={handleComplete} disabled={loading}>
            {loading ? 'Saving...' : "I'm Ready"}
          </Button>
        </div>
      )}
    </div>
  )
}
