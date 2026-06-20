import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Card } from '../components/ui/Card'
import { Flame, Play, CheckCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export const Dashboard = () => {
  const { dbUser, user } = useAuth()
  const [streak, setStreak] = useState(0)
  const [todayHours, setTodayHours] = useState(0)
  const [todayPlan, setTodayPlan] = useState<any>(null)

  useEffect(() => {
    if (user) {
      fetchDashboardData()
    }
  }, [user])

  const fetchDashboardData = async () => {
    try {
      const { data: streakData } = await supabase
        .from('streaks')
        .select('current_streak')
        .eq('user_id', user?.id)
        .single()
      
      if (streakData) setStreak(streakData.current_streak)

      const today = new Date().toISOString().split('T')[0]
      const { data: logsData } = await supabase
        .from('study_logs')
        .select('duration_minutes')
        .eq('user_id', user?.id)
        .eq('date', today)

      if (logsData) {
        const totalMins = logsData.reduce((acc, log) => acc + log.duration_minutes, 0)
        setTodayHours(totalMins / 60)
      }

      const { data: planData } = await supabase
        .from('weekly_plans')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (planData) setTodayPlan(planData)

    } catch (err) {
      console.error(err)
    }
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const progressPercent = dbUser?.daily_goal_hours 
    ? Math.min(100, Math.round((todayHours / dbUser.daily_goal_hours) * 100)) 
    : 0

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in overflow-y-auto pb-24">
      {/* Header */}
      <div className="flex justify-between items-center mt-2">
        <div>
          <p className="text-muted text-sm">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="h2 text-navy">{getGreeting()}, Aspirant</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-orange-50 text-saffron px-3 py-1 rounded-full font-bold">
            <Flame size={18} fill="currentColor" />
            <span>{streak}</span>
          </div>
          <Link to="/profile" className="w-10 h-10 bg-navy text-white rounded-full flex justify-center items-center font-bold">
            {user?.phone?.slice(-2) || 'U'}
          </Link>
        </div>
      </div>

      {/* Countdown Card */}
      <Card className="bg-saffron text-white shadow-[0_8px_30px_rgba(255,107,53,0.3)] border-none">
        <p className="text-white/80 text-sm font-medium uppercase tracking-wider mb-1">Target</p>
        <h2 className="text-4xl font-bold mb-2">120 Days</h2>
        <p className="text-white">to {dbUser?.exam_selected || 'Exam'} Prelims</p>
      </Card>

      {/* Progress & Target */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="flex flex-col justify-between">
          <p className="text-sm text-muted font-medium mb-2">Hrs Today</p>
          <div className="flex items-baseline gap-1 mb-3">
            <span className="text-2xl font-bold text-navy">{todayHours.toFixed(1)}</span>
            <span className="text-sm text-muted">/ {dbUser?.daily_goal_hours}h</span>
          </div>
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
          </div>
        </Card>
        
        <Card className="flex flex-col justify-between">
          <p className="text-sm text-muted font-medium mb-2">This Week</p>
          <p className="text-navy font-semibold text-sm line-clamp-2 mb-2">
            {todayPlan?.topic || 'No topic set'}
          </p>
          <Link to="/plan" className="text-saffron text-xs font-semibold uppercase tracking-wider">
            View Plan &rarr;
          </Link>
        </Card>
      </div>

      {/* Actions */}
      <h3 className="h3 text-navy mt-2">Quick Actions</h3>
      <div className="flex flex-col gap-3">
        <Link to="/timer" className="bg-navy text-white p-4 rounded-[16px] flex items-center justify-between shadow-[0_4px_20px_rgba(27,42,74,0.15)] active:scale-[0.98] transition-transform">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2 rounded-full">
              <Play size={20} fill="currentColor" />
            </div>
            <span className="font-semibold text-lg">Start Study Timer</span>
          </div>
        </Link>
        
        <Link to="/mcq" className="bg-white border-2 border-gray-100 p-4 rounded-[16px] flex items-center justify-between shadow-sm active:scale-[0.98] transition-transform">
          <div className="flex items-center gap-3">
            <div className="bg-saffron/10 p-2 rounded-full text-saffron">
              <CheckCircle size={20} />
            </div>
            <span className="font-semibold text-navy text-lg">Take Today's MCQs</span>
          </div>
        </Link>
      </div>
    </div>
  )
}
