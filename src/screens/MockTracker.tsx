import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card } from '../components/ui/Card'
import { Target, TrendingUp } from 'lucide-react'

export const MockTracker = () => {
  const { user } = useAuth()
  const [mocks, setMocks] = useState<any[]>([])
  
  // Form State
  const [showForm, setShowForm] = useState(false)
  const [testName, setTestName] = useState('')
  const [subject, setSubject] = useState('GS1')
  const [score, setScore] = useState('')
  const [maxScore, setMaxScore] = useState('200')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) fetchMocks()
  }, [user])

  const fetchMocks = async () => {
    const { data } = await supabase
      .from('mock_tests')
      .select('*')
      .eq('user_id', user?.id)
      .order('date', { ascending: false })
      
    if (data) setMocks(data)
  }

  const handleSaveMock = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    const { error } = await supabase.from('mock_tests').insert({
      user_id: user?.id,
      test_name: testName,
      subject,
      score: Number(score),
      max_score: Number(maxScore)
    })

    if (!error) {
      setShowForm(false)
      setTestName('')
      setScore('')
      fetchMocks()
    } else {
      alert("Failed to save mock test.")
    }
    
    setLoading(false)
  }

  const bestMock = [...mocks].sort((a, b) => (b.score / b.max_score) - (a.score / a.max_score))[0]

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in pb-24 h-full overflow-y-auto">
      <div className="flex justify-between items-center mt-2">
        <h1 className="h2 text-navy">Mock Tests</h1>
        <Button 
          variant={showForm ? 'outline' : 'primary'} 
          onClick={() => setShowForm(!showForm)}
          className="!w-auto !px-4 !py-2 text-sm"
        >
          {showForm ? 'Cancel' : '+ Log Mock'}
        </Button>
      </div>

      {showForm && (
        <Card className="bg-orange-50 border-2 border-saffron/30 animate-fade-in">
          <h3 className="font-bold text-navy mb-4">Log a Mock Test</h3>
          <form onSubmit={handleSaveMock} className="flex flex-col gap-3">
            <Input 
              label="Test Name" 
              placeholder="e.g. Vision IAS Abhyaas 1" 
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              required 
            />
            <div className="flex flex-col gap-1 w-full">
              <label className="text-sm font-medium text-navy">Subject</label>
              <select 
                className="input-field"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="GS1">GS1</option>
                <option value="GS2">GS2 (CSAT)</option>
                <option value="Full">Full Length</option>
                <option value="Subjective">Subjective / Mains</option>
              </select>
            </div>
            <div className="flex gap-4">
              <Input 
                label="Score" 
                type="number" 
                value={score}
                onChange={(e) => setScore(e.target.value)}
                required
              />
              <Input 
                label="Max Score" 
                type="number" 
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="mt-2">
              {loading ? 'Saving...' : 'Save Log'}
            </Button>
          </form>
        </Card>
      )}

      {!showForm && bestMock && (
        <Card className="bg-navy text-white relative overflow-hidden">
          <Target className="absolute -right-4 -bottom-4 text-white/10" size={100} />
          <p className="text-white/70 text-sm font-medium uppercase mb-1 flex items-center gap-2">
            <TrendingUp size={16} /> Your Best
          </p>
          <div className="flex items-baseline gap-2 mb-1">
            <h2 className="text-3xl font-bold">{bestMock.score}</h2>
            <span className="text-white/60">/ {bestMock.max_score}</span>
          </div>
          <p className="text-sm text-white/90">{bestMock.test_name} ({bestMock.subject})</p>
        </Card>
      )}

      <div className="mt-2 flex flex-col gap-3">
        <h3 className="h3 text-navy">Past Attempts</h3>
        {mocks.length === 0 ? (
          <p className="text-muted text-sm text-center py-10 bg-gray-50 rounded-xl border border-gray-100">
            No mock tests logged yet. Complete a test and track your score to see your progress!
          </p>
        ) : (
          mocks.map(m => {
            const percent = ((m.score / m.max_score) * 100).toFixed(1)
            return (
              <Card key={m.id} className="flex justify-between items-center py-4 px-5">
                <div>
                  <h4 className="font-bold text-navy text-base">{m.test_name}</h4>
                  <div className="flex gap-2 text-xs text-muted mt-1 font-medium">
                    <span>{m.subject}</span> &bull; 
                    <span>{new Date(m.date).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-bold text-navy text-lg">{m.score}/{m.max_score}</span>
                  <span className={`text-xs font-bold ${Number(percent) >= 50 ? 'text-success' : 'text-error'}`}>
                    {percent}%
                  </span>
                </div>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
