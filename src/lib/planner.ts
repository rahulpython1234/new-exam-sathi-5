/**
 * Joti — Adaptive Planner (deterministic, zero AI)
 *
 * Input : exam subjects+topics with est_minutes, target date, daily goal
 * Output: plan_items with scheduled_date per topic
 *
 * Algorithm:
 *  1. Sort subjects by weightage DESC, then topics by display_order ASC.
 *  2. Reserve the last REVISION_BUFFER_PCT of days as revision/buffer.
 *  3. Pack topics into days (one topic per slot) up to dailyGoalMinutes.
 *     Large topics that exceed a full day each get their own day.
 *  4. If topics can't fit, return a FitWarning with required minutes/day.
 *  5. Remaining buffer days are left empty (revision, rest, re-balance).
 *
 * The plan can be re-balanced at any time: remaining pending items are
 * re-packed from tomorrow across remaining days using actual pace.
 */

import type { Subject, Topic } from '../types/database.types'
import { APP } from '../design/tokens'

export interface TopicWithSubject extends Topic {
  subject: Subject
}

export interface PlanSlot {
  topicId:       string
  topicName:     string
  subjectName:   string
  scheduledDate: string  // YYYY-MM-DD
  estMinutes:    number
}

export interface PlannerResult {
  slots:          PlanSlot[]
  totalNodes:     number         // = total days from start to target
  filledDays:     number         // days that have at least one topic
  bufferDays:     number
  totalMinutes:   number
  coveragePct:    number         // 0–100; <100 means plan doesn't cover all topics
  fitWarning: null | {
    shortByMinutes:     number
    requiredMinPerDay:  number
  }
}

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + n)
  return d.toISOString().split('T')[0]
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000
  )
}

export function buildPlan(
  topics:           TopicWithSubject[],
  startDate:        string,
  targetDate:       string,
  dailyGoalMinutes: number,
): PlannerResult {
  const totalDays   = daysBetween(startDate, targetDate)
  const totalNodes  = Math.max(totalDays, 1)
  const bufferDays  = Math.max(1, Math.round(totalNodes * APP.REVISION_BUFFER_PCT))
  const studyDays   = totalNodes - bufferDays

  // Sort: by subject weightage DESC, then subject display_order ASC,
  //       then topic display_order ASC within each subject
  const sorted = [...topics].sort((a, b) => {
    if (b.subject.weightage !== a.subject.weightage) {
      return b.subject.weightage - a.subject.weightage
    }
    if (a.subject.display_order !== b.subject.display_order) {
      return a.subject.display_order - b.subject.display_order
    }
    return a.display_order - b.display_order
  })

  const totalContentMinutes = sorted.reduce((s, t) => s + t.est_minutes, 0)
  const availableMinutes    = studyDays * dailyGoalMinutes

  // Build slots
  const slots: PlanSlot[] = []
  let currentDay     = 0
  let dayMinutes     = 0

  for (const topic of sorted) {
    if (currentDay >= studyDays) break  // no more study days — truncate

    // If topic won't fit in remaining time today, advance to next day
    if (dayMinutes > 0 && dayMinutes + topic.est_minutes > dailyGoalMinutes) {
      currentDay++
      dayMinutes = 0
    }

    if (currentDay >= studyDays) break

    slots.push({
      topicId:       topic.id,
      topicName:     topic.name,
      subjectName:   topic.subject.name,
      scheduledDate: addDays(startDate, currentDay),
      estMinutes:    topic.est_minutes,
    })

    dayMinutes += topic.est_minutes

    // If topic exactly fills the day, advance
    if (dayMinutes >= dailyGoalMinutes) {
      currentDay++
      dayMinutes = 0
    }
  }

  const scheduledTopicIds = new Set(slots.map(s => s.topicId))
  const coveredMinutes    = sorted
    .filter(t => scheduledTopicIds.has(t.id))
    .reduce((s, t) => s + t.est_minutes, 0)
  const coveragePct       = totalContentMinutes > 0
    ? Math.round((coveredMinutes / totalContentMinutes) * 100)
    : 100

  const fitWarning =
    coveragePct < 100
      ? {
          shortByMinutes:    totalContentMinutes - availableMinutes,
          requiredMinPerDay: Math.ceil(totalContentMinutes / studyDays),
        }
      : null

  const filledDays = new Set(slots.map(s => s.scheduledDate)).size

  return {
    slots,
    totalNodes,
    filledDays,
    bufferDays,
    totalMinutes: coveredMinutes,
    coveragePct,
    fitWarning,
  }
}

/**
 * Re-balance: take all pending plan items and repack from tomorrow.
 * Returns the new set of { plan_item_id, new_scheduled_date }.
 */
export function rebalancePlan(
  pendingItems: Array<{
    id:         string
    topic_id:   string
    est_minutes: number
  }>,
  fromDate:         string,   // today — first rescheduled slot is fromDate+1
  targetDate:       string,
  dailyGoalMinutes: number,
): Array<{ id: string; scheduled_date: string }> {
  const tomorrow  = addDays(fromDate, 1)
  const totalDays = Math.max(1, daysBetween(tomorrow, targetDate))
  const bufferDays = Math.max(1, Math.round(totalDays * APP.REVISION_BUFFER_PCT))
  const studyDays  = totalDays - bufferDays

  const updates: Array<{ id: string; scheduled_date: string }> = []
  let currentDay = 0
  let dayMinutes = 0

  for (const item of pendingItems) {
    if (currentDay >= studyDays) break

    if (dayMinutes > 0 && dayMinutes + item.est_minutes > dailyGoalMinutes) {
      currentDay++
      dayMinutes = 0
    }

    if (currentDay >= studyDays) break

    updates.push({
      id:             item.id,
      scheduled_date: addDays(tomorrow, currentDay),
    })

    dayMinutes += item.est_minutes
    if (dayMinutes >= dailyGoalMinutes) {
      currentDay++
      dayMinutes = 0
    }
  }

  return updates
}

/**
 * Compute pace forecast from study_logs.
 * Returns estimated completion percentage by exam date.
 */
export function computePaceForecast(params: {
  totalTopics:        number
  completedTopics:    number
  totalStudyMinutes:  number   // from study_logs for rolling window
  windowDays:         number   // e.g. 14
  remainingTopicMins: number   // sum est_minutes of pending topics
  daysRemaining:      number
}): {
  avgMinPerDay:    number
  forecastPct:     number    // % of remaining content coverable at current pace
  behindByDays:    number    // 0 if on track, positive if falling behind
} {
  const {
    totalStudyMinutes, windowDays,
    remainingTopicMins, daysRemaining,
    completedTopics, totalTopics,
  } = params

  const avgMinPerDay = windowDays > 0 ? Math.round(totalStudyMinutes / windowDays) : 0
  const projectableMinutes = avgMinPerDay * daysRemaining
  const forecastPct = remainingTopicMins > 0
    ? Math.min(100, Math.round((projectableMinutes / remainingTopicMins) * 100))
    : 100

  const alreadyDonePct = totalTopics > 0
    ? completedTopics / totalTopics
    : 0

  // Days behind = how many extra days needed beyond daysRemaining
  const daysNeeded = avgMinPerDay > 0
    ? Math.ceil(remainingTopicMins / avgMinPerDay)
    : Infinity
  const behindByDays = Math.max(0, daysNeeded - daysRemaining)

  // suppress unused variable — forecastPct already captures this
  void alreadyDonePct

  return { avgMinPerDay, forecastPct, behindByDays }
}
