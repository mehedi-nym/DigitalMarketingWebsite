'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import dayjs from 'dayjs'
import { supabaseServer } from '@/lib/supabase-server'
import { Calendar } from '@/components/ui/calendar'
import { getAvailability } from '@/lib/booking/getAvailability'
import { validateBooking } from '@/lib/booking/validateBooking'
import { CONSULTATION_SLOTS, formatConsultationTime } from '@/lib/booking/consultationSlots'

const serviceOptions = [
  'Social Media Design',
  'Video Creation',
  'Branding & Logo Design',
  'Custom Tools & Software',
  'Website Development',
  'Complete Packages',
]

export default function ConsultationModal({
  isOpen = true,
  onClose,
  layout = 'modal',
}: {
  isOpen?: boolean
  onClose?: () => void
  layout?: 'modal' | 'page'
}) {
  const isPage = layout === 'page'
  const shouldShow = isPage || isOpen
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [reservedSlots, setReservedSlots] = useState<string[]>([])
  const [dailyCapacity, setDailyCapacity] = useState(0)
  const [remainingByDate, setRemainingByDate] = useState<Record<string, number>>({})
  const [isDayFull, setIsDayFull] = useState(false)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [service, setService] = useState('')
  const [meetingType, setMeetingType] = useState<'online' | 'offline' | ''>('')
  const [officeAddress, setOfficeAddress] = useState('')
  const [officeMapUrl, setOfficeMapUrl] = useState('')
  const [bookingConfirmed, setBookingConfirmed] = useState(false)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

const fetchFullDates = async () => {
  const [{ data, error }, { data: settings }] = await Promise.all([
    supabaseServer.rpc('get_consultation_availability', { p_date: null }),
    supabaseServer.from('consultation_settings').select('office_address,office_map_url').eq('is_active', true).maybeSingle(),
  ])
  setOfficeAddress(settings?.office_address?.trim() || '')
  setOfficeMapUrl(settings?.office_map_url?.trim() || '')

  if (error) {
    setDailyCapacity(0); setRemainingByDate({})
    return
  }

  const bookedTimesByDate: Record<string, Set<string>> = {}
  const availabilityRows = data as { consultation_date: string; consultation_time: string }[] | null
  availabilityRows?.forEach(item => {
    const times = bookedTimesByDate[item.consultation_date] || new Set<string>()
    times.add(item.consultation_time.slice(0, 5))
    bookedTimesByDate[item.consultation_date] = times
  })
  const slotsPerDay = CONSULTATION_SLOTS.length
  const capacity = slotsPerDay
  setDailyCapacity(capacity)
  const remaining: Record<string, number> = {}
  Object.keys(bookedTimesByDate).forEach(date => {
    const bookedSlots = [...bookedTimesByDate[date]].filter(time => CONSULTATION_SLOTS.includes(time)).length
    remaining[date] = Math.max(0, slotsPerDay - bookedSlots)
  })
  setRemainingByDate(remaining)
}

useEffect(() => {
  if (!shouldShow) return
  const timer = window.setTimeout(() => { void fetchFullDates() }, 0)
  return () => window.clearTimeout(timer)
}, [shouldShow])

  if (!shouldShow || !mounted) return null

  const handleClose = () => {
    setStep(1); setSelectedDate(undefined); setAvailableSlots([]); setBookedSlots([]); setReservedSlots([]);
    setSelectedTime(null); setName(''); setPhone(''); setEmail(''); setService(''); setMeetingType(''); setBookingConfirmed(false); setErrorMessage(null);
    onClose?.()
  }

  // DISABLER LOGIC: Past, Today, Friday (5), Saturday (6)
  const isUnavailable = (date: Date) => {
    const day = date.getDay()
    const isPastOrToday = dayjs(date).isBefore(dayjs(), 'day') || dayjs(date).isSame(dayjs(), 'day')
    const isWeekend = day === 5 || day === 6
    return isPastOrToday || isWeekend
  }

  const remainingForDate = (date: Date) => Math.max(
    0,
    remainingByDate[dayjs(date).format('YYYY-MM-DD')] ?? dailyCapacity,
  )

  const handleDateSelect = async (date: Date | undefined) => {
    if (!date) return
    setErrorMessage(null); setSelectedDate(date); setLoadingSlots(true);
    const result = await getAvailability(date)
    if (result.error) {
      setErrorMessage(result.error); setAvailableSlots([]); setBookedSlots([]); setReservedSlots([])
    } else {
      setAvailableSlots(result.slots || []); setBookedSlots(result.bookedSlots || []); setReservedSlots(result.reservedSlots || []); setIsDayFull(Boolean(result.isDayFull)); setStep(2);
    }
    setLoadingSlots(false)
  }

  const handleBooking = async () => {
    if (!selectedDate || !selectedTime || !name.trim() || !phone.trim() || !email.trim() || !service || !meetingType) {
      setErrorMessage('Please fill all required fields.'); return
    }
    const phoneDigits = phone.replace(/\D/g, '')
    if (!/^[+\d().\s-]+$/.test(phone.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setErrorMessage('Enter a valid phone number with 7 to 15 digits.'); return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Enter a valid email address.'); return
    }
    setSubmitting(true); setErrorMessage(null)
    const formattedDate = dayjs(selectedDate).format('YYYY-MM-DD')
    const validation = await validateBooking(selectedDate, selectedTime)
    if (!validation.valid) {
      setErrorMessage(validation.message || 'That time is no longer available.')
      setSubmitting(false); return
    }
    const { error } = await supabaseServer.from('consultations').insert([{
      name: name.trim(), phone: phone.trim(), email: email.trim(), service,
      meeting_type: meetingType, consultation_date: formattedDate,
      consultation_time: selectedTime, status: 'pending',
    }])
    if (error) {
      setErrorMessage(error.code === '23505' ? 'That time was just booked. Please choose another slot.' : 'Could not save your booking. Please try again.')
      setSubmitting(false); return
    }
    setBookingConfirmed(true)
    setSubmitting(false)
  }

  const panel = (
      <div className={isPage
        ? 'mx-auto flex w-full max-w-3xl flex-col rounded-3xl bg-white text-gray-900 shadow-xl shadow-black/5 dark:bg-zinc-950 dark:text-gray-100'
        : 'relative flex h-full w-full max-w-lg flex-col bg-white text-gray-900 shadow-2xl animate-in slide-in-from-right duration-500 ease-out dark:bg-zinc-950 dark:text-gray-100'}>
        {/* Animated Progress Sidebar Line */}
        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-gray-50">
           <div className="w-full bg-[#591FFF] transition-all duration-700" style={{ height: `${(step / 3) * 100}%` }} />
        </div>

        <header className={`flex shrink-0 items-start justify-between ${isPage ? 'p-4 pb-3 sm:p-6 sm:pb-4' : 'p-6 pb-4 sm:p-7 sm:pb-4'}`}>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#591FFF]">Step 0{step}</p>
            <h2 className="text-3xl font-bold text-gray-900 mt-2 tracking-tight dark:text-gray-100">{isPage ? 'Consultation' : 'Book a Consultation'}</h2>
          </div>
          {!isPage && <button onClick={handleClose} className="p-3 hover:bg-gray-100 rounded-2xl transition-all text-gray-400 hover:text-black">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>}
        </header>

        <main className={isPage ? 'px-4 pb-3 sm:px-7' : 'min-h-0 flex-1 px-6 pb-3 sm:px-7 max-[700px]:overflow-y-auto'}>
          {errorMessage && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-600 text-sm font-bold border border-red-100 animate-in fade-in zoom-in-95 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
              {errorMessage}
            </div>
          )}

          {step === 1 && (
            <div className={`animate-in fade-in slide-in-from-right-4 duration-500 ${isPage ? 'space-y-5' : 'space-y-8'}`}>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Choose a date</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest"><span className="w-2 h-2 rounded-full bg-gray-200"/> Holiday</div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-red-500 uppercase tracking-widest"><span className="w-2 h-2 rounded-full bg-red-500"/> Full</div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-amber-500 uppercase tracking-widest"><span className="w-2 h-2 rounded-full bg-amber-400"/> 1–3 left</div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-green-600 uppercase tracking-widest"><span className="w-2 h-2 rounded-full bg-green-500"/> 4+ left</div>
                </div>
              </div>
              <div className={`mx-auto w-full ${isPage ? 'max-w-[360px]' : 'max-w-[390px]'}`}>
                <Calendar
                  mode="single"
                  weekStartsOn={1}
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  disabled={isUnavailable}
                  modifiers={{
                    fullyBooked: (date) => dailyCapacity > 0 && remainingForDate(date) === 0,
                    lowAvailability: (date) => dailyCapacity > 0 && remainingForDate(date) > 0 && remainingForDate(date) <= 3,
                    goodAvailability: (date) => dailyCapacity > 0 && remainingForDate(date) > 3,
                  }}
                />
              </div>
              {!isPage && (
                <Link href="/consultation" className="group relative mx-auto flex w-fit items-center gap-2 text-sm font-semibold text-[#591FFF] after:absolute after:-bottom-1 after:left-1/2 after:h-px after:w-0 after:-translate-x-1/2 after:bg-[#591FFF] after:transition-all after:duration-300 hover:after:w-full">
                  <span>View full calendar</span>
                  <span aria-hidden="true" className="h-4 w-4 bg-contain bg-center bg-no-repeat transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" style={{ backgroundImage: 'url("https://hqeipsirzexgfxtmfhsn.supabase.co/storage/v1/object/public/asset/icons/up-right-arrow.png")' }} />
                </Link>
              )}
            </div>
          )}

          {step === 2 && (
            <div className={`animate-in fade-in slide-in-from-right-4 duration-500 ${isPage ? 'space-y-5' : 'space-y-8'}`}>
              <button onClick={() => setStep(1)} className="text-[10px] font-black text-gray-400 hover:text-[#591FFF] tracking-widest uppercase">← Back to Calendar</button>
              <h3 className={`${isPage ? 'text-2xl' : 'text-3xl'} font-bold text-gray-900 dark:text-gray-100`}>{dayjs(selectedDate).format('MMMM D')}</h3>
              <p className="text-xs font-medium text-gray-400 dark:text-gray-400">Booked times are shown in red and can’t be selected.</p>
              {loadingSlots ? (
                <div className="py-20 flex justify-center"><div className="w-8 h-8 border-4 border-gray-100 border-t-[#591FFF] rounded-full animate-spin" /></div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {availableSlots.map((slot) => {
                    const isBooked = bookedSlots.includes(slot)
                    const isReserved = reservedSlots.includes(slot)
                    const isTimeUnavailable = isBooked || isReserved || isDayFull
                    const unavailableLabel = isBooked ? 'Booked' : isReserved ? 'Reserved' : isDayFull ? 'Day full' : ''
                    return <button key={slot} disabled={isTimeUnavailable} onClick={() => { setSelectedTime(slot); setStep(3); }}
                      className={`group p-5 rounded-2xl border-2 transition-all text-center ${isBooked || isDayFull ? 'border-red-200 bg-red-50 text-red-600 cursor-not-allowed dark:border-red-900 dark:bg-red-950/50 dark:text-red-300' : isReserved ? 'border-orange-200 bg-orange-50 text-orange-700 cursor-not-allowed dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300' : 'border-gray-100 hover:border-[#591FFF] hover:bg-[#591FFF]/5 dark:border-gray-700 dark:hover:bg-[#591FFF]/15'}`}>
                      <span className={`text-lg font-bold ${isBooked || isDayFull ? 'text-red-600 dark:text-red-300' : isReserved ? 'text-orange-700 dark:text-orange-300' : 'text-gray-700 group-hover:text-[#591FFF] dark:text-gray-100'}`}>{formatConsultationTime(slot)}</span>
                      {isTimeUnavailable && <span className={`block mt-1 text-[10px] font-bold uppercase tracking-widest ${isReserved && !isBooked ? 'text-orange-500' : 'text-red-400'}`}>{unavailableLabel}</span>}
                    </button>
                  })}
                  {availableSlots.length === 0 && <p className="col-span-2 py-8 text-center text-sm text-gray-400">No consultation times are available on this date.</p>}
                </div>
              )}
            </div>
          )}

          {bookingConfirmed ? (
            <div className="py-12 text-center animate-in fade-in zoom-in-95">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">✓</div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Your consultation is booked!</h3>
              <p className="mt-3 text-gray-500 dark:text-gray-400">We’ll be in touch to confirm the details.</p>
              <div className="mt-6 rounded-2xl bg-gray-50 p-5 text-left text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                <p><strong>Service:</strong> {service}</p>
                <p className="mt-2"><strong>Date:</strong> {dayjs(selectedDate).format('MMMM D, YYYY')}</p>
                <p className="mt-2"><strong>Time:</strong> {selectedTime && formatConsultationTime(selectedTime)}</p>
                <p className="mt-2"><strong>Meeting:</strong> {meetingType === 'online' ? 'Online' : 'In person'}</p>
              </div>
              {meetingType === 'online' ? (
                <p className="mt-5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                  We’ll email a calendar invitation and meeting link to <strong>{email}</strong> before your consultation.
                </p>
              ) : (
                <div className="mt-5 rounded-2xl border border-gray-100 p-5 text-left text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
                  <p className="font-semibold text-gray-800 dark:text-gray-100">Office location</p>
                  {officeAddress ? (
                    <>
                      <p className="mt-2">{officeAddress}</p>
                      <a className="mt-3 inline-block font-semibold text-[#591FFF] hover:underline" href={officeMapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(officeAddress)}`} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
                    </>
                  ) : <p className="mt-2">We’ll email the office address to {email} before your consultation.</p>}
                </div>
              )}
            </div>
          ) : step === 3 && (
            <div className={`animate-in fade-in slide-in-from-right-4 duration-500 ${isPage ? 'space-y-4' : 'space-y-5'}`}>
              <button onClick={() => setStep(2)} className="text-[10px] font-black text-gray-400 hover:text-[#591FFF] tracking-widest uppercase">← Back to Time</button>
              <div className={`${isPage ? 'p-4 rounded-2xl' : 'p-4 rounded-2xl'} bg-[#591FFF] text-white shadow-xl shadow-[#591FFF]/20`}>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Confirmed Schedule</p>
                <p className={`${isPage ? 'text-lg sm:text-xl' : 'text-xl'} mt-1 font-bold`}>{dayjs(selectedDate).format('MMM D')} at {selectedTime && formatConsultationTime(selectedTime)}</p>
              </div>
              <div className="space-y-3">
                <input type="text" required autoComplete="name" placeholder="Your Name *" value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full border-b-2 border-gray-100 bg-transparent py-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-500 focus:border-[#591FFF] dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-400" />
                <input type="tel" required autoComplete="tel" inputMode="tel" placeholder="Phone Number *" value={phone} onChange={(e) => setPhone(e.target.value)}
                  className="w-full border-b-2 border-gray-100 bg-transparent py-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-500 focus:border-[#591FFF] dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-400" />
                <input type="email" required autoComplete="email" placeholder="Email Address *" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full border-b-2 border-gray-100 bg-transparent py-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-500 focus:border-[#591FFF] dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-400" />
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-gray-700 dark:text-gray-200">Meeting type <span className="text-red-500">*</span></legend>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${meetingType === 'online' ? 'border-[#591FFF] bg-[#591FFF]/5 dark:bg-[#591FFF]/15' : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-500'}`}>
                      <input type="radio" name="meetingType" value="online" required checked={meetingType === 'online'} onChange={() => setMeetingType('online')} className="h-4 w-4 appearance-none rounded-full border border-gray-400 bg-transparent checked:border-[5px] checked:border-[#591FFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#591FFF]/40 dark:border-gray-300" />
                      <span className="font-medium text-gray-700 dark:text-gray-100">Online</span>
                    </label>
                    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${meetingType === 'offline' ? 'border-[#591FFF] bg-[#591FFF]/5 dark:bg-[#591FFF]/15' : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-500'}`}>
                      <input type="radio" name="meetingType" value="offline" required checked={meetingType === 'offline'} onChange={() => setMeetingType('offline')} className="h-4 w-4 appearance-none rounded-full border border-gray-400 bg-transparent checked:border-[5px] checked:border-[#591FFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#591FFF]/40 dark:border-gray-300" />
                      <span className="font-medium text-gray-700 dark:text-gray-100">In office</span>
                    </label>
                  </div>
                </fieldset>
                <select required value={service} onChange={(e) => setService(e.target.value)} aria-label="Select a service"
                  className={`w-full border-b-2 border-gray-100 bg-transparent py-2 text-base outline-none transition-colors focus:border-[#591FFF] dark:border-gray-700 ${service ? 'text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
                  <option value="" disabled>Select a service *</option>
                  {serviceOptions.map((option) => <option key={option} value={option} className="bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-100">{option}</option>)}
                </select>
              </div>
            </div>
          )}
        </main>

        <footer className={`shrink-0 border-t border-gray-100 bg-white dark:border-gray-800 dark:bg-zinc-950 ${isPage ? 'p-3 pt-2 sm:px-6' : 'p-5 pt-3 sm:px-6'}`}>
          {bookingConfirmed ? (
            isPage ? <Link href="/" className="block w-full rounded-2xl bg-[#591FFF] py-3 text-center text-base font-bold text-white shadow-xl shadow-[#591FFF]/30 sm:py-3.5">Back to home</Link>
              : <button onClick={handleClose} className="w-full rounded-2xl bg-[#591FFF] py-3 text-lg font-bold text-white shadow-xl shadow-[#591FFF]/30 transition-all hover:scale-[1.02] active:scale-[0.98]">Done</button>
          ) : step === 3 && (
            <button onClick={handleBooking} disabled={submitting}
              className={`w-full rounded-2xl bg-[#591FFF] font-bold text-white shadow-xl shadow-[#591FFF]/30 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 ${isPage ? 'py-3 text-base sm:py-3.5' : 'py-3 text-lg'}`}>
              {submitting ? 'Confirming...' : 'Book Now'}
            </button>
          )}
        </footer>
      </div>
  )

  if (isPage) {
    return (
      <main className="min-h-screen bg-background px-4 pb-8 pt-24 sm:px-6 sm:pb-4 sm:pt-[6.5rem]">
        <nav aria-label="Breadcrumb" className="mx-auto mb-3 flex w-full max-w-3xl items-center gap-2 text-sm text-muted-foreground sm:mb-3">
          <Link href="/" className="transition-colors hover:text-[#591FFF]">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-foreground">Consultation</span>
        </nav>
        {panel}
      </main>
    )
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex justify-end overflow-hidden antialiased">
      <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px]" onClick={handleClose} />
      {panel}
    </div>,
    document.body,
  )
}
