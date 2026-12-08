import { lazy, Suspense, useReducer } from 'react'
import { money } from '../cars.js'

const CarPreview = lazy(() => import('./CarPreview.jsx'))

const colors = [
  { id: 'factory', name: 'Стандартный цвет', price: 0, paint: '#506e8d' },
  { id: 'metallic', name: 'Серебристый металлик', price: 950, paint: '#aeb8c3' },
  { id: 'pearl', name: 'Белый перламутр', price: 1450, paint: '#efede6' },
]

const features = [
  { id: 'winter', name: 'Зимний пакет', price: 800 },
  { id: 'parking', name: 'Парковочный пакет', price: 1200 },
  { id: 'comfort', name: 'Пакет комфорта', price: 1700 },
]

const initialConfig = {
  colorId: 'factory',
  featureIds: [],
  delivery: 'pickup',
  compare: false,
  finance: null,
}

function configure(state, action) {
  switch (action.type) {
    case 'feature':
      return {
        ...state,
        featureIds: action.enabled
          ? [...state.featureIds, action.id]
          : state.featureIds.filter((id) => id !== action.id),
      }
    case 'color': return { ...state, colorId: action.id }
    case 'delivery': return { ...state, delivery: action.id }
    case 'compare': return { ...state, compare: !state.compare }
    case 'finance': return { ...state, finance: action.terms }
    case 'reset': return initialConfig
    default: return state
  }
}

function monthlyPayment(price, { deposit, months, rate }) {
  const principal = price * (1 - deposit / 100)
  const monthlyRate = rate / 1200
  return monthlyRate === 0
    ? principal / months
    : principal * monthlyRate / (1 - (1 + monthlyRate) ** -months)
}

export default function CarConfigurator({ basePrice, factoryColor = '' }) {
  const [config, dispatch] = useReducer(configure, initialConfig)
  const color = colors.find((option) => option.id === config.colorId)
  const selected = features.filter((feature) => config.featureIds.includes(feature.id))
  const deliveryPrice = config.delivery === 'delivery' ? 500 : 0
  const total = basePrice + color.price + deliveryPrice + selected.reduce((sum, option) => sum + option.price, 0)

  function onCarConfigure(id, enabled) {
    dispatch({ type: 'feature', id, enabled })
  }

  const onColorSelect = (event) => dispatch({ type: 'color', id: event.target.value })
  const onDelivery = (event) => dispatch({ type: 'delivery', id: event.target.value })
  const onFeatureCompare = () => dispatch({ type: 'compare' })

  function onFinanceCalculate(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    dispatch({
      type: 'finance',
      terms: {
        deposit: Number(fields.get('deposit')),
        months: Number(fields.get('months')),
        rate: Number(fields.get('rate')),
      },
    })
  }

  return (
    <section className="car-tool" aria-labelledby="configurator-title">
      <h2 id="configurator-title">Конфигуратор</h2>
      <Suspense fallback={<p role="status">Загружаем 3D-модель…</p>}>
        <CarPreview paintColor={color.paint} paintName={color.name} />
      </Suspense>
      <div className="car-tool-fields">
        <label>
          Цвет
          <select name="color" value={config.colorId} onChange={onColorSelect}>
            {colors.map((option) => (
              <option key={option.id} value={option.id}>
                {option.id === 'factory' && factoryColor ? factoryColor : option.name}
                {option.price > 0 && ' +' + money.format(option.price)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Получение автомобиля
          <select name="delivery" value={config.delivery} onChange={onDelivery}>
            <option value="pickup">Самовывоз</option>
            <option value="delivery">Доставка +{money.format(500)}</option>
          </select>
        </label>
      </div>
      <fieldset className="configuration-options">
        <legend>Дополнительные пакеты</legend>
        {features.map((feature) => (
          <label key={feature.id}>
            <input type="checkbox" checked={config.featureIds.includes(feature.id)}
              onChange={(event) => onCarConfigure(feature.id, event.target.checked)} />
            {feature.name} +{money.format(feature.price)}
          </label>
        ))}
      </fieldset>
      <p className="car-tool-total">Стоимость комплектации: <strong>{money.format(total)}</strong></p>
      <div className="car-tool-actions">
        <button type="button" aria-expanded={config.compare} aria-controls="configuration-comparison" onClick={onFeatureCompare}>
          {config.compare ? 'Скрыть сравнение' : 'Сравнить с базовой'}
        </button>
      </div>
      <dl className="page-facts" id="configuration-comparison" hidden={!config.compare}>
        <dt>Базовая цена</dt><dd>{money.format(basePrice)}</dd>
        <dt>Доплата за выбранные опции</dt><dd>{money.format(total - basePrice)}</dd>
      </dl>
      <form className="car-tool-form" onSubmit={onFinanceCalculate} onReset={() => dispatch({ type: 'reset' })}>
        <h3>Пример расчёта кредита</h3>
        <div className="car-tool-fields">
          <label>Первый взнос, %<input name="deposit" type="number" min={0} max={100} defaultValue={20}
            required onFocus={(event) => event.currentTarget.select()} /></label>
          <label>Срок, месяцев<input name="months" type="number" min={1} max={96} defaultValue={36} required /></label>
          <label>Годовая ставка, %<input name="rate" type="number" min={0} max={100} step="0.1" defaultValue={12} required /></label>
        </div>
        <div className="car-tool-actions">
          <button type="submit">Рассчитать платёж</button>
          <button type="reset">Сбросить настройки</button>
        </div>
        {config.finance && (
          <p role="status">Примерный ежемесячный платёж: <strong>{money.format(monthlyPayment(total, config.finance))}</strong></p>
        )}
      </form>
    </section>
  )
}
