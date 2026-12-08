# Автосалон

React + Express + MongoDB.

## Локальный запуск

Нужны Node.js 24 LTS и MongoDB на `127.0.0.1:27017`. Запустите сервер и клиент в отдельных терминалах.

```powershell
cd server
npm.cmd ci
npm.cmd start
```

```powershell
cd client
npm.cmd ci
npm.cmd run dev
```

Откройте адрес из вывода Vite, обычно `http://localhost:5173`. На этой странице доступны регистрация, вход и выход. Для входа по паролю регистрация создаёт локальный аккаунт с выбранным логином.

## Вход через Google

В Google Auth Platform создайте OAuth Client ID типа **Web application**. В **Authorized JavaScript origins** добавьте `http://localhost` и адрес с портом из вывода Vite (например, `http://localhost:5174`). Для этой кнопки используется JavaScript callback, поэтому настройка redirect URI не нужна.

Создайте `server/.env` по примеру `server/.env.example`. Укажите публичный Client ID в `GOOGLE_CLIENT_ID` и перезапустите сервер. При локальном запуске через Vite параметр `APP_ORIGIN` можно оставить пустым. Для развёрнутого сайта укажите его адрес в `APP_ORIGIN` и в настройках Google. Client Secret для этой интеграции не требуется.

## AI-консультант

Консультант использует модель `@cf/meta/llama-3.1-8b-instruct` в Cloudflare Workers AI. Для учебного запуска выберите тариф Workers Free. В [панели Cloudflare](https://dash.cloudflare.com/) откройте Workers AI и создайте API-токен по шаблону Workers AI. Добавьте идентификатор аккаунта и токен в существующий `server/.env`:

```dotenv
CLOUDFLARE_ACCOUNT_ID=идентификатор_аккаунта
CLOUDFLARE_API_TOKEN=токен
```

Перезапустите Express. После входа в аккаунт откройте «AI-консультант» в каталоге.
