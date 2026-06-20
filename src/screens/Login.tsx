import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { BookOpen } from 'lucide-react'

export const Login = () => {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    // Auto-prefix india code if missing
    let phoneNum = phone.trim()
    if (!phoneNum.startsWith('+')) {
      phoneNum = '+91' + phoneNum
    }

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: phoneNum,
      })
      if (error) throw error
      setStep('OTP')
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    let phoneNum = phone.trim()
    if (!phoneNum.startsWith('+')) {
      phoneNum = '+91' + phoneNum
    }

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: phoneNum,
        token: otp,
        type: 'sms'
      })
      if (error) throw error
      
      // Check if user exists in our profile table
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user?.id)
        .single()
        
      if (!profile || !profile.exam_selected) {
        navigate('/onboarding')
      } else {
        navigate('/')
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-white p-6 justify-center animate-fade-in">
      <div className="flex flex-col items-center mb-10">
        <div className="bg-saffron p-4 rounded-full mb-6">
          <BookOpen size={48} color="white" />
        </div>
        <h1 className="h1 text-navy text-center">ExamSaathi</h1>
        <p className="text-muted mt-2 text-center">Your exam. Your deadline. Your discipline.</p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-error p-4 mb-6">
          <p className="text-error text-sm">{error}</p>
        </div>
      )}

      {step === 'PHONE' ? (
        <form onSubmit={handleSendOtp} className="space-y-6 flex flex-col gap-4">
          <Input 
            label="Phone Number" 
            placeholder="e.g. 9876543210" 
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            required
          />
          <Button type="submit" disabled={loading || !phone}>
            {loading ? 'Sending OTP...' : 'Continue'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-6 flex flex-col gap-4">
          <Input 
            label="Enter OTP" 
            placeholder="6-digit code" 
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            type="number"
            required
          />
          <Button type="submit" disabled={loading || !otp}>
            {loading ? 'Verifying...' : 'Verify & Login'}
          </Button>
          <button 
            type="button" 
            onClick={() => setStep('PHONE')}
            className="text-saffron text-sm font-medium mt-4 mx-auto block"
          >
            Change Phone Number
          </button>
        </form>
      )}
    </div>
  )
}
