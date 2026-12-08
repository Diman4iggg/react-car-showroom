export const fuels = {
  petrol: 'Бензин',
  diesel: 'Дизель',
  electric: 'Электро',
  hybrid: 'Гибрид',
}

export const money = new Intl.NumberFormat('ru-BY', { style: 'currency', currency: 'BYN' })

export async function carsRequest(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch('/api/cars' + path, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 204) return null
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Не удалось выполнить операцию.', { cause: response.status })
  }
  return data
}

export function describeCatalogError(error) {
  return error instanceof TypeError || error instanceof SyntaxError
    ? 'Не удалось получить ответ от сервера.'
    : error.message
}
