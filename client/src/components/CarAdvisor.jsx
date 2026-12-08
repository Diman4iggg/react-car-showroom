import { useState } from 'react'

export default function CarAdvisor() {
  const [pending, setPending] = useState(false)
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')

  async function ask(event) {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('question')
    const question = field.value.trim()
    if (question.length < 5) {
      setError('Введите хотя бы 5 символов.')
      return
    }
    setPending(true)
    setError('')
    setAnswer('')
    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Не удалось подобрать автомобиль.')
        return
      }
      setAnswer(result.answer)
    } catch {
      setError('Не удалось получить ответ от сервера.')
    } finally {
      setPending(false)
    }
  }

  return (
    <details className="car-tool showroom-page catalog-advisor">
      <summary>AI-консультант</summary>
      <form className="car-tool-form" onSubmit={ask}>
        <label>
          Бюджет и пожелания
          <textarea name="question" minLength={5} maxLength={500} required rows={3}
            placeholder="Например, гибрид до 150 000 BYN" />
        </label>
        <div className="car-tool-actions">
          <button type="submit" disabled={pending}>{pending ? 'Подбираем…' : 'Подобрать автомобиль'}</button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {answer && <p className="car-detail-description" role="status">{answer}</p>}
    </details>
  )
}
