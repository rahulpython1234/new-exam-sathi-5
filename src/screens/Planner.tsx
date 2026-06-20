import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Check, X, Minus } from 'lucide-react'

export const Planner = () => {
  const { user, dbUser } = useAuth()
  const [plan, setPlan] = useState<any>(null)
  const [logs, setLogs] = useState<any[]>([])
  const isSunday = new Date().getDay() === 0
  const [checkInStatus, setCheckInStatus] = useState<'done' | 'partial' | 'pending'>('pending')
  
  useEffect(() => {
    if (user) fetchData()
  }, [user])

  const fetchData = async () => {
    const { data: planData } = await supabase
      .from('weekly_plans')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
      
    if (planData) {
      setPlan(planData)
      setCheckInStatus(planData.status)
    }

    const { data: logData } = await supabase
      .from('study_logs')
      .select('*')
      .eq('user_id', user?.id)
      .gte('date', planData?.week_start || new Date().toISOString().split('T')[0])
      
    if (logData) setLogs(logData)
  }

  const handleCheckIn = async (status: 'done' | 'partial' | 'pending') => {
    if (!plan) return
    setCheckInStatus(status)
    await supabase.from('weekly_plans').update({ status }).eq('id', plan.id)
  }

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  
  // Calculate hours done per day of week roughly
  const getHoursForDay = (dayIndex: number) => {
    if (!plan) return 0
    const planStart = new Date(plan.week_start)
    planStart.setDate(planStart.getDate() + dayIndex)
    const dateStr = planStart.toISOString().split('T')[0]
    
    const dayLogs = logs.filter(l => l.date === dateStr)
    const mins = dayLogs.reduce((acc, l) => acc + l.duration_minutes, 0)
    return (mins / 60).toFixed(1)
  }

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in overflow-y-auto pb-24">
      <h1 className="h2 text-navy mt-2 mb-2">Weekly Plan</h1>
      
      <Card className="bg-navy text-white text-center">
        <p className="text-white/70 text-sm font-medium uppercase mb-1">This Week's Focus</p>
        <h2 className="text-xl font-bold">{plan?.topic || 'Not Set'}</h2>
      </Card>

      <div className="grid gap-3">
        {days.map((day, i) => {
          const loggedHrs = Number(getHoursForDay(i))
          const goal = dbUser?.daily_goal_hours || 0
          const isDone = loggedHrs >= goal
          const isPartial = loggedHrs > 0 && loggedHrs < goal

          return (
            <Card key={day} className="py-3 px-4 flex justify-between items-center">
              <div>
                <p className="font-semibold text-navy">{day}</p>
                <p className="text-xs text-muted">{plan?.topic || 'Study'}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-navy">{loggedHrs} / {goal}h</span>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isDone ? 'bg-success/20 text-success' : isPartial ? 'bg-warning/20 text-warning' : 'bg-gray-100 text-gray-400'}`}>
                   {isDone ? <Check size={14} /> : isPartial ? <Minus size={14} /> : <X size={14} />}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {isSunday && (
        <Card className="border-2 border-saffron/30 bg-orange-50/50 mt-4 shadow-none">
          <h3 className="font-bold text-navy mb-4 text-center">Weekly Review</h3>
          <p className="text-sm text-center mb-6 text-navy">Did you complete <b>{plan?.topic || 'your goals'}</b> this week?</p>
          <div className="flex gap-2">
             <Button variant={checkInStatus === 'done' ? 'primary' : 'outline'} onClick={() => handleCheckIn('done')} className="!py-2 text-sm !px-2">Yes</Button>
             <Button variant={checkInStatus === 'partial' ? 'primary' : 'outline'} onClick={() => handleCheckIn('partial')} className="!py-2 text-sm !px-2 bg-yellow-500 border-yellow-500">Partial</Button>
             <Button variant={checkInStatus === 'pending' ? 'primary' : 'outline'} onClick={() => handleCheckIn('pending')} className="!py-2 text-sm !px-2 bg-gray-500 border-gray-500">No</Button>
          </div>
          {checkInStatus !== 'pending' && (
            <p className="text-center text-sm font-medium text-saffron mt-6 animate-fade-in">
               Great job reflecting! Consistency is key. Keep pushing forward!
            </p>
          )}
        </Card>
      )}

      <Button variant="outline" className="mt-4">
        Set Next Week's Plan
      </Button>
    </div>
  )
}
