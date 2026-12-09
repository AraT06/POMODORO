const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const Anthropic = require('@anthropic-ai/sdk');

function loadEnv() {
  const envFile = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envFile)) {
    return;
  }
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

loadEnv();

const app = express();
const port = Number(process.env.PORT) || 3000;
const anthropicModel = process.env.ANTHROPIC_MODEL || 'claude-opus-5';
const anthropic = process.env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) : null;
const databaseFile = path.join(__dirname, '..', 'pomodoro.sqlite');
const database = new DatabaseSync(databaseFile);

database.exec(`
  CREATE TABLE IF NOT EXISTS stats (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    sessions INTEGER NOT NULL DEFAULT 0,
    minutes INTEGER NOT NULL DEFAULT 0
  );
  INSERT OR IGNORE INTO stats (id, sessions, minutes) VALUES (1, 0, 0);
`);

function readStats() {
  return database.prepare('SELECT sessions, minutes FROM stats WHERE id = 1').get();
}

function writeStats(stats) {
  database.prepare('UPDATE stats SET sessions = ?, minutes = ? WHERE id = 1').run(stats.sessions, stats.minutes);
}

app.use(cors());
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, service: 'backend-pomodoro' });
});

app.get('/api/stats', (_request, response) => {
  response.json(readStats());
});

app.post('/api/sessions', (request, response) => {
  const minutes = Number(request.body?.minutes);
  if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 240) {
    return response.status(400).json({ error: 'minutes debe ser un número entre 1 y 240' });
  }
  const stats = readStats();
  const updated = { sessions: stats.sessions + 1, minutes: stats.minutes + Math.round(minutes) };
  writeStats(updated);
  return response.status(201).json(updated);
});

app.delete('/api/stats', (_request, response) => {
  const stats = { sessions: 0, minutes: 0 };
  writeStats(stats);
  response.json(stats);
});

function buildAssistantReply(message, context = {}) {
  const text = String(message || '').trim().toLowerCase();
  const sessions = Number(context.sessions) || 0;
  const minutes = Number(context.minutes) || 0;

  if (!text) {
    return 'Escribe una pregunta sobre tu sesión Pomodoro, tus descansos o tu progreso.';
  }
  if (text.includes('hola') || text.includes('buenas')) {
    return 'Hola. Soy Focus, tu asistente de Pomodoro. Puedo ayudarte a organizar tu siguiente sesión.';
  }
  if (text.includes('descanso') || text.includes('break')) {
    return 'Después de 25 minutos de enfoque, toma 5 minutos de descanso. Después de cuatro sesiones, haz una pausa larga de 15 a 30 minutos.';
  }
  if (text.includes('concentr') || text.includes('enfoc')) {
    return 'Elige una sola tarea, silencia las notificaciones y define un resultado pequeño para estos 25 minutos.';
  }
  if (text.includes('progreso') || text.includes('estad')) {
    return `Llevas ${sessions} sesión${sessions === 1 ? '' : 'es'} y ${minutes} minutos de enfoque. Cada bloque cuenta.`;
  }
  if (text.includes('tiempo') || text.includes('pomodoro')) {
    return 'Un Pomodoro estándar dura 25 minutos de enfoque y 5 minutos de descanso. Empieza por la tarea más importante.';
  }
  return 'Te recomiendo dividir esa tarea en un bloque de 25 minutos. Cuando termine, revisa lo logrado y decide si necesitas otro bloque.';
}

const SYSTEM_PROMPT = 'Eres Focus, un asistente de productividad y técnica Pomodoro en español. Responde breve, claro y práctico. Usa el contexto de sesiones del usuario cuando exista. Responde en texto plano, sin markdown (sin **, sin #, sin listas con guiones ni bloques de código), porque tu respuesta se muestra tal cual en una burbuja de chat.';

async function askClaude(message, history = [], context = {}) {
  const result = await anthropic.messages.create({
    model: anthropicModel,
    max_tokens: 400,
    system: SYSTEM_PROMPT,
    messages: [
      ...history.slice(-8).map((item) => ({ role: item.role, content: item.content })),
      { role: 'user', content: `${message}\n\nContexto: ${JSON.stringify(context)}` }
    ]
  });
  const textBlock = result.content.find((block) => block.type === 'text');
  return textBlock?.text?.trim() || buildAssistantReply(message, context);
}

app.post('/api/chat', async (request, response) => {
  const { message, history, context } = request.body || {};
  if (typeof message !== 'string') {
    return response.status(400).json({ error: 'message debe ser un texto' });
  }
  if (!anthropic) {
    return response.json({ reply: buildAssistantReply(message, context) });
  }
  try {
    return response.json({ reply: await askClaude(message, history, context) });
  } catch (error) {
    console.error('Error al consultar Claude:', error.message);
    return response.json({ reply: buildAssistantReply(message, context) });
  }
});

app.listen(port, () => {
  console.log(`Backend Pomodoro escuchando en http://localhost:${port}`);
});
