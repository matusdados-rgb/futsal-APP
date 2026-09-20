import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';

export const clubs = pgTable('clubs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  logo: text('logo'),
  adminEmail: text('admin_email').notNull(),
  activeSeasonId: text('active_season_id'),
  activeEscaloes: jsonb('active_escaloes').notNull().default('[]'),
});

export const teams = pgTable('teams', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  escalao: text('escalao').notNull(),
  seasonId: text('season_id').notNull(),
});

export const seasons = pgTable('seasons', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  name: text('name').notNull(),
  isActive: boolean('is_active').notNull().default(false),
  monthlyFee: text('monthly_fee'),
  joia: text('joia'),
  anuidadeParticular: text('anuidade_particular'),
  anuidadeEmpresa: text('anuidade_empresa'),
});

export const transactions = pgTable('transactions', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  seasonId: text('season_id').notNull(),
  type: text('type').notNull(),
  category: text('category').notNull(),
  amount: text('amount').notNull(),
  date: text('date').notNull(),
  description: text('description'),
  paymentMethod: text('payment_method'),
  documentId: text('document_id'),
  referenceMonth: text('reference_month'),
  invoiceImageUrl: text('invoice_image_url'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const opponents = pgTable('opponents', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  name: text('name').notNull(),
  location: text('location'),
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
});

export const players = pgTable('players', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  seasonId: text('season_id').notNull(),
  category: text('category').notNull(),
  name: text('name').notNull(),
  gender: text('gender').notNull(),
  birthDate: text('birth_date').notNull(),
  phone: text('phone'),
  email: text('email'),
  guardianName: text('guardian_name'),
  guardianContact: text('guardian_contact'),
  fifaNumber: text('fifa_number'),
  afVianaNumber: text('af_viana_number'),
  position: text('position'),
  staffRole: text('staff_role'),
  preferredFoot: text('preferred_foot'),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const events = pgTable('events', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  seasonId: text('season_id').notNull(),
  type: text('type').notNull(),
  isHome: boolean('is_home'),
  date: text('date').notNull(),
  time: text('time').notNull(),
  venue: text('venue').notNull(),
  opponentId: text('opponent_id'),
  departureTime: text('departure_time'),
  meetingTime: text('meeting_time'),
  meetingPlace: text('meeting_place'),
  callUpIds: jsonb('call_up_ids'),
});

export const attendances = pgTable('attendances', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  seasonId: text('season_id').notNull(),
  eventId: text('event_id').notNull(),
  playerStatuses: jsonb('player_statuses').notNull().default('{}'),
  date: text('date').notNull(),
});

export const matchStats = pgTable('match_stats', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  seasonId: text('season_id').notNull(),
  eventId: text('event_id').notNull(),
  startingFiveIds: jsonb('starting_five_ids').notNull().default('[]'),
  events: jsonb('events').notNull().default('[]'),
  playerMinutes: jsonb('player_minutes'),
});

export const equipmentRecords = pgTable('equipment_records', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  playerId: text('player_id').notNull(),
  seasonId: text('season_id').notNull(),
  items: jsonb('items').notNull().default('{}'),
  preferredNumber: text('preferred_number'),
});

export const playerReports = pgTable('player_reports', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull(),
  teamId: text('team_id').notNull(),
  seasonId: text('season_id').notNull(),
  playerId: text('player_id').notNull(),
  date: text('date').notNull(),
  ratings: jsonb('ratings').notNull().default('{}'),
  notes: jsonb('notes').notNull().default('{}'),
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID if linked
  clubId: text('club_id'),
  teamIds: jsonb('team_ids'),
  name: text('name').notNull(),
  email: text('email').notNull(),
  password: text('password'), // Simple plain text password for this simple app
  role: text('role').notNull(),
  playerId: text('player_id'),
  isActive: boolean('is_active').notNull().default(true),
  escaloes: jsonb('escaloes'),
  createdAt: timestamp('created_at').defaultNow(),
});
