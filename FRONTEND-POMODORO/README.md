# Frontend Pomodoro

Aplicacion Angular para organizar sesiones de enfoque con temporizador Pomodoro, ambientes de concentracion, progreso y un chat de asistencia.

## Requisitos

- Node.js 20 o superior
- Backend Pomodoro ejecutandose en `http://localhost:3000` para usar el chat con API

## Instalacion y ejecucion

```bash
npm install
npm start
```

Abre `http://localhost:4200/`.

El chat `Focus AI` usa `POST /api/chat` del repositorio `BACKEND-POMODORO`. Si el backend no esta disponible, el frontend usa una respuesta local basica.

## Build

```bash
ng build
```
# Pomodoro

## Focus AI

El backend ya esta incluido en `backend/` y el frontend envia los mensajes a `http://localhost:3000/api/chat`. La API key no debe escribirse en `src/` ni en un archivo Angular, porque quedaria expuesta en el navegador.

Para configurarlo:

1. Duplica `backend/.env.example` y renombralo como `backend/.env`.
2. Abre `backend/.env` y reemplaza el valor de `OPENAI_API_KEY`.
3. Ejecuta `npm run server` en una terminal.

```env
OPENAI_API_KEY=pega_aqui_tu_api_key
```

Si no agregas la clave, el servidor funciona igualmente con respuestas locales de respaldo. El frontend tambien acepta respuestas con formato `{ "reply": "..." }`, `message` o `choices[0].message.content`.
