import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Client Firebase
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
/* CRITICAL: The app will break without this line */
export const db: Firestore = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId || 'ai-studio-futsalmanager202-2cdebdd9-8f79-41de-bd71-18cc6579b901');
export const auth = getAuth(app);

// Configure Google Auth Provider with Google Calendar, Gmail, and Google Tasks scopes
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/calendar');
googleProvider.addScope('https://www.googleapis.com/auth/calendar.events');
googleProvider.addScope('https://mail.google.com/');
googleProvider.addScope('https://www.googleapis.com/auth/gmail.modify');
googleProvider.addScope('https://www.googleapis.com/auth/gmail.send');
googleProvider.addScope('https://www.googleapis.com/auth/gmail.compose');
googleProvider.addScope('https://www.googleapis.com/auth/tasks');
googleProvider.addScope('https://www.googleapis.com/auth/tasks.readonly');

// In-memory access token cache
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Initialize auth state listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // User is signed in with Firebase session, but access token might need re-acquisition or is stored in session
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Sign in with Google Popup (Firebase Auth + Workspace OAuth)
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Falha ao obter token de acesso do Google Workspace');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Erro de autenticação Google:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logout = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// Test connection to Firestore as required by system guidelines
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Ligação Firestore estabelecida com sucesso.');
    return true;
  } catch (error: any) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Verifique a configuração do Firebase (cliente offline).');
    }
    return false;
  }
}

// Error handling conforming strictly to FirestoreErrorInfo
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ==========================================
// GOOGLE CALENDAR API INTEGRATION
// ==========================================
export interface GoogleCalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  htmlLink?: string;
}

export const GoogleCalendarService = {
  async listEvents(timeMin?: string): Promise<GoogleCalendarEvent[]> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const minDate = timeMin || new Date().toISOString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
      minDate
    )}&singleEvents=true&orderBy=startTime&maxResults=50`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao carregar calendário (${res.status})`);
    }

    const data = await res.json();
    return data.items || [];
  },

  async createEvent(event: GoogleCalendarEvent): Promise<GoogleCalendarEvent> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao criar evento no Google Calendar (${res.status})`);
    }

    return await res.json();
  },

  async updateEvent(eventId: string, event: Partial<GoogleCalendarEvent>): Promise<GoogleCalendarEvent> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao atualizar evento no Google Calendar (${res.status})`);
    }

    return await res.json();
  },

  async deleteEvent(eventId: string): Promise<boolean> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok && res.status !== 404) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao apagar evento no Google Calendar (${res.status})`);
    }

    return true;
  },
};

// ==========================================
// GMAIL API INTEGRATION
// ==========================================
export interface GmailMessageSendOptions {
  to: string | string[];
  subject: string;
  bodyText: string;
  htmlBody?: string;
  cc?: string[];
  bcc?: string[];
}

export const GmailService = {
  // Encodes RFC 2822 email safely to base64url format with standard UTF-8 character support
  encodeMessage(options: GmailMessageSendOptions, fromEmail?: string): string {
    const toList = Array.isArray(options.to) ? options.to.join(', ') : options.to;
    // Encode subject in RFC 1342 UTF-8 Base64 format
    const subjectBytes = new TextEncoder().encode(options.subject);
    let subjectBinary = '';
    for (let i = 0; i < subjectBytes.length; i++) {
      subjectBinary += String.fromCharCode(subjectBytes[i]);
    }
    const utf8Subject = `=?utf-8?B?${btoa(subjectBinary)}?=`;

    const content = options.htmlBody || options.bodyText.replace(/\n/g, '<br/>');

    const headers = [
      fromEmail ? `From: ${fromEmail}` : '',
      `To: ${toList}`,
      options.cc?.length ? `Cc: ${options.cc.join(', ')}` : '',
      options.bcc?.length ? `Bcc: ${options.bcc.join(', ')}` : '',
      `Subject: ${utf8Subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      '',
      content,
    ]
      .filter((line) => line !== '')
      .join('\r\n');

    // Encode entire message to base64url
    const messageBytes = new TextEncoder().encode(headers);
    let messageBinary = '';
    for (let i = 0; i < messageBytes.length; i++) {
      messageBinary += String.fromCharCode(messageBytes[i]);
    }

    return btoa(messageBinary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  },

  async sendEmail(options: GmailMessageSendOptions): Promise<{ id: string; threadId: string }> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const currentUserEmail = auth.currentUser?.email || undefined;
    const raw = this.encodeMessage(options, currentUserEmail);

    const url = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao enviar email via Gmail (${res.status})`);
    }

    return await res.json();
  },

  async listRecentMessages(maxResults = 10, q?: string): Promise<any[]> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    let url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`;
    if (q) url += `&q=${encodeURIComponent(q)}`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao carregar mensagens do Gmail (${res.status})`);
    }

    const data = await res.json();
    return data.messages || [];
  },
};

// ==========================================
// GOOGLE TASKS API INTEGRATION
// ==========================================
export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string; // RFC 3339 timestamp formatted string (e.g. 2026-09-21T00:00:00.000Z)
  completed?: string;
  deleted?: boolean;
  hidden?: boolean;
  position?: string;
  updated?: string;
}

export const GoogleTasksService = {
  async listTaskLists(): Promise<GoogleTaskList[]> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao carregar listas de tarefas (${res.status})`);
    }

    const data = await res.json();
    return data.items || [];
  },

  async createTaskList(title: string): Promise<GoogleTaskList> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao criar lista de tarefas (${res.status})`);
    }

    return await res.json();
  },

  async listTasks(taskListId: string = '@default', showCompleted = true, showHidden = false): Promise<GoogleTask[]> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const url = `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=${showCompleted}&showHidden=${showHidden}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao carregar tarefas (${res.status})`);
    }

    const data = await res.json();
    return data.items || [];
  },

  async createTask(taskListId: string = '@default', task: { title: string; notes?: string; due?: string }): Promise<GoogleTask> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const payload: any = {
      title: task.title,
      status: 'needsAction',
    };
    if (task.notes) payload.notes = task.notes;
    if (task.due) payload.due = task.due;

    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao criar tarefa (${res.status})`);
    }

    return await res.json();
  },

  async updateTask(taskListId: string = '@default', taskId: string, updates: Partial<GoogleTask>): Promise<GoogleTask> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao atualizar tarefa (${res.status})`);
    }

    return await res.json();
  },

  async deleteTask(taskListId: string = '@default', taskId: string): Promise<void> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok && res.status !== 204) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao remover tarefa (${res.status})`);
    }
  },

  async clearCompletedTasks(taskListId: string = '@default'): Promise<void> {
    const token = await getAccessToken();
    if (!token) throw new Error('Utilizador não autenticado no Google');

    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/clear`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok && res.status !== 204) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao limpar tarefas concluídas (${res.status})`);
    }
  },
};

