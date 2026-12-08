import { Link } from 'react-router'

const history = [
  [2022, 'Открыт первый демонстрационный зал CarShowroom в Минске.'],
  [2023, 'Появилась предварительная запись на тест-драйв.'],
  [2024, 'Каталог и оформление заявок стали доступны онлайн.'],
  [2025, 'Компания расширила партнёрскую сеть и программу обслуживания.'],
]

export function AboutPage() {
  return (
    <article className="showroom-page">
      <h1>О компании</h1>
      <p>CarShowroom — учебный автосалон для демонстрации каталога и работы с клиентами, заказами и продажами.</p>
      <h2>История автосалона</h2>
      <ol className="company-history">
        {history.map(([year, event]) => (
          <li key={year}><strong>{year}</strong> <span>{event}</span></li>
        ))}
      </ol>
      <h2>Принципы работы</h2>
      <p>Заранее сообщаем цену и условия покупки, проверяем автомобили перед продажей и сопровождаем клиента от выбора до получения машины.</p>
      <Link to="/contacts">Контакты автосалона</Link>
    </article>
  )
}

export function ContactsPage() {
  return (
    <article className="showroom-page">
      <h1>Контакты</h1>
      <p>Демонстрационные контакты CarShowroom из предыдущей лабораторной.</p>
      <address className="company-address">
        <dl className="page-facts">
          <dt>Адрес</dt><dd>г. Минск, проспект Независимости, 4</dd>
          <dt>Телефон</dt><dd><a href="tel:+375291234567">+375 (29) 123-45-67</a></dd>
          <dt>Электронная почта</dt><dd><a href="mailto:info@carshowroom.example">info@carshowroom.example</a></dd>
        </dl>
      </address>
      <h2>Часы работы</h2>
      <dl className="page-facts">
        <dt>Понедельник — пятница</dt><dd>09:00–20:00</dd>
        <dt>Суббота</dt><dd>10:00–18:00</dd>
      </dl>
    </article>
  )
}
