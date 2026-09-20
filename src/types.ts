export type Position = 'Guarda-redes' | 'Fixo' | 'Ala' | 'Pivot' | 'Universal';
export type StaffRole = 'Treinador' | 'Delegado' | 'Fisioterapeuta' | 'Treinador Adjunto' | 'Treinador Estagiário' | 'Treinador de Guarda-redes' | 'Diretor';
export type PreferredFoot = 'Esquerdo' | 'Direito' | 'Ambos';
export type MemberCategory = 'Jogador' | 'Staff';
export type EventType = 'Jogo' | 'Treino';

export type Escalao = 'Petizes' | 'Traquinas' | 'Benjamins' | 'Infantis' | 'Iniciados' | 'Juvenis' | 'Juniores' | 'Seniores' | 'Veteranos' | 'Juvenis Femininos' | 'Juniores Femininos' | 'Seniores Femininos';

export interface Club {
  id: string;
  name: string;
  logo?: string; // base64 or URL
  adminEmail: string;
  activeSeasonId: string;
  activeEscaloes: Escalao[];
}

export interface Team {
  id: string;
  clubId: string;
  escalao: Escalao;
  seasonId: string;
}

export interface Season {
  id: string;
  clubId: string;
  name: string; // e.g., "2025/2026"
  isActive: boolean;
  monthlyFee?: string;
  joia?: string;
  anuidadeParticular?: string;
  anuidadeEmpresa?: string;
}

export interface Opponent {
  id: string;
  clubId: string;
  teamId: string;
  name: string;
  location?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
}

export type Gender = 'Masculino' | 'Feminino';

export interface Player {
  id: string;
  clubId: string;
  teamId: string;
  teamIds?: string[];
  baseEscalao?: Escalao;
  seasonId: string;
  category: MemberCategory;
  name: string;
  gender: Gender;
  birthDate: string; // ISO string
  phone: string;
  email: string;
  guardianName?: string;
  guardianContact?: string;
  fifaNumber?: string;
  afVianaNumber?: string;
  position?: Position;
  staffRole?: StaffRole;
  preferredFoot?: PreferredFoot;
  isActive: boolean;
  updatedAt?: string; // ISO string
}

export interface Event {
  id: string;
  clubId: string;
  teamId: string;
  seasonId: string;
  type: EventType;
  isHome?: boolean;
  date: string; // ISO string
  time: string;
  venue: string;
  opponentId?: string;
  departureTime?: string;
  meetingTime?: string;
  meetingPlace?: string;
  callUpIds?: string[]; // IDs of players called up
  googleCalendarEventId?: string;
}

export type AttendanceStatus = 'Presente' | 'Falta Não Justificada' | 'Falta Justificada' | 'Atrasado';

export interface Attendance {
  id: string;
  clubId: string;
  teamId: string;
  seasonId: string;
  eventId: string;
  playerStatuses: { [playerId: string]: AttendanceStatus };
  date: string;
}

export interface MatchEvent {
  minute: number;
  type: 'golo' | 'assistência' | 'remate' | 'desarme' | 'falta_feita' | 'falta_sofrida' | 'defesa' | 'amarelo' | 'vermelho';
  playerId?: string;
}

export type Role = 'Treinador' | 'Coordenador' | 'Jogador' | 'Diretor' | 'Presidente' | 'Delegado';

export interface PermissionSet {
  view: boolean;
  edit: boolean;
  delete: boolean;
}

export interface AppPermissions {
  [role: string]: {
    [tabId: string]: PermissionSet;
  };
}

export interface User {
  id: string;
  clubId?: string; // Optional if global admin, but usually tied to a club
  teamIds?: string[]; // Teams this user can manage
  name: string;
  email: string;
  password?: string; // In a real app, this would be handled by a backend
  role: Role;
  playerId?: string; // Linked player ID for 'Jogador' role
  isActive: boolean;
  escaloes?: Escalao[];
}

export interface MatchStats {
  id: string;
  clubId: string;
  teamId: string;
  seasonId: string;
  eventId: string;
  startingFiveIds: string[];
  events: MatchEvent[];
  playerMinutes?: { [playerId: string]: number };
}

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  secure: boolean;
  fromName: string;
  fromEmail: string;
}

export type ClothingSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface EquipmentItem {
  size: ClothingSize;
  delivered: boolean;
  deliveryDate?: string;
}

export interface EquipmentRecord {
  id: string;
  clubId: string;
  teamId: string;
  playerId: string;
  seasonId: string;
  items: {
    polo: EquipmentItem;
    shorts: EquipmentItem;
    tracksuit: EquipmentItem;
    hoodie: EquipmentItem;
    jacket: EquipmentItem;
    socks: EquipmentItem;
    bag: EquipmentItem;
    matchShorts: EquipmentItem;
    matchJersey: EquipmentItem;
    trainingShorts: EquipmentItem;
    trainingJersey: EquipmentItem;
  };
  preferredNumber: string;
}

export interface PlayerReport {
  id: string;
  clubId: string;
  teamId: string;
  seasonId: string;
  playerId: string;
  date: string;
  ratings: {
    strength: number;
    balanceCoordination: number;
    speedAgility: number;
    offensive1v1: number;
    defensive1v1: number;
    laterality: number;
    creativity: number;
    gameReading: number;
    ballRelationship: number;
    teammateRelationship: number;
  };
  notes: {
    toImprove: string;
    positiveAspects: string;
    psychologicalAspects: string;
    spaceMastery: string;
  };
  updatedAt: string;
}
export interface Transaction {
  id: string;
  clubId: string;
  seasonId: string;
  type: string;
  category: string;
  amount: string;
  date: string;
  description?: string;
  paymentMethod?: string;
  documentId?: string;
  referenceMonth?: string;
  invoiceImageUrl?: string;
}
