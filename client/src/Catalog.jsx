import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { CarRecordDates, CatalogClock } from './CatalogDates.jsx'
import CarAdvisor from './components/CarAdvisor.jsx'
import { carsRequest, describeCatalogError, fuels, money } from './cars.js'
import './Catalog.css'

const sortOptions = {
  name: 'По названию',
  'price-asc': 'Сначала дешевле',
  'price-desc': 'Сначала дороже',
  'year-desc': 'Сначала новее',
}

function CarForm({ car, busy, onSave, onCancel }) {
  function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    onSave({
      ...values,
      year: Number(values.year),
      price: Number(values.price),
      stock: Number(values.stock),
    })
  }

  return (
    <form className="car-form" onSubmit={submit}>
      <h3>{car ? 'Редактировать автомобиль' : 'Добавить автомобиль'}</h3>
      <fieldset disabled={busy}>
        <label>Марка<input name="brand" required maxLength={100} defaultValue={car?.brand} /></label>
        <label>Модель<input name="model" required maxLength={150} defaultValue={car?.model} /></label>
        <label>Год<input name="year" type="number" required min={1900} step={1} defaultValue={car?.year} /></label>
        <label>Цена, BYN<input name="price" type="number" required min={1} step="0.01" defaultValue={car?.price} /></label>
        <label>В наличии<input name="stock" type="number" required min={0} step={1} defaultValue={car?.stock ?? 0} /></label>
        <label>
          Топливо
          <select name="fuel" required defaultValue={car?.fuel ?? ''}>
            <option value="" disabled>Выбрать</option>
            {Object.entries(fuels).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <label>Цвет<input name="color" maxLength={80} defaultValue={car?.color} /></label>
        <label className="car-form-description">
          Описание<textarea name="description" rows={3} maxLength={2000} defaultValue={car?.description} />
        </label>
        <div className="catalog-actions">
          <button type="submit">{busy ? 'Сохраняем…' : 'Сохранить'}</button>
          <button type="button" onClick={onCancel}>Отмена</button>
        </div>
      </fieldset>
    </form>
  )
}

export default function Catalog({ canEdit }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const query = searchParams.get('q')?.slice(0, 80) ?? ''
  const requestedSort = searchParams.get('sort')
  const sort = Object.hasOwn(sortOptions, requestedSort) ? requestedSort : 'name'
  const [cars, setCars] = useState([])
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [writeError, setWriteError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      setLoadError('')
      try {
        const params = new URLSearchParams({ q: query.trim(), sort })
        const result = await carsRequest('?' + params, { signal: controller.signal })
        if (!controller.signal.aborted) setCars(result)
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(describeCatalogError(error))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 180)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, sort, revision])

  function setFilter(key, value) {
    const updated = new URLSearchParams(searchParams)
    if (value) updated.set(key, value)
    else updated.delete(key)
    setSearchParams(updated, { replace: true, preventScrollReset: true })
  }

  async function changeCar(path, method, body) {
    setBusy(true)
    setWriteError('')
    try {
      await carsRequest(path, { method, body })
      setEditor(null)
      setRevision((value) => value + 1)
    } catch (error) {
      setWriteError(describeCatalogError(error))
    } finally {
      setBusy(false)
    }
  }

  function openEditor(car) {
    setWriteError('')
    setEditor({ car })
  }

  function remove(car) {
    if (window.confirm('Удалить ' + car.brand + ' ' + car.model + ' из каталога?')) {
      changeCar('/' + car._id, 'DELETE')
    }
  }

  return (
    <section className="catalog" aria-labelledby="catalog-title">
      <div className="catalog-heading">
        <h1 id="catalog-title">Каталог автомобилей</h1>
        {canEdit && <button type="button" disabled={busy} onClick={() => openEditor(null)}>Добавить автомобиль</button>}
      </div>
      <CatalogClock />
      {canEdit && <CarAdvisor />}
      <div className="catalog-filters">
        <label>
          Поиск
          <input type="search" value={query} maxLength={80} placeholder="Марка или модель"
            onChange={(event) => setFilter('q', event.target.value)} />
        </label>
        <label>
          Сортировка
          <select value={sort} onChange={(event) => setFilter('sort', event.target.value === 'name' ? '' : event.target.value)}>
            {Object.entries(sortOptions).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      </div>
      {canEdit && editor && (
        <CarForm key={editor.car?._id ?? 'new'} car={editor.car} busy={busy}
          onCancel={() => { setEditor(null); setWriteError('') }}
          onSave={(body) => editor.car
            ? changeCar('/' + editor.car._id, 'PUT', body)
            : changeCar('', 'POST', body)} />
      )}
      {writeError && <p className="account-error" role="alert">{writeError}</p>}
      {loading && <p role="status">Загружаем каталог…</p>}
      {loadError && <p className="account-error" role="alert">{loadError}</p>}
      {!loading && !loadError && cars.length === 0 && <p>Автомобили не найдены.</p>}
      {!loadError && (
        <ul className="car-list">
          {cars.map((car) => (
            <li className="car-card" key={car._id}>
              <h2 className="car-card-title">
                <Link to={'/cars/' + car._id} state={{ catalogSearch: location.search }}>
                  {car.brand} {car.model}
                </Link>
              </h2>
              <p>{car.year} · {fuels[car.fuel]}</p>
              <strong>{money.format(car.price)}</strong>
              <p>{car.stock > 0 ? 'В наличии: ' + car.stock : 'Нет в наличии'}</p>
              {(car.color || car.description) && (
                <details>
                  <summary>Характеристики</summary>
                  {car.color && <p>Цвет: {car.color}</p>}
                  {car.description && <p>{car.description}</p>}
                </details>
              )}
              <CarRecordDates createdAt={car.createdAt} updatedAt={car.updatedAt} />
              {canEdit && (
                <div className="catalog-actions">
                  <button type="button" disabled={busy} onClick={() => openEditor(car)}>Редактировать</button>
                  <button type="button" disabled={busy} onClick={() => remove(car)}>Удалить</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
