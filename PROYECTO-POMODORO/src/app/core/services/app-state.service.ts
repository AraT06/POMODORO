import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { WeatherCategory } from '../models/dashboard.models';
import { WEATHER_PRESETS } from '../data/weather-presets';

@Injectable({ providedIn: 'root' })
export class AppStateService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api';
  readonly weatherOptions = WEATHER_PRESETS;
  readonly weatherId = signal<WeatherCategory>('rain');
  readonly focusSessions = signal(0);
  readonly focusMinutes = signal(0);
  readonly muted = signal(false);
  readonly activeWeather = computed(() => this.weatherOptions.find((item) => item.id === this.weatherId()) ?? this.weatherOptions[0]);

  constructor() {
    const saved = localStorage.getItem('pomodoro-stats');
    if (saved) {
      try {
        const stats = JSON.parse(saved);
        this.focusSessions.set(Number(stats.sessions) || 0);
        this.focusMinutes.set(Number(stats.minutes) || 0);
      } catch {
        localStorage.removeItem('pomodoro-stats');
      }
    }
    void this.loadStats();
  }

  setWeather(id: WeatherCategory) {
    this.weatherId.set(id);
  }

  addSession(minutes: number) {
    this.focusSessions.update((value) => value + 1);
    this.focusMinutes.update((value) => value + minutes);
    this.persistLocalStats();
    void this.saveSession(minutes);
  }

  setMuted(value: boolean) {
    this.muted.set(value);
  }

  resetProgress() {
    this.focusSessions.set(0);
    this.focusMinutes.set(0);
    this.persistLocalStats();
    void firstValueFrom(this.http.delete(`${this.apiUrl}/stats`)).catch(() => undefined);
  }

  private async loadStats() {
    try {
      const stats = await firstValueFrom(this.http.get<{ sessions: number; minutes: number }>(`${this.apiUrl}/stats`));
      this.focusSessions.set(stats.sessions);
      this.focusMinutes.set(stats.minutes);
      this.persistLocalStats();
    } catch {}
  }

  private async saveSession(minutes: number) {
    try {
      const stats = await firstValueFrom(this.http.post<{ sessions: number; minutes: number }>(`${this.apiUrl}/sessions`, { minutes }));
      this.focusSessions.set(stats.sessions);
      this.focusMinutes.set(stats.minutes);
      this.persistLocalStats();
    } catch {}
  }

  private persistLocalStats() {
    localStorage.setItem('pomodoro-stats', JSON.stringify({ sessions: this.focusSessions(), minutes: this.focusMinutes() }));
  }
}
