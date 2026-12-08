import { useEffect, useState } from 'react'

const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const dateOptions = { dateStyle: 'short', timeStyle: 'medium' }
const localDateTime = new Intl.DateTimeFormat('ru-RU', { ...dateOptions, timeZone: userTimeZone })
const utcDateTime = new Intl.DateTimeFormat('ru-RU', { ...dateOptions, timeZone: 'UTC' })

function DateTimes({ value }) {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return <span>Дата неизвестна</span>

  const iso = date.toISOString()
  return (
    <span className="catalog-date-times">
      <span>Местное: <time dateTime={iso}>{localDateTime.format(date)}</time></span>
      <span>UTC: <time dateTime={iso}>{utcDateTime.format(date)}</time></span>
    </span>
  )
}

export function CatalogClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="catalog-clock">
      <p>Часовой пояс: <strong>{userTimeZone}</strong></p>
      <span>Текущая дата и время</span>
      <DateTimes value={now} />
    </div>
  )
}

export function CarRecordDates({ createdAt, updatedAt }) {
  return (
    <dl className="car-record-dates">
      <dt>Добавлен</dt>
      <dd><DateTimes value={createdAt} /></dd>
      <dt>Изменён</dt>
      <dd><DateTimes value={updatedAt} /></dd>
    </dl>
  )
}
