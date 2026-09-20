import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Mail,
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  ShieldCheck,
  Sparkles,
  Inbox,
  Clock,
  MapPin,
  Users,
  CheckSquare,
} from 'lucide-react';
import { Event, Player, Team, Season, Club, Opponent } from '../types';
import {
  auth,
  initAuth,
  googleSignIn,
  logout,
  getAccessToken,
  testFirestoreConnection,
  GoogleCalendarService,
  GmailService,
  GoogleCalendarEvent,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { GoogleTasksManager } from './GoogleTasksManager';
import { doc, setDoc, collection } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';

interface GoogleWorkspaceHubProps {
  events: Event[];
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  players: Player[];
  opponents: Opponent[];
  club: Club | null;
  season: Season | null;
  t: any;
}

export const GoogleWorkspaceHub: React.FC<GoogleWorkspaceHubProps> = ({
  events,
  setEvents,
  players,
  opponents,
  club,
  season,
  t,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'calendar' | 'gmail' | 'tasks' | 'firestore'>('calendar');
  const [googleUser, setGoogleUser] = useState<any>(auth.currentUser);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState<boolean | null>(null);

  // Calendar State
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [calendarFilter, setCalendarFilter] = useState<'all' | 'synced'>('all');
  const [confirmSyncAll, setConfirmSyncAll] = useState(false);
  const [calendarActionSuccess, setCalendarActionSuccess] = useState<string | null>(null);

  // Gmail State
  const [gmailRecipientType, setGmailRecipientType] = useState<'all_players' | 'custom'>('all_players');
  const [gmailRecipients, setGmailRecipients] = useState<string[]>([]);
  const [customEmailInput, setCustomEmailInput] = useState('');
  const [gmailSubject, setGmailSubject] = useState('[Futsal Manager] Comunicado Oficial');
  const [gmailBody, setGmailBody] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [confirmSendEmail, setConfirmSendEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [recentGmailMessages, setRecentGmailMessages] = useState<any[]>([]);
  const [isLoadingGmail, setIsLoadingGmail] = useState(false);

  // Firestore Sync State
  const [isBackingUpFirestore, setIsBackingUpFirestore] = useState(false);
  const [firestoreSyncSuccess, setFirestoreSyncSuccess] = useState<string | null>(null);

  // Init Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        if (user) {
          loadGoogleCalendarEvents();
          loadRecentGmail();
        }
      },
      () => {
        setGoogleUser(null);
        setCalendarEvents([]);
      }
    );

    // Test Firestore connection on mount
    testFirestoreConnection().then((connected) => {
      setFirestoreConnected(connected);
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Update recipients when recipient type changes
  useEffect(() => {
    if (gmailRecipientType === 'all_players') {
      const valid = players
        .map((p) => p.email?.trim())
        .filter((e): e is string => Boolean(e && e.includes('@')));
      setGmailRecipients(Array.from(new Set(valid)));
    }
  }, [gmailRecipientType, players]);

  const handleSignIn = async () => {
    setIsAuthLoading(true);
    try {
      const res = await googleSignIn();
      if (res?.user) {
        setGoogleUser(res.user);
        await loadGoogleCalendarEvents();
        await loadRecentGmail();
      }
    } catch (err: any) {
      console.error('Falha ao autenticar Google:', err);
      alert(err.message || 'Erro ao iniciar sessão no Google.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setCalendarEvents([]);
    setRecentGmailMessages([]);
  };

  // ==========================================
  // GOOGLE CALENDAR LOGIC
  // ==========================================
  const loadGoogleCalendarEvents = async () => {
    try {
      const eventsList = await GoogleCalendarService.listEvents();
      setCalendarEvents(eventsList);
    } catch (err: any) {
      console.warn('Não foi possível carregar eventos do Google Calendar:', err);
    }
  };

  const handleSyncEventToGoogle = async (event: Event) => {
    try {
      setIsSyncingCalendar(true);
      const opponent = opponents.find((o) => o.id === event.opponentId);
      const summary = `[Futsal] ${event.type}: ${opponent ? `vs ${opponent.name}` : (event.venue || 'Jogo/Treino')}`;
      
      // Calculate start and end ISO
      const startDateTime = new Date(`${event.date}T${event.time}:00`).toISOString();
      const endDate = new Date(`${event.date}T${event.time}:00`);
      endDate.setHours(endDate.getHours() + 2); // 2 hours duration
      const endDateTime = endDate.toISOString();

      const calEventData: GoogleCalendarEvent = {
        summary,
        description: `Evento da época ${season?.name || 'Atual'}.\nLocal: ${event.venue}\n${
          event.meetingTime ? `Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''
        }`,
        location: event.venue,
        start: { dateTime: startDateTime },
        end: { dateTime: endDateTime },
      };

      let createdEvent: GoogleCalendarEvent;
      if (event.googleCalendarEventId) {
        createdEvent = await GoogleCalendarService.updateEvent(event.googleCalendarEventId, calEventData);
      } else {
        createdEvent = await GoogleCalendarService.createEvent(calEventData);
      }

      // Update event in local state with googleCalendarEventId
      setEvents((prev) =>
        prev.map((e) => (e.id === event.id ? { ...e, googleCalendarEventId: createdEvent.id } : e))
      );

      setCalendarActionSuccess(`Evento "${summary}" sincronizado com sucesso no Google Calendar!`);
      await loadGoogleCalendarEvents();
      setTimeout(() => setCalendarActionSuccess(null), 4000);
    } catch (err: any) {
      alert(`Erro ao sincronizar evento: ${err.message}`);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  const handleSyncAllUpcomingEvents = async () => {
    setIsSyncingCalendar(true);
    setConfirmSyncAll(false);
    let count = 0;

    try {
      for (const event of events) {
        const opponent = opponents.find((o) => o.id === event.opponentId);
        const summary = `[Futsal] ${event.type}: ${opponent ? `vs ${opponent.name}` : event.venue}`;
        const startDateTime = new Date(`${event.date}T${event.time}:00`).toISOString();
        const endDate = new Date(`${event.date}T${event.time}:00`);
        endDate.setHours(endDate.getHours() + 2);

        const calData: GoogleCalendarEvent = {
          summary,
          description: `Agenda Futsal Manager.\nLocal: ${event.venue}`,
          location: event.venue,
          start: { dateTime: startDateTime },
          end: { dateTime: endDate.toISOString() },
        };

        if (event.googleCalendarEventId) {
          await GoogleCalendarService.updateEvent(event.googleCalendarEventId, calData);
        } else {
          const res = await GoogleCalendarService.createEvent(calData);
          setEvents((prev) =>
            prev.map((e) => (e.id === event.id ? { ...e, googleCalendarEventId: res.id } : e))
          );
        }
        count++;
      }

      setCalendarActionSuccess(`${count} eventos sincronizados no seu Google Calendar!`);
      await loadGoogleCalendarEvents();
      setTimeout(() => setCalendarActionSuccess(null), 4000);
    } catch (err: any) {
      alert(`Erro na sincronização em lote: ${err.message}`);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  // ==========================================
  // GMAIL LOGIC
  // ==========================================
  const loadRecentGmail = async () => {
    setIsLoadingGmail(true);
    try {
      const msgs = await GmailService.listRecentMessages(6);
      setRecentGmailMessages(msgs);
    } catch (err) {
      console.warn('Erro ao carregar mensagens Gmail:', err);
    } finally {
      setIsLoadingGmail(false);
    }
  };

  const handleSendGmailDirect = async () => {
    if (gmailRecipients.length === 0) {
      alert('Adicione pelo menos um destinatário para enviar o email.');
      return;
    }
    if (!gmailSubject.trim() || !gmailBody.trim()) {
      alert('Preencha o assunto e a mensagem antes de enviar.');
      return;
    }

    setIsSendingEmail(true);
    setEmailStatus(null);
    setConfirmSendEmail(false);

    try {
      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #1e293b;">
          <div style="border-bottom: 2px solid #ef4444; padding-bottom: 12px; margin-bottom: 20px;">
            <h2 style="color: #dc2626; margin: 0; font-size: 20px;">${club?.name || 'Futsal Clube'}</h2>
            <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">Comunicado Oficial da Equipa Técnica</p>
          </div>
          <div style="font-size: 15px; line-height: 1.6; color: #334155; margin-bottom: 24px;">
            ${gmailBody.replace(/\n/g, '<br/>')}
          </div>
          <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8; text-align: center;">
            <p style="margin: 0;">Enviado via Futsal Manager com Google Workspace Integration</p>
          </div>
        </div>
      `;

      await GmailService.sendEmail({
        to: gmailRecipients,
        subject: gmailSubject,
        bodyText: gmailBody,
        htmlBody,
      });

      setEmailStatus({
        type: 'success',
        message: `Email enviado com sucesso para ${gmailRecipients.length} destinatário(s) via Gmail!`,
      });
      setGmailBody('');
      await loadRecentGmail();
    } catch (err: any) {
      setEmailStatus({
        type: 'error',
        message: err.message || 'Erro ao enviar mensagem pelo Gmail.',
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  // ==========================================
  // FIRESTORE CLOUD PERSISTENCE LOGIC
  // ==========================================
  const handleBackupToFirestore = async () => {
    setIsBackingUpFirestore(true);
    setFirestoreSyncSuccess(null);

    try {
      const clubId = club?.id || 'default_club';
      const cRef = doc(db, 'clubs', clubId);

      // Save Club
      await setDoc(
        cRef,
        {
          id: clubId,
          name: club?.name || 'Meu Clube de Futsal',
          primaryColor: '#4f46e5',
          secondaryColor: '#ffffff',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      // Save active players in subcollection /clubs/{clubId}/players
      let pCount = 0;
      for (const p of players.slice(0, 30)) {
        const pRef = doc(db, 'clubs', clubId, 'players', p.id);
        await setDoc(
          pRef,
          {
            id: p.id,
            clubId,
            seasonId: p.seasonId || season?.id || 'default_season',
            name: p.name,
            category: p.category || 'Jogador',
            position: p.position || 'Universal',
            email: p.email || '',
            phone: p.phone || '',
            isActive: p.isActive ?? true,
          },
          { merge: true }
        );
        pCount++;
      }

      // Save upcoming events in subcollection /clubs/{clubId}/events
      let eCount = 0;
      for (const ev of events.slice(0, 30)) {
        const evRef = doc(db, 'clubs', clubId, 'events', ev.id);
        await setDoc(
          evRef,
          {
            id: ev.id,
            clubId,
            seasonId: ev.seasonId || season?.id || 'default_season',
            type: ev.type,
            date: ev.date,
            time: ev.time,
            venue: ev.venue,
            googleCalendarEventId: ev.googleCalendarEventId || '',
          },
          { merge: true }
        );
        eCount++;
      }

      setFirestoreSyncSuccess(
        `Salvaguarda concluída na Firestore! Sincronizados 1 Clube, ${pCount} Atletas e ${eCount} Eventos de Agenda na Cloud.`
      );
      setFirestoreConnected(true);
      setTimeout(() => setFirestoreSyncSuccess(null), 5000);
    } catch (err: any) {
      console.error('Erro na sincronização Firestore:', err);
      try {
        handleFirestoreError(err, OperationType.WRITE, 'clubs');
      } catch (e: any) {
        alert(`Erro na base de dados Firestore: ${e.message}`);
      }
    } finally {
      setIsBackingUpFirestore(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Google Workspace & Firebase Status */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-red-500 to-amber-400 p-0.5 shadow-md flex items-center justify-center">
            <div className="w-full h-full bg-white rounded-2xl flex items-center justify-center">
              <div className="flex items-center -space-x-1.5">
                <Calendar className="w-5 h-5 text-blue-600" />
                <Mail className="w-5 h-5 text-red-500" />
                <CheckSquare className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900">Google Workspace & Firebase</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                Ativo
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Integração oficial com Google Calendar, Gmail, Google Tasks e persistência em Cloud Firestore.
            </p>
          </div>
        </div>

        {/* Google Authentication Box */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {googleUser ? (
            <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                {googleUser.photoURL ? (
                  <img
                    src={googleUser.photoURL}
                    alt={googleUser.displayName || 'Google'}
                    className="w-full h-full rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  (googleUser.displayName || googleUser.email || 'G').charAt(0).toUpperCase()
                )}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {googleUser.displayName || 'Conta Google'}
                </p>
                <p className="text-[10px] text-slate-400 leading-tight">{googleUser.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="text-[11px] text-rose-600 hover:text-rose-700 font-bold ml-2 underline cursor-pointer"
              >
                Terminar
              </button>
            </div>
          ) : (
            /* Standard official GSI button compliant with workspace-integration skill */
            <button
              onClick={handleSignIn}
              disabled={isAuthLoading}
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs flex items-center gap-3 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 48 48">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isAuthLoading ? 'A Conectar...' : 'Ligar Conta Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs Selector */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('calendar')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeSubTab === 'calendar'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Google Calendar ({events.length} Eventos)
        </button>

        <button
          onClick={() => setActiveSubTab('gmail')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeSubTab === 'gmail'
              ? 'bg-red-600 text-white shadow-md shadow-red-500/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Mail className="w-4 h-4" />
          Gmail & Convocatórias
        </button>

        <button
          onClick={() => setActiveSubTab('tasks')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeSubTab === 'tasks'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          Google Tasks
        </button>

        <button
          onClick={() => setActiveSubTab('firestore')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeSubTab === 'firestore'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-500/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Cloud className="w-4 h-4" />
          Firebase Firestore
          {firestoreConnected && <span className="w-2 h-2 rounded-full bg-emerald-400"></span>}
        </button>
      </div>

      {/* TAB 1: GOOGLE CALENDAR */}
      {activeSubTab === 'calendar' && (
        <div className="space-y-6">
          {/* Actions & Sync Card */}
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-white p-6 rounded-3xl border border-blue-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-blue-950 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                Sincronização de Jogos e Treinos com Google Calendar
              </h3>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Envie a agenda de jogos, treinos e reuniões da época diretamente para o seu Google Calendar principal. 
                Os atletas e a equipa técnica com acesso ao calendário receberão automaticamente as notificações e locais dos pavilhões.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {!confirmSyncAll ? (
                <button
                  onClick={() => {
                    if (!googleUser) {
                      handleSignIn();
                      return;
                    }
                    setConfirmSyncAll(true);
                  }}
                  disabled={isSyncingCalendar}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-black shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingCalendar ? 'animate-spin' : ''}`} />
                  Sincronizar Todos os Eventos
                </button>
              ) : (
                <div className="bg-white p-3 rounded-2xl border border-blue-200 shadow-sm flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-700">
                    Sincronizar {events.length} evento(s) no Google Calendar?
                  </span>
                  <button
                    onClick={() => setConfirmSyncAll(false)}
                    className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSyncAllUpcomingEvents}
                    className="px-4 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-blue-700"
                  >
                    Confirmar
                  </button>
                </div>
              )}
            </div>
          </div>

          {calendarActionSuccess && (
            <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {calendarActionSuccess}
            </div>
          )}

          {/* Agenda Events List with Sync Badges */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  Agenda do Futsal Manager ({events.length})
                </h4>
                <div className="flex gap-1">
                  <button
                    onClick={() => setCalendarFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                      calendarFilter === 'all' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-400'
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    onClick={() => setCalendarFilter('synced')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                      calendarFilter === 'synced' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    Sincronizados
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {events
                  .filter((e) => (calendarFilter === 'synced' ? Boolean(e.googleCalendarEventId) : true))
                  .map((ev) => {
                    const opponent = opponents.find((o) => o.id === ev.opponentId);
                    const isSynced = Boolean(ev.googleCalendarEventId);

                    return (
                      <div
                        key={ev.id}
                        className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:shadow-xs transition-all flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                ev.type === 'Jogo'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {ev.type}
                            </span>
                            <h5 className="font-bold text-xs text-slate-900">
                              {opponent ? `vs ${opponent.name}` : ev.venue || 'Treino'}
                            </h5>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {format(parseISO(ev.date), 'dd/MM/yyyy')} às {ev.time}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {ev.venue}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isSynced ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-xl">
                              <Check className="w-3 h-3 text-emerald-600" />
                              No Google
                            </span>
                          ) : null}

                          <button
                            onClick={() => {
                              if (!googleUser) {
                                handleSignIn();
                                return;
                              }
                              handleSyncEventToGoogle(ev);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-600 border border-blue-200 text-xs font-bold transition-all flex items-center gap-1"
                          >
                            <Calendar className="w-3 h-3" />
                            {isSynced ? 'Atualizar' : 'Sincronizar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {events.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-8">Nenhum evento registado na Agenda.</p>
                )}
              </div>
            </div>

            {/* Live Google Calendar Feed */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-blue-600" />
                  Eventos do Google Calendar Principal ({calendarEvents.length})
                </h4>
                <button
                  onClick={loadGoogleCalendarEvents}
                  className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                  title="Recarregar eventos"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {!googleUser ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Ligue a sua Conta Google</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Conecte a conta para consultar os seus eventos em tempo real e agendar jogos diretamente no Google Calendar.
                  </p>
                  <button
                    onClick={handleSignIn}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                  >
                    Iniciar Sessão com Google
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {calendarEvents.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-blue-50/40 rounded-2xl border border-blue-100/80 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{item.summary}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.start.dateTime
                            ? format(new Date(item.start.dateTime), 'dd/MM/yyyy HH:mm')
                            : 'Dia Inteiro'}
                          {item.location && ` • 📍 ${item.location}`}
                        </p>
                      </div>
                      {item.htmlLink && (
                        <a
                          href={item.htmlLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:text-blue-800 p-1"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}

                  {calendarEvents.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-8">
                      Nenhum evento próximo encontrado no Google Calendar.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GMAIL & COMUNICADOS */}
      {activeSubTab === 'gmail' && (
        <div className="grid md:grid-cols-3 gap-6">
          {/* Email Composer (2 cols) */}
          <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900">Compor Mensagem via Gmail</h3>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                Conta de envio: {googleUser?.email || 'Desconectado'}
              </span>
            </div>

            {emailStatus && (
              <div
                className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 border ${
                  emailStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {emailStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span className="font-semibold">{emailStatus.message}</span>
              </div>
            )}

            {/* Recipient Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Destinatários
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGmailRecipientType('all_players')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    gmailRecipientType === 'all_players'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Todo o Plantel com Email ({players.filter((p) => p.email).length})
                </button>
                <button
                  type="button"
                  onClick={() => setGmailRecipientType('custom')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    gmailRecipientType === 'custom'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Personalizado
                </button>
              </div>

              {/* Recipient pills */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 min-h-12 flex flex-wrap gap-1.5">
                {gmailRecipients.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl text-[11px] font-medium text-slate-700 border border-slate-200 shadow-xs"
                  >
                    <Mail className="w-3 h-3 text-red-500" />
                    {email}
                    <button
                      type="button"
                      onClick={() => setGmailRecipients(gmailRecipients.filter((r) => r !== email))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
                {gmailRecipients.length === 0 && (
                  <span className="text-xs text-slate-400">Nenhum destinatário selecionado.</span>
                )}
              </div>

              {/* Manual input */}
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Adicionar email manual (ex: atleta@gmail.com)..."
                  value={customEmailInput}
                  onChange={(e) => setCustomEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (customEmailInput && customEmailInput.includes('@')) {
                        setGmailRecipients([...gmailRecipients, customEmailInput.trim()]);
                        setCustomEmailInput('');
                      }
                    }
                  }}
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customEmailInput && customEmailInput.includes('@')) {
                      setGmailRecipients([...gmailRecipients, customEmailInput.trim()]);
                      setCustomEmailInput('');
                    }
                  }}
                  className="px-3.5 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900"
                >
                  + Adicionar
                </button>
              </div>
            </div>

            {/* Quick Templates */}
            <div>
              <span className="text-[11px] font-bold text-slate-500 block mb-1">Modelos Rápidos:</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setGmailSubject(`[Futsal] Informação de Treino - ${club?.name || 'Clube'}`);
                    setGmailBody(
                      `Caros atletas e encarregados de educação,\n\nRelembramos que o próximo treino decorrerá no horário habitual. Pedimos pontualidade de 15 minutos antes da entrada em campo.\n\nSaudações desportivas,\nA Equipa Técnica`
                    );
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] font-bold text-slate-700"
                >
                  🏃 Aviso de Treino
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGmailSubject(`[Futsal] Regularização de Mensalidade / Época ${season?.name || ''}`);
                    setGmailBody(
                      `Estimados encarregados e atletas,\n\nVimos por este meio solicitar a confirmação do pagamento das mensalidades deste mês. Agradecemos o envio do comprovativo.\n\nCom os melhores cumprimentos,\nA Direção`
                    );
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] font-bold text-slate-700"
                >
                  💳 Quotas / Mensalidades
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGmailSubject(`[Futsal] Comunicado da Direção aos Atletas`);
                    setGmailBody(
                      `Caros membros do clube,\n\nInformamos que teremos uma reunião de apresentação para toda a estrutura no próximo fim de semana.\n\nContamos com a presença de todos.\nA Direção`
                    );
                  }}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] font-bold text-slate-700"
                >
                  📢 Comunicado da Direção
                </button>
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Assunto
              </label>
              <input
                type="text"
                value={gmailSubject}
                onChange={(e) => setGmailSubject(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 outline-none"
              />
            </div>

            {/* Message Body */}
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Mensagem
              </label>
              <textarea
                rows={6}
                value={gmailBody}
                onChange={(e) => setGmailBody(e.target.value)}
                placeholder="Escreva a mensagem a enviar por Gmail..."
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 outline-none"
              />
            </div>

            {/* User Confirmation Dialog (MANDATORY per Workspace guidelines) */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
              <span className="text-[11px] text-slate-400">
                Disparo via API oficial do Gmail ({gmailRecipients.length} destinatários)
              </span>

              {!confirmSendEmail ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!googleUser) {
                      handleSignIn();
                      return;
                    }
                    if (gmailRecipients.length === 0) {
                      alert('Adicione pelo menos um destinatário.');
                      return;
                    }
                    if (!gmailSubject.trim() || !gmailBody.trim()) {
                      alert('Preencha o assunto e mensagem.');
                      return;
                    }
                    setConfirmSendEmail(true);
                  }}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black shadow-md shadow-red-500/20 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Rever e Enviar Email
                </button>
              ) : (
                <div className="flex items-center gap-3 bg-amber-50 p-2 rounded-xl border border-amber-200">
                  <span className="text-xs font-bold text-amber-900">
                    Confirmar envio para {gmailRecipients.length} email(s)?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmSendEmail(false)}
                    className="px-2 py-1 text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    disabled={isSendingEmail}
                    onClick={handleSendGmailDirect}
                    className="px-4 py-1.5 bg-red-600 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-red-700 disabled:opacity-50"
                  >
                    {isSendingEmail ? 'A Enviar...' : 'Sim, Enviar Agora'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Recent Gmail Activity / Info */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Inbox className="w-4 h-4 text-red-500" />
                Mensagens Recentes
              </h4>
              <button onClick={loadRecentGmail} className="text-slate-400 hover:text-red-500 p-1">
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGmail ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {recentGmailMessages.length > 0 ? (
              <div className="space-y-2">
                {recentGmailMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs hover:bg-white transition-all"
                  >
                    <p className="font-bold text-slate-800 truncate">ID: {msg.id}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Thread: {msg.threadId}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-100">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-600 font-bold">Gmail Conectado</p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Os comunicados e convocações enviadas ficam registados diretamente na sua caixa do Gmail.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FIRESTORE CLOUD PERSISTENCE */}
      {activeSubTab === 'firestore' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-white p-6 rounded-3xl border border-amber-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-black text-amber-950">
                  Base de Dados Cloud Firebase Firestore
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Persistência duradoura em nuvem com regras de segurança ativas (ABAC). Todos os dados do clube, plantéis, jogadores e histórico de jogos são guardados e replicados em tempo real na Firestore.
              </p>
            </div>

            <button
              onClick={handleBackupToFirestore}
              disabled={isBackingUpFirestore}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl text-xs font-black shadow-md shadow-amber-500/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isBackingUpFirestore ? 'animate-spin' : ''}`} />
              {isBackingUpFirestore ? 'A Sincronizar na Cloud...' : 'Salvar Dados na Cloud Firestore'}
            </button>
          </div>

          {firestoreSyncSuccess && (
            <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {firestoreSyncSuccess}
            </div>
          )}

          {/* Database Specs & Blueprint Status */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-amber-600">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Regras de Segurança</span>
              </div>
              <p className="text-xl font-black text-slate-900">Ativas & Deployed</p>
              <p className="text-[11px] text-slate-500">
                Proteção com regras de autorização granulares (isValidClub, isValidPlayer, isValidEvent).
              </p>
            </div>

            <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-indigo-600">
                <Users className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Coleções Mapeadas</span>
              </div>
              <p className="text-xl font-black text-slate-900">6 Coleções</p>
              <p className="text-[11px] text-slate-500">
                /clubs, /teams, /seasons, /players, /events, /users configuradas no blueprint.
              </p>
            </div>

            <div className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-emerald-600">
                <Cloud className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Estado de Conexão</span>
              </div>
              <p className="text-xl font-black text-emerald-700">
                {firestoreConnected ? 'Online e Ligado' : 'Pronto a Conectar'}
              </p>
              <p className="text-[11px] text-slate-500">
                Ligação à Firestore (Enterprise Edition) na região us-west1.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GOOGLE TASKS */}
      {activeSubTab === 'tasks' && (
        <GoogleTasksManager
          events={events}
          opponents={opponents}
          clubName={club?.name}
          t={t}
        />
      )}
    </div>
  );
};
