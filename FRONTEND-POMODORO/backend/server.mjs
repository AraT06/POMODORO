import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';

const loadEnv = () => {
  const path = new URL('./.env', import.meta.url);
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
};

loadEnv();
const port = Number(process.env.PORT || 3000);
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const systemPrompt = 'Eres Focus, un coach de productividad en español. Responde breve, claro y práctico. Ayuda con Pomodoro, planificación, descansos y concentración. Usa el contexto de sesiones del usuario cuando exista.';

const send = (response, status, data) => {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': 'http://localhost:4200',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  });
  response.end(JSON.stringify(data));
};

const localReply = (message) => {
  const text = message.toLowerCase();
  if (text.includes('descanso')) return 'Haz 5 minutos de descanso después de cada bloque de 25 minutos y una pausa larga después de cuatro bloques.';
  if (text.includes('progreso')) return 'Revisa tus sesiones y minutos en la sección Progreso. Cada bloque completado hace crecer tu árbol.';
  return 'Convierte tu tarea en un siguiente paso concreto y trabaja en él durante 25 minutos sin cambiar de contexto.';
};

const askAI = async ({ message, history = [], context = {} }) => {
  if (!process.env.OPENAI_API_KEY) return localReply(message);
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8),
    { role: 'user', content: `${message}\n\nContexto: ${JSON.stringify(context)}` }
  ];
  const result = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 220 })
  });
  if (!result.ok) throw new Error(`AI provider returned ${result.status}`);
  const data = await result.json();
  return data.choices?.[0]?.message?.content?.trim() || localReply(message);
};

const server = createServer(async (request, response) => {
  if (request.method === 'OPTIONS') return send(response, 204, {});
  if (request.method !== 'POST' || request.url !== '/api/chat') return send(response, 404, { error: 'Ruta no encontrada' });
  try {
    let body = '';
    for await (const chunk of request) body += chunk;
    const payload = JSON.parse(body || '{}');
    if (!payload.message?.trim()) return send(response, 400, { error: 'El mensaje es obligatorio' });
    return send(response, 200, { reply: await askAI(payload) });
  } catch (error) {
    console.error(error.message);
    return send(response, 200, { reply: 'No pude consultar la IA ahora. ' + localReply('ayuda') });
  }
});

server.listen(port, () => console.log(`Focus API escuchando en http://localhost:${port}`));
