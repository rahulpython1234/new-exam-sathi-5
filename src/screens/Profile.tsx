import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Crown, LogOut, Settings as SettingsIcon, Bell } from 'lucide-react'

export const Profile = () => {
  const { user, dbUser, signOut } = useAuth()
  const [totalHrs, setTotalHrs] = useState(0)

  useEffect(() => {
    if (user) fetchStats()
  }, [user])

  const fetchStats = async () => {
    const { data } = await supabase
      .from('study_logs')
      .select('duration_minutes')
      .eq('user_id', user?.id)
      
    if (data) {
      const mins = data.reduce((acc, log) => acc + log.duration_minutes, 0)
      setTotalHrs(Math.floor(mins / 60))
    }
  }

  const daysSinceStarted = dbUser?.created_at 
    ? Math.floor((new Date().getTime() - new Date(dbUser.created_at).getTime()) / (1000 * 3600 * 24))
    : 0

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in pb-24 h-full overflow-y-auto">
      <h1 className="h2 text-navy mt-2 mb-2">Settings</h1>

      {/* User Info */}
      <div className="flex flex-col items-center mb-4">
        <div className="w-24 h-24 bg-navy text-white rounded-full flex justify-center items-center text-4xl font-bold shadow-lg mb-4">
          {user?.phone?.slice(-2)}
        </div>
        <h2 className="text-xl font-bold text-navy text-center">
          {user?.phone}
        </h2>
        <p className="text-muted font-medium text-center">{dbUser?.exam_selected}</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="text-center py-4 bg-gray-50 shadow-none border border-gray-100">
          <p className="text-2xl font-bold text-navy mb-1">{totalHrs}h</p>
          <p className="text-xs text-muted font-semibold uppercase tracking-wider">Total Studied</p>
        </Card>
        <Card className="text-center py-4 bg-gray-50 shadow-none border border-gray-100">
          <p className="text-2xl font-bold text-navy mb-1">{daysSinceStarted}</p>
          <p className="text-xs text-muted font-semibold uppercase tracking-wider">Days Active</p>
        </Card>
      </div>

      {/* Premium Banner */}
      <Card className="bg-gradient-to-br from-[#FF6B35] to-[#D54A15] text-white flex justify-between items-center relative overflow-hidden mt-2 p-5 shadow-[0_8px_30px_rgba(255,107,53,0.3)] border-none">
        <div className="relative z-10 flex-1">
          <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
            <Crown size={20} /> ExamSaathi Pro
          </h3>
          <p className="text-white/80 text-xs mb-3">Advanced analytics & mentorship.</p>
          <button className="bg-white text-saffron px-4 py-2 rounded-lg text-sm font-bold shadow-sm">
            Upgrade Now
          </button>
        </div>
        <Crown size={80} className="absolute -right-4 -bottom-4 text-white/10" />
      </Card>

      {/* Preferences */}
      <div className="flex flex-col gap-3 mt-4">
        <h3 className="h3 text-navy">Preferences</h3>
        
        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 shadow-sm active:bg-gray-50 cursor-pointer">
          <div className="flex items-center gap-3">
            <SettingsIcon className="text-muted" size={20} />
            <span className="font-medium text-navy">Daily Goal</span>
          </div>
          <span className="text-muted font-bold">{dbUser?.daily_goal_hours} hours</span>
        </div>

        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 shadow-sm active:bg-gray-50 cursor-pointer">
          <div className="flex items-center gap-3">
             <Bell className="text-muted" size={20} />
             <span className="font-medium text-navy">Notifications</span>
          </div>
          <span className="text-muted font-bold">&rarr;</span>
        </div>

        <Button variant="outline" className="mt-4 border-error/20 text-error hover:bg-error/5 flex items-center justify-center gap-2" onClick={signOut}>
          <LogOut size={18} /> Sign Out
        </Button>
      </div>

      <p className="text-center text-xs text-gray-400 mt-6 pb-6">ExamSaathi v1.0.0 Web</p>
    </div>
  )
}
