import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppStateService } from './app-state.service';

interface ChatResponse {
  reply?: string;
  message?: string;
  choices?: Array<{ message?: { content?: string } }>;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly state = inject(AppStateService);

  async ask(message: string, history: Array<{ role: 'user' | 'assistant'; content: string }> = []): Promise<string> {
    try {
      const response = await firstValueFrom(
        this.http.post<ChatResponse>('http://localhost:3000/api/chat', {
          message,
          history,
          context: {
            sessions: this.state.focusSessions(),
            minutes: this.state.focusMinutes(),
            language: 'es',
            assistant: 'Focus, coach de productividad y Pomodoro'
          }
        })
      );
      return response.reply ?? response.message ?? response.choices?.[0]?.message?.content ?? this.localReply(message);
    } catch {
      return 'No pude conectar con Focus AI. Mientras tanto: ' + this.localReply(message);
    }
  }

  private localReply(message: string): string {
    const text = message.toLowerCase();
    if (text.includes('descanso')) {
      return 'Toma 5 minutos después de cada bloque de 25 minutos. Después de cuatro bloques, haz una pausa larga.';
    }
    if (text.includes('progreso')) {
      return `Llevas ${this.state.focusSessions()} sesiones y ${this.state.focusMinutes()} minutos de enfoque.`;
    }
    if (text.includes('concentr') || text.includes('distra')) {
      return 'Prueba esto ahora: silencia notificaciones, elige una sola tarea y trabaja solo hasta que termine el temporizador.';
    }
    if (text.includes('plan') || text.includes('organ')) {
      return 'Define un resultado pequeño, divídelo en pasos de 25 minutos y deja una pausa de 5 minutos entre bloques.';
    }
    if (text.includes('hola') || text.includes('ayuda')) {
      return 'Puedo ayudarte con enfoque, descansos, planificación y tu progreso. ¿Qué quieres resolver primero?';
    }
    return 'Divide tu tarea en un bloque de 25 minutos, elimina distracciones y empieza por el siguiente paso concreto.';
  }
}
