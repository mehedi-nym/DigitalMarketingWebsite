import dayjs from 'dayjs'
import { supabaseServer } from '@/lib/supabase-server'
import { CONSULTATION_SLOTS } from './consultationSlots'

export async function getAvailability(date: Date) {
  const formattedDate = dayjs(date).format('YYYY-MM-DD')

  // 1️⃣ Get active settings
  const { data: settings, error: settingsError } = await supabaseServer
    .from('consultation_settings')
    .select('*')
    .eq('is_active', true)
    .single()

  if (settingsError || !settings) {
    return { error: 'Settings not configured.' }
  }

  // 2️⃣ Check blocked date
  const { data: blocked, error: blockedError } = await supabaseServer
    .from('consultation_blocked_dates')
    .select('*')
    .eq('date', formattedDate)
    .single()

  if (blockedError && blockedError.code !== 'PGRST116') {
    return { error: 'Could not check date availability.' }
  }
  if (blocked) return { slots: [], bookedSlots: [], isBlocked: true, isDayFull: true }

  // 3️⃣ Fetch existing bookings
  const { data: bookings, error: bookingsError } = await supabaseServer
    .rpc('get_consultation_availability', { p_date: formattedDate })

  if (bookingsError) {
    return { error: 'Could not load booked times.' }
  }

  const availabilityRows = bookings as { consultation_time: string; status: string | null }[] | null
  const bookedTimes = availabilityRows
    ?.filter((booking) => booking.status !== 'reserved')
    .map((booking) => booking.consultation_time.slice(0, 5)) || []
  const reservedTimes = availabilityRows
    ?.filter((booking) => booking.status === 'reserved')
    .map((booking) => booking.consultation_time.slice(0, 5)) || []

    // 4️⃣ Generate all possible slots
    const allSlots = CONSULTATION_SLOTS
  
    // 5️⃣ Filter out booked slots
    const bookedSlots = allSlots.filter(
      (slot) => bookedTimes.includes(slot)
    )
    const reservedSlots = allSlots.filter((slot) => reservedTimes.includes(slot))
    const isDayFull = allSlots.every((slot) => bookedTimes.includes(slot) || reservedTimes.includes(slot))
    return { slots: allSlots, bookedSlots, reservedSlots, isBlocked: false, isDayFull }
  }
