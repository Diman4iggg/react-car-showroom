import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import Catalog from './Catalog.jsx'
import CarDetails from './pages/CarDetails.jsx'
import { AboutPage, ContactsPage } from './pages/CompanyPages.jsx'
import './App.css'
import './Pages.css'

async function request(path, body, signal) {
  const options = { signal }
  if (body !== undefined) {
    options.method = 'POST'
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  const response = await fetch('/api/auth/' + path, options)
  if (response.status === 204) return null
  if (path === 'me' && response.status === 401) return { user: null }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error)
  return data
}

let googleScript

function loadGoogleScript() {
  if (!googleScript) {
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = () => resolve(window.google.accounts.id)
      script.onerror = () => reject(new Error('Не удалось загрузить вход через Google.'))
      document.head.append(script)
    })
  }
  return googleScript
}

function GoogleButton({ clientId, onSignIn, onError }) {
  const container = useRef(null)

  useEffect(() => {
    let active = true
    const element = container.current
    loadGoogleScript().then((google) => {
      if (!active) return
      google.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active) onSignIn('google', { credential })
        },
      })
      google.renderButton(element, { theme: 'outline', size: 'large' })
    }).catch((error) => {
      if (active) onError(error.message)
    })

    return () => {
      active = false
      element.replaceChildren()
    }
  }, [clientId, onSignIn, onError])

  return <div ref={container} className="google-login" />
}

function App() {
  const { pathname } = useLocation()
  const [user, setUser] = useState(null)
  const [googleClientId, setGoogleClientId] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const flight = useRef(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      request('me', undefined, controller.signal),
      request('config', undefined, controller.signal),
    ]).then(([session, config]) => {
      setUser(session.user)
      setGoogleClientId(config.googleClientId)
    }).catch((error) => {
      if (error.name !== 'AbortError') setError('Не удалось связаться с сервером.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const submit = useCallback(async (action, body) => {
    if (flight.current) return
    flight.current = true
    setBusy(true)
    setError('')
    try {
      const result = await request(action, body)
      setUser(result?.user ?? null)
      setRegistering(false)
    } catch (error) {
      setError(error instanceof TypeError || error instanceof SyntaxError
        ? 'Не удалось связаться с сервером.'
        : error.message)
    } finally {
      flight.current = false
      setBusy(false)
    }
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    submit(registering ? 'register' : 'login', {
      login: fields.get('login'),
      password: fields.get('password'),
    })
  }

  return (
    <>
      <header className="site-header">
        <Link className="site-brand" to="/cars">CarShowroom</Link>
        <nav className="site-nav" aria-label="Основная навигация">
          <NavLink to="/cars">Каталог</NavLink>
          <NavLink to="/about">О компании</NavLink>
          <NavLink to="/contacts">Контакты</NavLink>
        </nav>
      </header>
      <div className="showroom">
        <aside className="account" aria-label="Аккаунт">
          {loading ? <p role="status">Проверяем вход…</p> : user ? (
            <section>
              <h2>Личный кабинет</h2>
              <p>Вы вошли как <strong>{user.name}</strong>.</p>
              <button type="button" disabled={busy} onClick={() => submit('logout', {})}>
                Выйти
              </button>
            </section>
          ) : (
            <section>
              <h2>{registering ? 'Регистрация' : 'Вход'}</h2>
              <form onSubmit={handleSubmit}>
                <label>
                  Логин
                  <input name="login" autoComplete="username" required maxLength={32}
                    minLength={registering ? 3 : undefined}
                    pattern={registering ? '[A-Za-z0-9][A-Za-z0-9_.\\-]{2,31}' : undefined} />
                </label>
                <label>
                  Пароль
                  <input name="password" type="password" required maxLength={128}
                    minLength={registering ? 12 : undefined}
                    autoComplete={registering ? 'new-password' : 'current-password'} />
                </label>
                {registering && <p className="account-hint">Логин из 3–32 символов, пароль от 12 символов.</p>}
                <button type="submit" disabled={busy}>{registering ? 'Создать аккаунт' : 'Войти'}</button>
              </form>
              <button className="switch-mode" type="button" disabled={busy} onClick={() => {
                setRegistering(!registering)
                setError('')
              }}>
                {registering ? 'У меня есть аккаунт' : 'Зарегистрироваться'}
              </button>
              {googleClientId && <GoogleButton clientId={googleClientId} onSignIn={submit} onError={setError} />}
            </section>
          )}
          {error && <p className="account-error" role="alert">{error}</p>}
        </aside>
        <main className="showroom-main">
          <Routes>
            <Route path="/" element={<Navigate to="/cars" replace />} />
            <Route path="/cars" element={<Catalog key={user?.id ?? 'guest'} canEdit={Boolean(user)} />} />
            <Route path="/cars/:id" element={<CarDetails canBook={Boolean(user)} />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="*" element={
              <article className="showroom-page">
                <h1>Страница не найдена</h1>
                <Link to="/cars">Вернуться в каталог</Link>
              </article>
            } />
          </Routes>
        </main>
      </div>
    </>
  )
}

export default App
