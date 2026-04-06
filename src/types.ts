export type Position = 'Guarda-redes' | 'Fixo' | 'Ala' | 'Pivot' | 'Universal';
export type PreferredFoot = 'Esquerdo' | 'Direito' | 'Ambos';
export type EventType = 'Jogo' | 'Treino';

export interface Season {
  id: string;
  name: string; // e.g., "2025/2026"
  isActive: boolean;
}

export interface Opponent {
  id: string;
  name: string;
  location?: string;
  contactPerson?: string;
  phone?: string;
}

export interface Player {
  id: string;
  seasonId: string;
  name: string;
  birthDate: string; // ISO string
  phone: string;
  email: string;
  position: Position;
  preferredFoot: PreferredFoot;
}

export interface Event {
  id: string;
  seasonId: string;
  type: EventType;
  date: string; // ISO string
  time: string;
  venue: string;
  opponentId?: string;
  departureTime?: string;
  meetingTime?: string;
  meetingPlace?: string;
  callUpIds?: string[]; // IDs of players called up
}

export interface Attendance {
  id: string;
  seasonId: string;
  eventId: string;
  playerIds: string[]; // IDs of players present
  date: string;
}

export interface MatchEvent {
  minute: number;
  type: 'golo' | 'remate' | 'desarme' | 'falta_feita' | 'falta_sofrida';
  playerId?: string;
}

export type Role = 'Treinador' | 'Coordenador';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // In a real app, this would be handled by a backend
  role: Role;
}

export interface MatchStats {
  id: string;
  seasonId: string;
  eventId: string;
  startingFiveIds: string[];
  events: MatchEvent[];
}
