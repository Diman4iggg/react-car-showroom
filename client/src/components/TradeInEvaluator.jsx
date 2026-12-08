import { useState } from 'react'
import { money } from '../cars.js'

const conditions = {
  good: { name: 'Хорошее', factor: 1 },
  fair: { name: 'Удовлетворительное', factor: 0.85 },
  repair: { name: 'Нужен ремонт', factor: 0.65 },
}

const currentYear = new Date().getFullYear()
const yearError = 'Укажите год выпуска от 1900 до ' + currentYear + '.'

const TradeInResult = ({ estimate = null }) => estimate === null ? null : (
  <p role="status">Предварительная оценка: <strong>{money.format(estimate)}</strong></p>
)

const TradeInEvaluator = ({ referencePrice, modelName, referenceYear }) => {
  const [estimate, setEstimate] = useState(null)
  const [error, setError] = useState('')

  function onTradeInEvaluate(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const yearsDifference = Math.max(0, referenceYear - Number(fields.get('year')))
    const ageFactor = Math.max(0.25, 1 - yearsDifference * 0.06)
    const mileageFactor = Math.max(0.4, 1 - Number(fields.get('mileage')) / 450000)
    const condition = conditions[fields.get('condition')]
    setEstimate(Math.round(referencePrice * ageFactor * mileageFactor * condition.factor))
  }

  function clearEstimate() {
    setEstimate(null)
    setError('')
  }

  return (
    <section className="car-tool" aria-labelledby="trade-in-title">
      <h2 id="trade-in-title">Оценка trade-in</h2>
      <p>Ориентировочная оценка {modelName} по году выпуска, пробегу и состоянию.</p>
      <form className="car-tool-form" onSubmit={onTradeInEvaluate} onInput={clearEstimate} onReset={clearEstimate}>
        <div className="car-tool-fields">
          <label>Год выпуска<input name="year" type="number" min={1900} max={currentYear} required
            defaultValue={Math.min(referenceYear, currentYear)}
            onBlur={(event) => setError(event.currentTarget.validity.valid ? '' : yearError)} /></label>
          <label>Пробег, км<input name="mileage" type="number" min={0} max={1000000} step={1} required /></label>
          <label>
            Состояние
            <select name="condition" defaultValue="good">
              {Object.entries(conditions).map(([id, condition]) => <option key={id} value={id}>{condition.name}</option>)}
            </select>
          </label>
        </div>
        <div className="car-tool-actions">
          <button type="submit">Рассчитать оценку</button>
          <button type="reset">Очистить</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <TradeInResult estimate={estimate} />
      </form>
    </section>
  )
}

export default TradeInEvaluator
