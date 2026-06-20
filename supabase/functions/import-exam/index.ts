/**
 * Joti — Admin Exam Bulk-Import Edge Function
 *
 * POST /functions/v1/import-exam
 * Authorization: Bearer <service_role_key>   (admin only)
 * Body: ExamImportPayload (see JSON schema in database/exam-import-schema.json)
 *
 * Idempotent: upserts exam by name; skips duplicate subjects/topics.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface TopicInput {
  name: string
  est_minutes: number
}

interface SubjectInput {
  name: string
  weightage?: number
  topics: TopicInput[]
}

interface ExamImportPayload {
  name: string
  category: 'UPSC' | 'SSC' | 'NEET' | 'STATE' | 'OTHER'
  stage: 'prelims' | 'mains' | 'single' | 'interview'
  notification_date?: string
  application_start?: string
  application_end?: string
  admit_card_date?: string
  exam_date?: string
  result_date?: string
  subjects: SubjectInput[]
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const authHeader = req.headers.get('Authorization') ?? ''

  // Only service role may import
  if (authHeader !== `Bearer ${serviceKey}`) {
    return new Response('Forbidden — service role key required', { status: 403 })
  }

  let payload: ExamImportPayload
  try {
    payload = await req.json()
  } catch {
    return new Response('Invalid JSON body', { status: 400 })
  }

  // Basic validation
  if (!payload.name || !payload.category || !payload.stage || !Array.isArray(payload.subjects)) {
    return new Response('Missing required fields: name, category, stage, subjects[]', { status: 422 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    serviceKey,
    { auth: { persistSession: false } },
  )

  // Upsert exam
  const { data: exam, error: examErr } = await supabase
    .from('exams')
    .upsert({
      name:              payload.name,
      category:          payload.category,
      stage:             payload.stage,
      notification_date: payload.notification_date ?? null,
      application_start: payload.application_start ?? null,
      application_end:   payload.application_end   ?? null,
      admit_card_date:   payload.admit_card_date   ?? null,
      exam_date:         payload.exam_date          ?? null,
      result_date:       payload.result_date        ?? null,
      is_active:         true,
    }, { onConflict: 'name' })
    .select('id')
    .single()

  if (examErr || !exam) return new Response(examErr?.message ?? 'Exam upsert failed', { status: 500 })

  const examId = exam.id
  let subjectsImported = 0
  let topicsImported   = 0

  for (let si = 0; si < payload.subjects.length; si++) {
    const subj = payload.subjects[si]
    const { data: subject, error: subjErr } = await supabase
      .from('subjects')
      .upsert({
        exam_id:       examId,
        name:          subj.name,
        weightage:     subj.weightage ?? 3,
        display_order: si + 1,
      }, { onConflict: 'exam_id,name' })
      .select('id')
      .single()

    if (subjErr || !subject) { console.error('Subject error:', subjErr); continue }
    subjectsImported++

    for (let ti = 0; ti < subj.topics.length; ti++) {
      const t = subj.topics[ti]
      const { error: topicErr } = await supabase
        .from('topics')
        .upsert({
          subject_id:    subject.id,
          name:          t.name,
          est_minutes:   t.est_minutes,
          display_order: ti + 1,
        }, { onConflict: 'subject_id,name' })

      if (topicErr) { console.error('Topic error:', topicErr); continue }
      topicsImported++
    }
  }

  return new Response(
    JSON.stringify({ success: true, exam_id: examId, subjects: subjectsImported, topics: topicsImported }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
