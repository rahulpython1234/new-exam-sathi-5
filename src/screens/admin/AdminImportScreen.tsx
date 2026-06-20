/**
 * AdminImportScreen — protected by admin check (profiles.email allowlist).
 *
 * Lets an admin paste a JSON payload matching exam-import-schema.json
 * and send it to the import-exam Edge Function (service-role key required
 * in the Edge Function — the client doesn't see it).
 *
 * Access: only reachable at /admin and only renders for allowed emails.
 * Non-admins see nothing — no button, no link is shown in the main nav.
 */

import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Button } from '../../components/ui/Button'

// Hardcoded admin email list — editable here without a DB column.
// Replace with your email before deploying.
const ADMIN_EMAILS = ['titsgaurav92@gmail.com']

export function AdminImportScreen() {
  const { session } = useAuth()
  const isAdmin = ADMIN_EMAILS.includes(session?.user.email ?? '')

  const [raw,     setRaw]     = useState('')
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState<null | { ok: boolean; message: string }>(null)

  if (!isAdmin) {
    return (
      <div className="screen pt-safe flex items-center justify-center">
        <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>Not found.</p>
      </div>
    )
  }

  const handleImport = async () => {
    setLoading(true)
    setResult(null)

    try {
      const payload = JSON.parse(raw)
      const res = await supabase.functions.invoke('import-exam', {
        body: payload,
      })
      if (res.error) throw new Error(res.error.message)
      setResult({ ok: true, message: 'Exam imported successfully ✓' })
      setRaw('')
    } catch (e) {
      setResult({ ok: false, message: e instanceof Error ? e.message : 'Unknown error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="screen pt-safe pb-24 overflow-y-auto px-5">
      <div className="pt-6 pb-4">
        <h1 className="text-xl font-black text-white">Admin — Import Exam</h1>
        <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Paste a JSON payload matching /database/exam-import-schema.json
        </p>
      </div>

      <textarea
        value={raw}
        onChange={e => setRaw(e.target.value)}
        rows={18}
        placeholder='{"name": "EXAM NAME", "category": "UPSC", ...}'
        className="w-full px-4 py-3 rounded-xl text-sm text-white font-mono resize-none mb-4"
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1.5px solid rgba(255,255,255,0.1)',
        }}
      />

      <Button
        onClick={handleImport}
        loading={loading}
        disabled={!raw.trim()}
        className="w-full mb-4"
      >
        Import Exam
      </Button>

      {result && (
        <div
          className="p-4 rounded-xl"
          style={{
            background: result.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${result.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
            color:  result.ok ? '#10B981' : '#EF4444',
          }}
        >
          <p className="text-sm font-medium">{result.message}</p>
        </div>
      )}

      <div className="mt-8 p-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <p className="text-xs font-semibold text-white mb-2">JSON schema reminder</p>
        <pre
          className="text-[10px] overflow-x-auto scrollbar-hide"
          style={{ color: 'rgba(255,255,255,0.4)', lineHeight: 1.7 }}
        >{`{
  "name":     "EXAM NAME",
  "category": "UPSC" | "SSC" | "NEET" | "STATE" | "OTHER",
  "stage":    "prelims" | "mains" | "single" | "interview",
  "exam_date": "YYYY-MM-DD",
  "subjects": [
    {
      "name": "Subject Name",
      "weightage": 20,
      "topics": [
        { "name": "Topic Name", "est_minutes": 90 }
      ]
    }
  ]
}`}
        </pre>
      </div>
    </div>
  )
}
