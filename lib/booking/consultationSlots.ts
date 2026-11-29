// Stored in 24-hour format; format for display where shown to visitors.
export const CONSULTATION_SLOTS = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00']

export function formatConsultationTime(time: string) {
  const [hourText, minute] = time.slice(0, 5).split(':')
  const hour = Number(hourText)
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`
}
