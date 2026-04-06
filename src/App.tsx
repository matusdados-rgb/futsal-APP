/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Calendar, ClipboardCheck, Trophy, Plus, Trash2, Edit3, Save, X, Phone, Mail, ChevronRight, Play, Pause, RotateCcw, Download, MessageCircle, Upload, Database } from 'lucide-react';
import { format, differenceInYears, parseISO, startOfWeek, endOfWeek, isWithinInterval, startOfMonth, endOfMonth } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Player, Event, Attendance, MatchStats, Position, PreferredFoot, EventType, Season, Opponent, User, Role } from './types';
import { cn } from './lib/utils';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { LogIn, LogOut, ShieldCheck, UserCog } from 'lucide-react';

// --- Components ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'squad' | 'agenda' | 'attendance' | 'match' | 'opponents' | 'users'>('squad');
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('futsal_current_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('futsal_users');
    const defaultUsers: User[] = [
      { id: 'admin', name: 'Coordenador Geral', email: 'coordenador@arcasacademiadefutsal.pt', password: 'Pioneiro123', role: 'Coordenador' },
      { id: 'coach1', name: 'Treinador Principal', email: 'arcasfutsal@gmail.com', password: 'Arcas123', role: 'Treinador' }
    ];
    
    if (!saved) return defaultUsers;
    
    const parsed: User[] = JSON.parse(saved);
    // Ensure the specific requested accounts exist or are updated
    const merged = [...parsed];
    defaultUsers.forEach(def => {
      const idx = merged.findIndex(u => u.email === def.email);
      if (idx === -1) {
        merged.push(def);
      } else {
        // Optional: Update password if it changed in code
        merged[idx] = { ...merged[idx], password: def.password };
      }
    });
    return merged;
  });
  const [seasons, setSeasons] = useState<Season[]>(() => {
    const saved = localStorage.getItem('futsal_seasons');
    return saved ? JSON.parse(saved) : [{ id: 'default', name: '2025/2026', isActive: true }];
  });
  const [activeSeasonId, setActiveSeasonId] = useState<string>(() => {
    const active = seasons.find(s => s.isActive);
    return active ? active.id : (seasons[0]?.id || 'default');
  });
  const [opponents, setOpponents] = useState<Opponent[]>(() => {
    const saved = localStorage.getItem('futsal_opponents');
    return saved ? JSON.parse(saved) : [];
  });
  const [players, setPlayers] = useState<Player[]>(() => {
    const saved = localStorage.getItem('futsal_players');
    return saved ? JSON.parse(saved) : [];
  });
  const [events, setEvents] = useState<Event[]>(() => {
    const saved = localStorage.getItem('futsal_events');
    return saved ? JSON.parse(saved) : [];
  });
  const [attendances, setAttendances] = useState<Attendance[]>(() => {
    const saved = localStorage.getItem('futsal_attendances');
    return saved ? JSON.parse(saved) : [];
  });
  const [matchStats, setMatchStats] = useState<MatchStats[]>(() => {
    const saved = localStorage.getItem('futsal_match_stats');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('futsal_seasons', JSON.stringify(seasons));
  }, [seasons]);

  useEffect(() => {
    localStorage.setItem('futsal_opponents', JSON.stringify(opponents));
  }, [opponents]);

  useEffect(() => {
    localStorage.setItem('futsal_players', JSON.stringify(players));
  }, [players]);

  useEffect(() => {
    localStorage.setItem('futsal_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('futsal_attendances', JSON.stringify(attendances));
  }, [attendances]);

  useEffect(() => {
    localStorage.setItem('futsal_match_stats', JSON.stringify(matchStats));
  }, [matchStats]);

  useEffect(() => {
    localStorage.setItem('futsal_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('futsal_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('futsal_current_user');
    }
  }, [currentUser]);

  const tabs = [
    { id: 'squad', label: 'Plantel', icon: Users },
    { id: 'agenda', label: 'Agenda', icon: Calendar },
    { id: 'attendance', label: 'Assiduidade', icon: ClipboardCheck },
    { id: 'match', label: 'Jogo', icon: Trophy },
    { id: 'opponents', label: 'Adversários', icon: Users },
  ];

  if (currentUser?.role === 'Coordenador') {
    tabs.push({ id: 'users', label: 'Utilizadores', icon: UserCog });
  }

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string)?.trim();
    const password = (formData.get('password') as string)?.trim();

    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
      setCurrentUser(user);
    } else {
      alert('Credenciais inválidas');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('squad');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-indigo-200">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Futsal Manager</h1>
            <p className="text-slate-500 text-sm">Inicie sessão para continuar</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
              <input 
                required 
                type="email" 
                name="email" 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="exemplo@futsal.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Palavra-passe</label>
              <input 
                required 
                type="password" 
                name="password" 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
            <button 
              type="submit" 
              className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <LogIn className="w-5 h-5" />
              Entrar
            </button>
          </form>
          
          <div className="mt-8 pt-6 border-t border-slate-100 text-center space-y-4">
            <p className="text-xs text-slate-400">
              Dica: coordenador@arcasacademiadefutsal.pt / Pioneiro123
            </p>
            <button 
              onClick={() => {
                if (confirm('Deseja repor todos os dados da aplicação? Isto irá apagar tudo e restaurar os utilizadores padrão.')) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              className="text-[10px] text-slate-300 hover:text-rose-400 transition-colors uppercase font-bold"
            >
              Repor Dados da Aplicação
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const activeSeason = seasons.find(s => s.id === activeSeasonId);

  const addSeason = () => {
    const name = prompt('Nome da nova época (ex: 2026/2027):');
    if (name) {
      const newSeason: Season = { id: crypto.randomUUID(), name, isActive: false };
      setSeasons([...seasons, newSeason]);
    }
  };

  const filteredPlayers = players.filter(p => p.seasonId === activeSeasonId);
  const filteredEvents = events.filter(e => e.seasonId === activeSeasonId);
  const filteredAttendances = attendances.filter(a => a.seasonId === activeSeasonId);
  const filteredMatchStats = matchStats.filter(s => s.seasonId === activeSeasonId);

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Trophy className="w-6 h-6 text-indigo-600" />
              Futsal Manager
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <select 
                value={activeSeasonId} 
                onChange={(e) => setActiveSeasonId(e.target.value)}
                className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase outline-none border-none cursor-pointer"
              >
                {seasons.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              {currentUser.role === 'Coordenador' && (
                <button onClick={addSeason} className="text-indigo-600 hover:text-indigo-800">
                  <Plus className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-bold text-slate-900">{currentUser.name}</span>
              <span className="text-[10px] font-medium text-indigo-600 uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {currentUser.role}
              </span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'squad' && (
            <div key="squad">
              <SquadTab players={players} setPlayers={setPlayers} seasonId={activeSeasonId} userRole={currentUser.role} />
            </div>
          )}
          {activeTab === 'agenda' && (
            <div key="agenda">
              <AgendaTab events={events} setEvents={setEvents} players={filteredPlayers} opponents={opponents} seasonId={activeSeasonId} />
            </div>
          )}
          {activeTab === 'attendance' && (
            <div key="attendance">
              <AttendanceTab attendances={attendances} setAttendances={setAttendances} events={filteredEvents} players={filteredPlayers} seasonId={activeSeasonId} />
            </div>
          )}
          {activeTab === 'match' && (
            <div key="match">
              <MatchTab matchStats={matchStats} setMatchStats={setMatchStats} events={filteredEvents} players={filteredPlayers} opponents={opponents} seasonId={activeSeasonId} />
            </div>
          )}
          {activeTab === 'opponents' && (
            <div key="opponents">
              <OpponentsTab opponents={opponents} setOpponents={setOpponents} userRole={currentUser.role} />
            </div>
          )}
          {activeTab === 'users' && currentUser.role === 'Coordenador' && (
            <div key="users">
              <UsersTab users={users} setUsers={setUsers} />
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="max-w-4xl mx-auto flex justify-around items-center">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all duration-200",
                activeTab === tab.id 
                  ? "text-indigo-600 bg-indigo-50" 
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              )}
            >
              <tab.icon className={cn("w-6 h-6", activeTab === tab.id && "animate-pulse")} />
              <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// --- Tab Components (to be implemented in separate files or below) ---

function SquadTab({ players, setPlayers, seasonId, userRole }: { players: Player[], setPlayers: React.Dispatch<React.SetStateAction<Player[]>>, seasonId: string, userRole: Role }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);

  const canEdit = userRole === 'Coordenador';

  const filteredPlayers = players.filter(p => p.seasonId === seasonId);

  const calculateAge = (birthDate: string) => {
    return differenceInYears(new Date(), parseISO(birthDate));
  };

  const savePlayer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newPlayer: Player = {
      id: editingPlayer?.id || crypto.randomUUID(),
      seasonId: seasonId,
      name: formData.get('name') as string,
      birthDate: formData.get('birthDate') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      position: formData.get('position') as Position,
      preferredFoot: formData.get('preferredFoot') as PreferredFoot,
    };

    if (editingPlayer) {
      setPlayers(players.map(p => p.id === editingPlayer.id ? newPlayer : p));
    } else {
      setPlayers([...players, newPlayer]);
    }
    setIsAdding(false);
    setEditingPlayer(null);
  };

  const deletePlayer = (id: string) => {
    if (confirm('Tem a certeza que deseja eliminar este jogador?')) {
      setPlayers(players.filter(p => p.id !== id));
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Plantel</h2>
        {canEdit && (
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-indigo-600 text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-6 h-6" />
          </button>
        )}
      </div>

      {(isAdding || editingPlayer) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{editingPlayer ? 'Editar Jogador' : 'Novo Jogador'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingPlayer(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={savePlayer} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Nome Completo</label>
                <input required name="name" defaultValue={editingPlayer?.name} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Data Nascimento</label>
                  <input required type="date" name="birthDate" defaultValue={editingPlayer?.birthDate} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Posição</label>
                  <select name="position" defaultValue={editingPlayer?.position || 'Ala'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option>Guarda-redes</option>
                    <option>Fixo</option>
                    <option>Ala</option>
                    <option>Pivot</option>
                    <option>Universal</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Telemóvel</label>
                  <input required type="tel" name="phone" defaultValue={editingPlayer?.phone} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Pé Preferido</label>
                  <select name="preferredFoot" defaultValue={editingPlayer?.preferredFoot || 'Direito'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option>Direito</option>
                    <option>Esquerdo</option>
                    <option>Ambos</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                <input required type="email" name="email" defaultValue={editingPlayer?.email} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Jogador
              </button>
            </form>
          </motion.div>
        </div>
      )}

      <div className="grid gap-4">
        {filteredPlayers.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500">Nenhum jogador registado nesta época.</p>
          </div>
        ) : (
          filteredPlayers.map(player => (
            <motion.div 
              layout
              key={player.id} 
              className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-lg">
                  {player.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{player.name}</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase">{player.position}</span>
                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase">{calculateAge(player.birthDate)} anos</span>
                    <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full uppercase">{player.preferredFoot}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {canEdit && (
                  <>
                    <button onClick={() => setEditingPlayer(player)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg">
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button onClick={() => deletePlayer(player.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>
  );
}

function OpponentsTab({ opponents, setOpponents, userRole }: { opponents: Opponent[], setOpponents: React.Dispatch<React.SetStateAction<Opponent[]>>, userRole: Role }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingOpponent, setEditingOpponent] = useState<Opponent | null>(null);

  const canEdit = userRole === 'Coordenador';

  const saveOpponent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newOpponent: Opponent = {
      id: editingOpponent?.id || crypto.randomUUID(),
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      contactPerson: formData.get('contactPerson') as string,
      phone: formData.get('phone') as string,
    };

    if (editingOpponent) {
      setOpponents(opponents.map(o => o.id === editingOpponent.id ? newOpponent : o));
    } else {
      setOpponents([...opponents, newOpponent]);
    }
    setIsAdding(false);
    setEditingOpponent(null);
  };

  const deleteOpponent = (id: string) => {
    if (confirm('Deseja eliminar este adversário?')) {
      setOpponents(opponents.filter(o => o.id !== id));
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Adversários</h2>
        {canEdit && (
          <button onClick={() => setIsAdding(true)} className="bg-indigo-600 text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 transition-colors">
            <Plus className="w-6 h-6" />
          </button>
        )}
      </div>

      {(isAdding || editingOpponent) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{editingOpponent ? 'Editar Adversário' : 'Novo Adversário'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingOpponent(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={saveOpponent} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Nome do Clube</label>
                <input required name="name" defaultValue={editingOpponent?.name} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Localização/Pavilhão</label>
                <input name="location" defaultValue={editingOpponent?.location} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Pessoa de Contacto</label>
                  <input name="contactPerson" defaultValue={editingOpponent?.contactPerson} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Telemóvel</label>
                  <input type="tel" name="phone" defaultValue={editingOpponent?.phone} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Adversário
              </button>
            </form>
          </motion.div>
        </div>
      )}

      <div className="grid gap-4">
        {opponents.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500">Nenhum adversário registado.</p>
          </div>
        ) : (
          opponents.map(opponent => (
            <div key={opponent.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group hover:shadow-md transition-all">
              <div>
                <h3 className="font-bold text-slate-900">{opponent.name}</h3>
                <p className="text-xs text-slate-500">{opponent.location || 'Sem localização'}</p>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <>
                    <button onClick={() => setEditingOpponent(opponent)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg">
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button onClick={() => deleteOpponent(opponent.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-lg">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}

function UsersTab({ users, setUsers }: { users: User[], setUsers: React.Dispatch<React.SetStateAction<User[]>> }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const handleBackup = () => {
    const data: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('futsal_')) {
        data[key] = localStorage.getItem(key) || '';
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `futsal_manager_backup_${format(new Date(), 'yyyyMMdd_HHmm')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (confirm('Tem a certeza que deseja restaurar estes dados? Todos os dados atuais serão substituídos e a aplicação será reiniciada.')) {
          Object.entries(data).forEach(([key, value]) => {
            if (key.startsWith('futsal_')) {
              localStorage.setItem(key, value as string);
            }
          });
          window.location.reload();
        }
      } catch (err) {
        alert('Erro ao ler o ficheiro de backup. Certifique-se que é um ficheiro JSON válido.');
      }
    };
    reader.readAsText(file);
  };

  const saveUser = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newUser: User = {
      id: editingUser?.id || crypto.randomUUID(),
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      role: formData.get('role') as Role,
    };

    if (editingUser) {
      setUsers(users.map(u => u.id === editingUser.id ? newUser : u));
    } else {
      setUsers([...users, newUser]);
    }
    setIsAdding(false);
    setEditingUser(null);
  };

  const deleteUser = (id: string) => {
    if (id === 'admin') {
      alert('Não é possível eliminar o coordenador principal.');
      return;
    }
    if (confirm('Deseja eliminar este utilizador?')) {
      setUsers(users.filter(u => u.id !== id));
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Utilizadores</h2>
        <button onClick={() => setIsAdding(true)} className="bg-indigo-600 text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 transition-colors">
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {(isAdding || editingUser) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{editingUser ? 'Editar Utilizador' : 'Novo Utilizador'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingUser(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={saveUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Nome</label>
                <input required name="name" defaultValue={editingUser?.name} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                <input required type="email" name="email" defaultValue={editingUser?.email} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Palavra-passe</label>
                <input required type="password" name="password" defaultValue={editingUser?.password} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Cargo</label>
                <select name="role" defaultValue={editingUser?.role || 'Treinador'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="Treinador">Treinador</option>
                  <option value="Coordenador">Coordenador</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Utilizador
              </button>
            </form>
          </motion.div>
        </div>
      )}

      <div className="grid gap-4">
        {users.map(user => (
          <div key={user.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group hover:shadow-md transition-all">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 font-bold">
                {user.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{user.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase">{user.role}</span>
                  <span className="text-xs text-slate-400">{user.email}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setEditingUser(user)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg">
                <Edit3 className="w-5 h-5" />
              </button>
              <button onClick={() => deleteUser(user.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-lg">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 p-6 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-amber-50 rounded-xl">
            <Database className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Cópia de Segurança</h3>
            <p className="text-xs text-slate-500">Exporte ou restaure todos os dados da aplicação</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button 
            onClick={handleBackup}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-slate-50 text-slate-700 font-bold rounded-2xl hover:bg-slate-100 transition-all border border-slate-100"
          >
            <Download className="w-5 h-5" />
            Exportar Backup
          </button>
          
          <label className="flex items-center justify-center gap-2 px-6 py-4 bg-indigo-50 text-indigo-600 font-bold rounded-2xl hover:bg-indigo-100 transition-all border border-indigo-100 cursor-pointer">
            <Upload className="w-5 h-5" />
            Restaurar Backup
            <input 
              type="file" 
              accept=".json" 
              onChange={handleRestore} 
              className="hidden" 
            />
          </label>
        </div>
        
        <div className="mt-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
          <p className="text-[10px] text-amber-700 leading-relaxed">
            <strong>Aviso:</strong> O restauro de um backup irá substituir permanentemente todos os dados atuais (jogadores, jogos, assiduidade e utilizadores). Recomendamos que faça um backup antes de restaurar.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function AgendaTab({ events, setEvents, players, opponents, seasonId }: { events: Event[], setEvents: React.Dispatch<React.SetStateAction<Event[]>>, players: Player[], opponents: Opponent[], seasonId: string }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showCallUpId, setShowCallUpId] = useState<string | null>(null);

  const showCallUp = events.find(e => e.id === showCallUpId);
  const filteredEvents = events.filter(e => e.seasonId === seasonId);

  const saveEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newEvent: Event = {
      id: editingEvent?.id || crypto.randomUUID(),
      seasonId: seasonId,
      type: formData.get('type') as EventType,
      date: formData.get('date') as string,
      time: formData.get('time') as string,
      venue: formData.get('venue') as string,
      opponentId: formData.get('opponentId') as string,
      departureTime: formData.get('departureTime') as string,
      meetingTime: formData.get('meetingTime') as string,
      meetingPlace: formData.get('meetingPlace') as string,
      callUpIds: editingEvent?.callUpIds || [],
    };

    if (editingEvent) {
      setEvents(events.map(ev => ev.id === editingEvent.id ? newEvent : ev));
    } else {
      setEvents([...events, newEvent]);
    }
    setIsAdding(false);
    setEditingEvent(null);
  };

  const deleteEvent = (id: string) => {
    if (confirm('Deseja eliminar este evento?')) {
      setEvents(events.filter(ev => ev.id !== id));
    }
  };

  const toggleCallUp = (eventId: string, playerId: string) => {
    setEvents(events.map(ev => {
      if (ev.id === eventId) {
        const current = ev.callUpIds || [];
        const isSelected = current.includes(playerId);
        
        if (!isSelected && current.length >= 14) {
          alert('Limite máximo de 14 jogadores atingido.');
          return ev;
        }

        const next = isSelected 
          ? current.filter(id => id !== playerId)
          : [...current, playerId];
        return { ...ev, callUpIds: next };
      }
      return ev;
    }));
  };

  const exportCallUp = (event: Event, type: 'text' | 'pdf') => {
    const calledPlayers = players.filter(p => event.callUpIds?.includes(p.id));
    const opponent = opponents.find(o => o.id === event.opponentId);
    const text = `
🏆 CONVOCATÓRIA: ${opponent ? `vs ${opponent.name}` : 'Treino'}
📅 Data: ${format(parseISO(event.date), 'dd/MM/yyyy')}
⏰ Hora do Evento: ${event.time}
📍 Local: ${event.venue}
${event.meetingTime ? `🕒 Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''}
${event.departureTime ? `🚌 Saída: ${event.departureTime}` : ''}

🏃 JOGADORES CONVOCADOS:
${calledPlayers.map((p, i) => `${i + 1}. ${p.name} (${p.position})`).join('\n')}

Boa sorte equipa! ⚽🔥
    `;

    if (type === 'text') {
      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
    } else {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('CONVOCATÓRIA', 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text(`Evento: ${event.type} ${opponent ? `vs ${opponent.name}` : ''}`, 20, 40);
      doc.text(`Data: ${format(parseISO(event.date), 'dd/MM/yyyy')} - ${event.time}`, 20, 50);
      doc.text(`Local: ${event.venue}`, 20, 60);
      if (event.meetingTime) doc.text(`Concentração: ${event.meetingTime} em ${event.meetingPlace}`, 20, 70);
      
      const tableData = calledPlayers.map((p, i) => [i + 1, p.name, p.position]);
      (doc as any).autoTable({
        startY: 80,
        head: [['#', 'Nome', 'Posição']],
        body: tableData,
      });
      doc.save(`convocatoria_${event.date}.pdf`);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Agenda</h2>
        <button onClick={() => setIsAdding(true)} className="bg-indigo-600 text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 transition-colors">
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {(isAdding || editingEvent) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{editingEvent ? 'Editar Evento' : 'Novo Evento'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingEvent(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={saveEvent} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tipo</label>
                  <select name="type" defaultValue={editingEvent?.type || 'Treino'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option>Treino</option>
                    <option>Jogo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Data</label>
                  <input required type="date" name="date" defaultValue={editingEvent?.date} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Hora</label>
                  <input required type="time" name="time" defaultValue={editingEvent?.time} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Pavilhão/Local</label>
                  <input required name="venue" defaultValue={editingEvent?.venue} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Adversário (se Jogo)</label>
                <select name="opponentId" defaultValue={editingEvent?.opponentId} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="">Nenhum / Treino</option>
                  {opponents.map(o => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
              <hr className="border-slate-100" />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Detalhes da Convocatória</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Hora Concentração</label>
                  <input type="time" name="meetingTime" defaultValue={editingEvent?.meetingTime} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Local Concentração</label>
                  <input name="meetingPlace" defaultValue={editingEvent?.meetingPlace} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Hora Saída</label>
                <input type="time" name="departureTime" defaultValue={editingEvent?.departureTime} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Evento
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {showCallUpId && showCallUp && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <div>
                <h3 className="text-lg font-bold text-indigo-900">Convocatória</h3>
                <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">
                  {showCallUp.callUpIds?.length || 0} / 14 Jogadores Selecionados
                </p>
              </div>
              <button onClick={() => setShowCallUpId(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => exportCallUp(showCallUp, 'text')} className="flex items-center justify-center gap-2 bg-emerald-500 text-white py-2 rounded-xl font-bold hover:bg-emerald-600 transition-all">
                  <MessageCircle className="w-5 h-5" /> WhatsApp
                </button>
                <button onClick={() => exportCallUp(showCallUp, 'pdf')} className="flex items-center justify-center gap-2 bg-rose-500 text-white py-2 rounded-xl font-bold hover:bg-rose-600 transition-all">
                  <Download className="w-5 h-5" /> PDF
                </button>
              </div>
              <div className="space-y-2">
                {players.map(player => {
                  const isSelected = showCallUp.callUpIds?.includes(player.id);
                  const limitReached = (showCallUp.callUpIds?.length || 0) >= 14;
                  
                  return (
                    <label 
                      key={player.id} 
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer",
                        isSelected ? "bg-indigo-50 border-indigo-200" : "bg-white border-slate-100 hover:bg-slate-50",
                        !isSelected && limitReached ? "opacity-50 grayscale cursor-not-allowed" : ""
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-xs font-bold">{player.name.charAt(0)}</div>
                        <span className="font-medium text-slate-700">{player.name}</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={isSelected} 
                        disabled={!isSelected && limitReached}
                        onChange={() => toggleCallUp(showCallUp.id, player.id)}
                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500">Nenhum evento agendado nesta época.</p>
          </div>
        ) : (
          filteredEvents.sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()).map(event => {
            const opponent = opponents.find(o => o.id === event.opponentId);
            return (
              <div key={event.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4 group">
                <div className="flex justify-between items-start">
                  <div className="flex gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-bold",
                      event.type === 'Jogo' ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"
                    )}>
                      <span className="text-[10px] uppercase leading-none">{format(parseISO(event.date), 'MMM', { locale: pt })}</span>
                      <span className="text-lg leading-none">{format(parseISO(event.date), 'dd')}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        {event.type} {opponent && <span className="text-slate-400 font-normal">vs</span>} {opponent?.name}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1"><RotateCcw className="w-3 h-3" /> {event.time}</span>
                        <span className="flex items-center gap-1"><ChevronRight className="w-3 h-3" /> {event.venue}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setShowCallUpId(event.id)} className="p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-all">
                      <ClipboardCheck className="w-5 h-5" />
                    </button>
                    <button onClick={() => setEditingEvent(event)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg">
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button onClick={() => deleteEvent(event.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-lg">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                {event.callUpIds && event.callUpIds.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">Convocados:</span>
                    {event.callUpIds.map(pid => {
                      const p = players.find(pl => pl.id === pid);
                      return p ? (
                        <div key={pid} className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-bold shrink-0 border border-white shadow-sm" title={p.name}>
                          {p.name.charAt(0)}
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}

function AttendanceTab({ attendances, setAttendances, events, players, seasonId }: { attendances: Attendance[], setAttendances: React.Dispatch<React.SetStateAction<Attendance[]>>, events: Event[], players: Player[], seasonId: string }) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'player'>('day');

  const trainingEvents = events.filter(e => e.type === 'Treino');
  const selectedEvent = trainingEvents.find(e => e.id === selectedEventId);
  const currentAttendance = attendances.find(a => a.eventId === selectedEventId);

  const toggleAttendance = (playerId: string) => {
    if (!selectedEventId) return;
    const existing = attendances.find(a => a.eventId === selectedEventId);
    if (existing) {
      const nextIds = existing.playerIds.includes(playerId)
        ? existing.playerIds.filter(id => id !== playerId)
        : [...existing.playerIds, playerId];
      setAttendances(attendances.map(a => a.id === existing.id ? { ...a, playerIds: nextIds } : a));
    } else {
      setAttendances([...attendances, {
        id: crypto.randomUUID(),
        seasonId: seasonId,
        eventId: selectedEventId,
        playerIds: [playerId],
        date: selectedEvent?.date || new Date().toISOString()
      }]);
    }
  };

  const getStats = () => {
    const now = new Date();
    let filteredAttendances = attendances;
    
    if (filter === 'week') {
      const start = startOfWeek(now);
      const end = endOfWeek(now);
      filteredAttendances = attendances.filter(a => isWithinInterval(parseISO(a.date), { start, end }));
    } else if (filter === 'month') {
      const start = startOfMonth(now);
      const end = endOfMonth(now);
      filteredAttendances = attendances.filter(a => isWithinInterval(parseISO(a.date), { start, end }));
    }

    const playerStats = players.map(p => {
      const presenceCount = filteredAttendances.filter(a => a.playerIds.includes(p.id)).length;
      const totalSessions = filteredAttendances.length;
      const percentage = totalSessions > 0 ? Math.round((presenceCount / totalSessions) * 100) : 0;
      return { ...p, presenceCount, percentage };
    });

    return playerStats.sort((a, b) => b.percentage - a.percentage);
  };

  const exportStats = () => {
    const stats = getStats();
    const doc = new jsPDF();
    doc.text(`Estatísticas de Assiduidade - ${filter.toUpperCase()}`, 20, 20);
    (doc as any).autoTable({
      startY: 30,
      head: [['Jogador', 'Presenças', 'Percentagem']],
      body: stats.map(s => [s.name, s.presenceCount, `${s.percentage}%`]),
    });
    doc.save(`assiduidade_${filter}.pdf`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Assiduidade</h2>
        <div className="flex gap-2">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value as any)}
            className="text-xs font-bold bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none"
          >
            <option value="day">Dia</option>
            <option value="week">Semana</option>
            <option value="month">Mês</option>
          </select>
          <button onClick={exportStats} className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100">
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Treino</label>
          <select 
            className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            onChange={(e) => setSelectedEventId(e.target.value)}
            value={selectedEventId || ''}
          >
            <option value="">Escolha um treino...</option>
            {trainingEvents.map(e => (
              <option key={e.id} value={e.id}>{format(parseISO(e.date), 'dd/MM')} - {e.venue} ({e.time})</option>
            ))}
          </select>
        </div>

        {selectedEventId && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-900">Marcação de Presenças</h3>
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">
                {currentAttendance?.playerIds.length || 0} / {players.length} Presentes
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {players.map(player => (
                <button
                  key={player.id}
                  onClick={() => toggleAttendance(player.id)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border transition-all text-left",
                    currentAttendance?.playerIds.includes(player.id)
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-md"
                      : "bg-white border-slate-100 text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                    currentAttendance?.playerIds.includes(player.id) ? "bg-white/20" : "bg-slate-100"
                  )}>
                    {player.name.charAt(0)}
                  </div>
                  <span className="text-sm font-bold truncate">{player.name}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-900 mb-4">Estatísticas de Assiduidade</h3>
          <div className="space-y-4">
            {getStats().map(stat => (
              <div key={stat.id} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">{stat.name}</span>
                  <span className="text-indigo-600">{stat.percentage}% ({stat.presenceCount} sessões)</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: `${stat.percentage}%` }} 
                    className="h-full bg-indigo-500 rounded-full" 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MatchTab({ matchStats, setMatchStats, events, players, opponents, seasonId }: { matchStats: MatchStats[], setMatchStats: React.Dispatch<React.SetStateAction<MatchStats[]>>, events: Event[], players: Player[], opponents: Opponent[], seasonId: string }) {
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [startingFive, setStartingFive] = useState<string[]>([]);

  const matches = events.filter(e => e.type === 'Jogo');
  const currentMatch = matches.find(m => m.id === selectedMatchId);
  const currentStats = matchStats.find(s => s.eventId === selectedMatchId);
  const currentOpponent = opponents.find(o => o.id === currentMatch?.opponentId);

  useEffect(() => {
    let interval: any;
    if (isRunning) {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addStat = (type: MatchStats['events'][0]['type'], playerId?: string) => {
    if (!selectedMatchId) return;
    const minute = Math.floor(timer / 60);
    const newEvent = { minute, type, playerId };
    
    const existing = matchStats.find(s => s.eventId === selectedMatchId);
    if (existing) {
      setMatchStats(matchStats.map(s => s.eventId === selectedMatchId ? { ...s, events: [...s.events, newEvent] } : s));
    } else {
      setMatchStats([...matchStats, {
        id: crypto.randomUUID(),
        seasonId: seasonId,
        eventId: selectedMatchId,
        startingFiveIds: startingFive,
        events: [newEvent]
      }]);
    }
  };

  const toggleStartingFive = (playerId: string) => {
    setStartingFive(prev => 
      prev.includes(playerId) ? prev.filter(id => id !== playerId) : (prev.length < 5 ? [...prev, playerId] : prev)
    );
  };

  const getStatCount = (type: MatchStats['events'][0]['type']) => {
    return currentStats?.events.filter(e => e.type === type).length || 0;
  };

  const exportMatchStats = () => {
    if (!currentMatch) return;
    const doc = new jsPDF();
    doc.text(`Estatísticas de Jogo: ${currentOpponent?.name || 'Sem Adversário'}`, 20, 20);
    doc.text(`Data: ${currentMatch.date}`, 20, 30);
    
    const summary = [
      ['Golos', getStatCount('golo')],
      ['Remates', getStatCount('remate')],
      ['Desarmes', getStatCount('desarme')],
      ['Faltas Feitas', getStatCount('falta_feita')],
      ['Faltas Sofridas', getStatCount('falta_sofrida')],
    ];

    (doc as any).autoTable({
      startY: 40,
      head: [['Estatística', 'Total']],
      body: summary,
    });

    doc.text('Cronologia de Eventos', 20, (doc as any).lastAutoTable.finalY + 10);
    (doc as any).autoTable({
      startY: (doc as any).lastAutoTable.finalY + 15,
      head: [['Minuto', 'Evento', 'Jogador']],
      body: currentStats?.events.map(e => [
        `${e.minute}'`, 
        e.type.replace('_', ' ').toUpperCase(), 
        players.find(p => p.id === e.playerId)?.name || '-'
      ]) || [],
    });

    doc.save(`jogo_${currentOpponent?.name || 'jogo'}_${currentMatch.date}.pdf`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Área de Jogo</h2>
        {selectedMatchId && (
          <button onClick={exportMatchStats} className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100">
            <Download className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Jogo</label>
          <select 
            className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            onChange={(e) => setSelectedMatchId(e.target.value)}
            value={selectedMatchId || ''}
          >
            <option value="">Escolha um jogo...</option>
            {matches.map(e => {
              const opp = opponents.find(o => o.id === e.opponentId);
              return (
                <option key={e.id} value={e.id}>{format(parseISO(e.date), 'dd/MM')} vs {opp?.name || 'Sem Adversário'}</option>
              );
            })}
          </select>
        </div>

        {selectedMatchId && (
          <>
            {/* Timer Section */}
            <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col items-center gap-4">
              <div className="text-6xl font-mono font-bold tracking-tighter tabular-nums">
                {formatTime(timer)}
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setIsRunning(!isRunning)}
                  className={cn(
                    "p-4 rounded-full transition-all",
                    isRunning ? "bg-rose-500 hover:bg-rose-600" : "bg-emerald-500 hover:bg-emerald-600"
                  )}
                >
                  {isRunning ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
                </button>
                <button 
                  onClick={() => { setTimer(0); setIsRunning(false); }}
                  className="p-4 bg-slate-700 rounded-full hover:bg-slate-600 transition-all"
                >
                  <RotateCcw className="w-8 h-8" />
                </button>
              </div>
            </div>

            {/* Starting Five */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-900 mb-4">5 Inicial ({startingFive.length}/5)</h3>
              <div className="flex flex-wrap gap-2">
                {players.map(player => (
                  <button
                    key={player.id}
                    onClick={() => toggleStartingFive(player.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold border transition-all",
                      startingFive.includes(player.id)
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {player.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Golos', type: 'golo', color: 'bg-emerald-500' },
                { label: 'Remates', type: 'remate', color: 'bg-indigo-500' },
                { label: 'Desarmes', type: 'desarme', color: 'bg-amber-500' },
                { label: 'Faltas Feitas', type: 'falta_feita', color: 'bg-rose-500' },
                { label: 'Faltas Sofridas', type: 'falta_sofrida', color: 'bg-sky-500' },
              ].map(stat => (
                <div key={stat.type} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-3">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{stat.label}</span>
                  <span className="text-3xl font-bold text-slate-900">{getStatCount(stat.type as any)}</span>
                  <div className="flex gap-2 w-full">
                    <button 
                      onClick={() => addStat(stat.type as any)}
                      className={cn("flex-1 py-2 rounded-xl text-white font-bold shadow-sm active:scale-95 transition-all", stat.color)}
                    >
                      +1
                    </button>
                    <button 
                      onClick={() => {
                        const existing = matchStats.find(s => s.eventId === selectedMatchId);
                        if (existing) {
                          const lastIdx = [...existing.events].reverse().findIndex(e => e.type === stat.type);
                          if (lastIdx !== -1) {
                            const actualIdx = existing.events.length - 1 - lastIdx;
                            const nextEvents = existing.events.filter((_, i) => i !== actualIdx);
                            setMatchStats(matchStats.map(s => s.eventId === selectedMatchId ? { ...s, events: nextEvents } : s));
                          }
                        }
                      }}
                      className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-400 font-bold hover:bg-slate-200 active:scale-95 transition-all"
                    >
                      -1
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Events */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-900 mb-4">Cronologia</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {currentStats?.events.slice().reverse().map((e, i) => (
                  <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded-lg">
                    <span className="font-mono font-bold text-indigo-600">{e.minute}'</span>
                    <span className="font-bold uppercase text-slate-700">{e.type.replace('_', ' ')}</span>
                    <span className="text-slate-400">{players.find(p => p.id === e.playerId)?.name || '-'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
