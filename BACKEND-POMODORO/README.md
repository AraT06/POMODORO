# Backend Pomodoro

API mínima para conectar el frontend Angular de Pomodoro con un asistente de productividad. Usa SQLite para guardar las estadísticas.

## Instalación

```bash
npm install
```

## Configuración

Copia `.env.example` a `.env` (o edita el `.env` ya incluido) y pega tu API key de Claude en `ANTHROPIC_API_KEY`:

```bash
PORT=3000
ANTHROPIC_API_KEY=tu_api_key_de_claude
ANTHROPIC_MODEL=claude-opus-5
```

Si `ANTHROPIC_API_KEY` queda vacío, el chatbot sigue funcionando con respuestas locales predefinidas (sin IA). Reinicia el servidor (`npm run dev` / `npm start`) después de editar `.env` para que tome el cambio.

## Ejecución

```bash
npm start
```

El servidor queda disponible en `http://localhost:3000`.

## Endpoints

- `GET /api/health`: comprueba que el backend está activo.
- `GET /api/stats`: devuelve las sesiones y minutos guardados.
- `POST /api/sessions`: recibe `{ "minutes": 25 }` y guarda una sesión.
- `DELETE /api/stats`: reinicia las estadísticas.
- `POST /api/chat`: recibe `{ "message": "...", "context": { "sessions": 0, "minutes": 0 } }` y devuelve `{ "reply": "..." }`.

La base de datos se crea automáticamente en `pomodoro.sqlite` al iniciar el backend. Es un archivo SQLite local, sin usuario, contraseña ni servidor adicional.
