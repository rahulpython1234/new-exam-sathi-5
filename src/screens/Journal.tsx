import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

export const Journal = () => {
  const { user } = useAuth()
  const [entry, setEntry] = useState('')
  const [loading, setLoading] = useState(false)
  const [entries, setEntries] = useState<any[]>([])
  
  useEffect(() => {
    if (user) fetchEntries()
  }, [user])

  const fetchEntries = async () => {
    const { data } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', user?.id)
      .order('date', { ascending: false })
      
    if (data) setEntries(data)
  }

  const handleSave = async () => {
    if (!entry.trim()) return
    setLoading(true)

    // simple sentiment analysis based on length for mock purposes
    const mood = entry.length > 50 ? 'good' : entry.length > 20 ? 'partial' : 'skipped'

    const { error } = await supabase.from('journal_entries').upsert({
      user_id: user?.id,
      date: new Date().toISOString().split('T')[0],
      entry_text: entry,
      mood
    })

    if (!error) {
      setEntry('')
      fetchEntries()
    } else {
      alert("Failed to save entry: " + error.message)
    }
    
    setLoading(false)
  }

  return (
    <div className="flex-1 p-6 flex flex-col gap-6 animate-fade-in pb-24 h-full overflow-y-auto">
      <h1 className="h2 text-navy mt-2">Study Journal</h1>

      <Card className="flex flex-col gap-4 shadow-md border border-gray-100">
        <label className="font-bold text-navy">Today's Reflection</label>
        <textarea 
          className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-saffron outline-none resize-none transition-colors"
          rows={3}
          placeholder="How was your study today? Be honest with yourself."
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
        />
        <Button onClick={handleSave} disabled={loading || !entry.trim()}>
          {loading ? 'Saving...' : 'Save Entry'}
        </Button>
      </Card>

      <div className="mt-4 flex flex-col gap-4">
        <h3 className="h3 text-navy">Past Entries</h3>
        
        {entries.length === 0 ? (
          <p className="text-muted text-sm text-center py-10 bg-gray-50 rounded-xl border border-gray-100">
            Write your first journal entry above!
          </p>
        ) : (
          entries.map(e => (
            <Card key={e.id} className="relative overflow-hidden bg-white border border-gray-100 p-5">
              <div 
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  e.mood === 'good' ? 'bg-success' : e.mood === 'partial' ? 'bg-warning' : 'bg-gray-400'
                }`} 
              />
              <p className="text-xs text-muted font-bold uppercase tracking-wider mb-2">
                {new Date(e.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric'})}
              </p>
              <p className="text-navy text-sm leading-relaxed whitespace-pre-wrap">{e.entry_text}</p>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
