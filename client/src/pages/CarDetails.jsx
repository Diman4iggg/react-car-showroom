import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { CarRecordDates } from '../CatalogDates.jsx'
import { carsRequest, describeCatalogError, fuels, money } from '../cars.js'
import CarConfigurator from '../components/CarConfigurator.jsx'
import TestDriveScheduler from '../components/TestDriveScheduler.jsx'
import TradeInEvaluator from '../components/TradeInEvaluator.jsx'

export default function CarDetails({ canBook = false }) {
  const { id } = useParams()
  const location = useLocation()
  const [result, setResult] = useState(null)
  const current = result?.id === id ? result : null
  const car = current?.car
  const catalog = { pathname: '/cars', search: location.state?.catalogSearch ?? '' }

  useEffect(() => {
    const controller = new AbortController()
    carsRequest('/' + encodeURIComponent(id), { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setResult({ id, car: data })
    }).catch((error) => {
      if (controller.signal.aborted) return
      const message = error.cause === 400 || error.cause === 404
        ? 'Автомобиль не найден.'
        : describeCatalogError(error)
      setResult({ id, error: message })
    })
    return () => controller.abort()
  }, [id])

  return (
    <article className="showroom-page">
      <Link to={catalog}>К каталогу</Link>
      <h1>{car ? car.brand + ' ' + car.model : 'Карточка автомобиля'}</h1>
      {!current && <p role="status">Загружаем автомобиль…</p>}
      {current?.error && <p role="alert">{current.error}</p>}
      {car && (
        <>
          <p className="car-detail-price"><strong>{money.format(car.price)}</strong></p>
          <dl className="page-facts">
            <dt>Год выпуска</dt><dd>{car.year}</dd>
            <dt>Тип топлива</dt><dd>{fuels[car.fuel]}</dd>
            <dt>Наличие</dt><dd>{car.stock > 0 ? car.stock + ' шт.' : 'Нет в наличии'}</dd>
            {car.color && <><dt>Цвет</dt><dd>{car.color}</dd></>}
          </dl>
          {car.description && <p className="car-detail-description">{car.description}</p>}
          <CarRecordDates createdAt={car.createdAt} updatedAt={car.updatedAt} />
          <CarConfigurator key={id + '-configuration'} basePrice={car.price} factoryColor={car.color} />
          {canBook ? <TestDriveScheduler key={id} carId={id} /> : (
            <section className="car-tool" aria-labelledby="test-drive-title">
              <h2 id="test-drive-title">Тест-драйв</h2>
              <p>Войдите в аккаунт, чтобы записаться.</p>
            </section>
          )}
          <TradeInEvaluator key={id + '-trade-in'} referencePrice={car.price}
            referenceYear={car.year} modelName={car.brand + ' ' + car.model} />
        </>
      )}
    </article>
  )
}
