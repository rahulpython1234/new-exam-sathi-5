/**
 * Local notification reminders using the Web Notifications API.
 *
 * Scheduling strategy: we schedule ONE notification per day via a
 * setTimeout calculated from the current time to the target hour.
 * This persists for the tab's lifetime only (PWA limitation without
 * a service worker push subscription). For daily persistence, the
 * app should call scheduleReminder() on every page load.
 *
 * Service worker push (requires a push server) is out of scope for
 * the free tier. This is the best effort without a push server.
 */

let _timer: ReturnType<typeof setTimeout> | null = null

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false

  const perm = await Notification.requestPermission()
  return perm === 'granted'
}

export function scheduleReminder(hourOfDay = 8, minuteOfDay = 0, label = 'Joti') {
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  if (_timer) clearTimeout(_timer)

  const now    = new Date()
  const target = new Date(now)
  target.setHours(hourOfDay, minuteOfDay, 0, 0)

  // If the time has already passed today, schedule for tomorrow
  if (target <= now) {
    target.setDate(target.getDate() + 1)
  }

  const msUntil = target.getTime() - now.getTime()

  _timer = setTimeout(() => {
    new Notification(`${label} — Time to study! 🔥`, {
      body: 'Keep your streak alive. Open Joti and start your session.',
      icon: '/icons/icon-192.png',
    })
    // Re-schedule for the next day
    scheduleReminder(hourOfDay, minuteOfDay, label)
  }, msUntil)
}

export function cancelReminder() {
  if (_timer) {
    clearTimeout(_timer)
    _timer = null
  }
}
