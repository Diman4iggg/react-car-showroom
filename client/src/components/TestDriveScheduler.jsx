import { Component } from 'react'
import { carsRequest, describeCatalogError } from '../cars.js'

const appointmentTime = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Minsk',
})
const phonePattern = '\\+?(?=(?:\\D*\\d){7,15}\\D*$)\\d[\\d \\(\\)\\-]*'

function formatAppointment(value) {
  return appointmentTime.format(new Date(value))
}

function downloadReminder(booking) {
  const asCalendarTime = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const start = new Date(booking.startsAt)
  const end = new Date(start.getTime() + 30 * 60 * 1000)
  const event = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CarShowroom//Test Drive//RU',
    'BEGIN:VEVENT',
    'UID:' + booking.id + '@carshowroom.example',
    'DTSTAMP:' + asCalendarTime(new Date()),
    'DTSTART:' + asCalendarTime(start),
    'DTEND:' + asCalendarTime(end),
    'SUMMARY:Тест-драйв CarShowroom',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    'DESCRIPTION:Тест-драйв начнётся через час',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([event], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'test-drive.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default class TestDriveScheduler extends Component {
  state = { slots: [], loading: true, booking: null, pending: false, error: '' }

  componentDidMount() {
    this.controller = new AbortController()
    this.loadSlots()
  }

  componentWillUnmount() {
    this.controller.abort()
  }

  getSlots = async (signal) => {
    const data = await carsRequest('/' + this.props.carId + '/test-drives/slots', {
      signal,
    })
    return data.slots
  }

  loadSlots = async () => {
    const { signal } = this.controller
    try {
      const slots = await this.getSlots(signal)
      if (!signal.aborted) this.setState({ slots, loading: false })
    } catch (error) {
      if (!signal.aborted) {
        this.setState({ error: describeCatalogError(error), loading: false })
      }
    }
  }

  onTestDriveSchedule = async (event) => {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    const { signal } = this.controller
    this.setState({ pending: true, error: '' })
    try {
      const slots = await this.getSlots(signal)
      if (signal.aborted) return
      if (!slots.includes(body.startsAt)) {
        this.setState({ slots, error: 'Это время уже занято. Выберите другое.' })
        return
      }

      const booking = await carsRequest('/' + this.props.carId + '/test-drives', { method: 'POST', body, signal })
      if (!signal.aborted) this.setState({ booking, slots: slots.filter((slot) => slot !== booking.startsAt) })
    } catch (error) {
      if (signal.aborted) return
      this.setState({ error: describeCatalogError(error) })
      if (error.cause === 409) await this.loadSlots()
    } finally {
      if (!signal.aborted) this.setState({ pending: false })
    }
  }

  render() {
    const { slots, loading, booking, pending, error } = this.state
    return (
      <section className="car-tool" aria-labelledby="test-drive-title">
        <h2 id="test-drive-title">Тест-драйв</h2>
        {loading && <p role="status">Загружаем свободное время…</p>}
        {!loading && !error && !slots.length && <p>На ближайшие дни свободного времени нет.</p>}
        {!!slots.length && (
          <form className="car-tool-form" onSubmit={this.onTestDriveSchedule}>
            <fieldset disabled={pending}>
              <div className="car-tool-fields">
                <label>
                  Время по Минску
                  <select name="startsAt" required defaultValue="">
                    <option value="" disabled>Выберите время</option>
                    {slots.map((slot) => <option key={slot} value={slot}>{formatAppointment(slot)}</option>)}
                  </select>
                </label>
                <label>Имя<input name="firstName" required maxLength={80} autoComplete="given-name" /></label>
                <label>Фамилия<input name="lastName" required maxLength={80} autoComplete="family-name" /></label>
                <label>Телефон<input name="phone" type="tel" required maxLength={25} pattern={phonePattern}
                  title="От 7 до 15 цифр, можно добавить код страны" autoComplete="tel" /></label>
                <label>Электронная почта<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
              </div>
              <button type="submit">{pending ? 'Бронируем…' : 'Записаться'}</button>
            </fieldset>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
        {booking && (
          <div className="car-tool-confirmation">
            <p role="status">Вы записаны на {formatAppointment(booking.startsAt)} по Минску.</p>
            <button type="button" onClick={() => downloadReminder(booking)}>Добавить в календарь</button>
          </div>
        )}
      </section>
    )
  }
}
