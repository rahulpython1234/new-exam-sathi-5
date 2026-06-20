import React, { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Play, Pause, Square } from 'lucide-react'

const SUBJECTS = ['Polity', 'History', 'Geography', 'Economy', 'Science', 'Current Affairs', 'Maths', 'Reasoning', 'English', 'Custom']

export const Timer = () => {
  const { user } = useAuth()
  const [subject, setSubject] = useState(SUBJECTS[0])
  const [isRunning, setIsRunning] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [sessionsToday, setSessionsToday] = useState<any[]>([])
  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    if (user) fetchSessions()
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [user])

  const fetchSessions = async () => {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('study_logs')
      .select('*')
      .eq('user_id', user?.id)
      .eq('date', today)
      .order('created_at', { ascending: false })
      
    if (data) setSessionsToday(data)
  }

  const toggleTimer = () => {
    if (isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setIsRunning(false)
    } else {
      setIsRunning(true)
      intervalRef.current = window.setInterval(() => {
        setSeconds(s => s + 1)
      }, 1000)
    }
  }

  const stopTimer = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setIsRunning(false)
    
    if (seconds > 60) {
      const minutes = Math.floor(seconds / 60)
      
      const { error } = await supabase.from('study_logs').insert({
        user_id: user?.id,
        subject,
        duration_minutes: minutes,
      })

      if (!error) {
        setSeconds(0)
        fetchSessions()
      } else {
        alert("Failed to save session")
      }
    } else {
      setSeconds(0)
    }
  }

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const totalMinutes = sessionsToday.reduce((acc, s) => acc + s.duration_minutes, 0)
  const totalHrs = Math.floor(totalMinutes / 60)
  const totalMinsRem = totalMinutes % 60

  // Circular progress calculation
  const circleRadius = 120
  const circleCircumference = 2 * Math.PI * circleRadius

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in pb-24 items-center">
      <h1 className="h2 text-navy mt-2 w-full">Focus Timer</h1>
      
      <div className="w-full relative mt-4">
        <select 
          className="w-full p-4 rounded-xl border border-gray-200 bg-white font-medium text-navy outline-none appearance-none cursor-pointer"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={isRunning}
        >
          {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-navy">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/></svg>
        </div>
      </div>

      <div className="relative flex justify-center items-center my-8">
        <svg width="280" height="280" className="transform -rotate-90 drop-shadow-xl">
          <circle 
            cx="140" cy="140" r={circleRadius} 
            stroke="#f1f5f9" strokeWidth="16" fill="transparent" 
          />
          <circle 
            cx="140" cy="140" r={circleRadius} 
            stroke="var(--saffron)" strokeWidth="16" fill="transparent" 
            strokeDasharray={circleCircumference}
            strokeDashoffset={circleCircumference - (circleCircumference * (seconds % 60) / 60)}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-linear"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-5xl font-bold text-navy font-mono tracking-tighter">
            {formatTime(seconds)}
          </span>
          <span className="text-muted font-medium mt-1 uppercase tracking-widest text-xs">
            {isRunning ? 'Focusing' : seconds > 0 ? 'Paused' : 'Ready'}
          </span>
        </div>
      </div>

      <div className="flex gap-4 w-full px-4">
        <Button 
          variant="primary" 
          onClick={toggleTimer}
          className="flex-1 flex justify-center items-center gap-2 !py-4 shadow-lg shadow-saffron/30"
        >
          {isRunning ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {isRunning ? 'Pause' : 'Start'}
        </Button>
        {seconds > 0 && (
          <Button 
            variant="secondary" 
            onClick={stopTimer}
            className="flex-1 flex justify-center items-center gap-2 !py-4 bg-navy hover:bg-navy-light"
          >
            <Square fill="currentColor" size={20} />
            Stop & Save
          </Button>
        )}
      </div>

      <div className="w-full mt-8 bg-gray-50 rounded-2xl p-5 border border-gray-100">
        <h3 className="font-semibold text-navy mb-4 border-b border-gray-200 pb-2">
          Today's Sessions
        </h3>
        {sessionsToday.length === 0 ? (
          <p className="text-muted text-sm text-center py-4">No sessions yet today.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {sessionsToday.map(s => (
              <div key={s.id} className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm">
                <span className="font-medium text-navy">{s.subject}</span>
                <span className="text-muted text-sm font-medium">{s.duration_minutes}m</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between font-bold text-navy">
          <span>Total Today</span>
          <span className="text-saffron">{totalHrs}h {totalMinsRem}m</span>
        </div>
      </div>
    </div>
  )
}
