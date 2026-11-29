import dayjs from 'dayjs'
import { supabaseServer } from '@/lib/supabase-server'
import { CONSULTATION_SLOTS } from './consultationSlots'

export async function validateBooking(
  date: Date,
  time: string
) {
  const formattedDate = dayjs(date).format('YYYY-MM-DD')

  // 1️⃣ Check blocked
  const { data: blocked } = await supabaseServer
    .from('consultation_blocked_dates')
    .select('*')
    .eq('date', formattedDate)
    .single()

  if (blocked) {
    return { valid: false, message: 'This date is not available.' }
  }

  // 2️⃣ Check existing booking
  const { data: bookings, error: bookingsError } = await supabaseServer
    .rpc('get_consultation_availability', { p_date: formattedDate })

  if (bookingsError) {
    return { valid: false, message: 'Could not verify availability. Please try again later.' }
  }

  const availabilityRows = bookings as { consultation_time: string }[] | null
  if (availabilityRows?.some((booking) => booking.consultation_time.slice(0, 5) === time.slice(0, 5))) {
    return { valid: false, message: 'Time slot already booked.' }
  }

  if (!CONSULTATION_SLOTS.includes(time.slice(0, 5))) {
    return { valid: false, message: 'That time is not a valid consultation slot.' }
  }

  return { valid: true }
}
