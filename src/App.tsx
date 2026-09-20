/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Calendar, ClipboardCheck, Trophy, Plus, Trash2, Edit3, Save, X, Phone, Mail, ChevronRight, Play, Pause, RotateCcw, Download, MessageCircle, Upload, Database, ShieldCheck, AlertTriangle, CheckCircle2, LogIn, LogOut, UserCog, LayoutDashboard, TrendingUp, Award, Clock, AlertCircle, Shirt, MoreHorizontal, Settings, Info, Eye, EyeOff, DollarSign, Search, Shield, UserPlus, UserMinus, CheckSquare } from 'lucide-react';
import { format, differenceInYears, parseISO, startOfWeek, endOfWeek, isWithinInterval, startOfMonth, endOfMonth, isAfter, isBefore, getMonth, addMonths } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Player, Event, Attendance, MatchStats, Position, PreferredFoot, EventType, Season, Opponent, User, Role, MemberCategory, StaffRole, SmtpConfig, EquipmentRecord, ClothingSize, EquipmentItem, AttendanceStatus, Club, Team, Escalao, PlayerReport, AppPermissions, Gender } from './types';
import { Language, translations } from './translations';
import { cn } from './lib/utils';
import { Finances } from './components/Finances';
import { PlanteisTab } from './components/PlanteisTab';
import { GoogleWorkspaceHub } from './components/GoogleWorkspaceHub';
import { CallUpGmailModal } from './components/CallUpGmailModal';
import { googleSignIn, testFirestoreConnection, GoogleCalendarService, GoogleTasksService, auth } from './lib/firebase';
import { FORMATION_ESCALOES, getAllowedEscaloesForPlayer, estimateNaturalEscalao, ALL_ESCALOES } from './utils/escalaoRules';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// --- Components ---

function ConfigTab({ clubs, setClubs, activeClubId, seasons, setSeasons, activeSeasonId, setActiveSeasonId, permissions, setPermissions, teams, setTeams, t }: {
  clubs: Club[],
  setClubs: React.Dispatch<React.SetStateAction<Club[]>>,
  activeClubId: string | null,
  seasons: Season[],
  setSeasons: React.Dispatch<React.SetStateAction<Season[]>>,
  activeSeasonId: string,
  setActiveSeasonId: React.Dispatch<React.SetStateAction<string>>,
  permissions: AppPermissions,
  setPermissions: React.Dispatch<React.SetStateAction<AppPermissions>>,
  teams: Team[],
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>,
  t: any
}) {
  const club = clubs.find(c => c.id === activeClubId);
  const [localClub, setLocalClub] = useState<Club | null>(club || null);
  const [localPermissions, setLocalPermissions] = useState<AppPermissions>(permissions);
  const [activePermRole, setActivePermRole] = useState<Role>('Treinador');

  useEffect(() => {
    if (club) setLocalClub(club);
  }, [club]);

  useEffect(() => {
    setLocalPermissions(permissions);
  }, [permissions]);

  if (!localClub) return null;

  const updateLocalClub = (updates: Partial<Club>) => {
    setLocalClub(prev => prev ? { ...prev, ...updates } : null);
  };

  const escaloes: Escalao[] = ['Petizes', 'Traquinas', 'Benjamins', 'Infantis', 'Iniciados', 'Juvenis', 'Juniores', 'Seniores', 'Veteranos', 'Juvenis Femininos', 'Juniores Femininos', 'Seniores Femininos'];

  const toggleEscalao = (esc: Escalao) => {
    const newEscaloes = localClub.activeEscaloes.includes(esc)
      ? localClub.activeEscaloes.filter(e => e !== esc)
      : [...localClub.activeEscaloes, esc];
    updateLocalClub({ activeEscaloes: newEscaloes });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      updateLocalClub({ logo: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (window.confirm('Tem a certeza que deseja guardar todas as alterações?')) {
      setClubs(prev => prev.map(c => c.id === activeClubId ? localClub : c));
      setPermissions(localPermissions);
      
      // Sincronizar equipas baseadas nos escalões ativos
      if (activeClubId) {
        const clubSeasons = seasons.filter(s => s.clubId === activeClubId);
        let newTeams: Team[] = [];
        
        clubSeasons.forEach(season => {
          localClub.activeEscaloes.forEach(escalao => {
            const teamExists = teams.some(t => t.clubId === activeClubId && t.seasonId === season.id && t.escalao === escalao);
            if (!teamExists) {
              newTeams.push({
                id: crypto.randomUUID(),
                clubId: activeClubId,
                seasonId: season.id,
                escalao: escalao as Escalao
              });
            }
          });
        });
        
        if (newTeams.length > 0) {
          setTeams(prev => [...prev, ...newTeams]);
        }
      }

      alert('Configurações guardadas com sucesso!');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          <UserCog className="w-6 h-6 text-indigo-600" />
          {t.config}
        </h2>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 border-b pb-2">{t.clubData}</h3>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">{t.clubName}</label>
                <input 
                  value={localClub.name}
                  onChange={(e) => updateLocalClub({ name: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">{t.adminEmail}</label>
                <input 
                  type="email"
                  value={localClub.adminEmail}
                  onChange={(e) => updateLocalClub({ adminEmail: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 border-b pb-2">{t.clubLogo}</h3>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden">
                  {localClub.logo ? (
                    <img src={localClub.logo} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <Trophy className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <label className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl font-bold text-sm cursor-pointer hover:bg-indigo-100 transition-all">
                  {t.upload}
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 border-b pb-2">{t.activeEscaloes}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {escaloes.map(esc => (
                <button
                  key={esc}
                  onClick={() => toggleEscalao(esc)}
                  className={cn(
                    "px-4 py-2 rounded-xl font-bold text-xs transition-all border",
                    localClub.activeEscaloes.includes(esc)
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                      : "bg-white text-slate-400 border-slate-100 hover:border-slate-200"
                  )}
                >
                  {t[esc.toLowerCase()] || esc}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 border-b pb-2">{t.activeSeason}</h3>
            <div className="flex items-center gap-4">
              <select 
                value={activeSeasonId}
                onChange={(e) => setActiveSeasonId(e.target.value)}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {seasons.filter(s => s.clubId === activeClubId).map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <p className="text-xs text-slate-500 italic">{t.seasonFormat}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mt-6">
        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          {t.permissions}
        </h3>

        <div className="flex gap-2 overflow-x-auto pb-4 mb-4 border-b border-slate-100">
          {(['Treinador', 'Jogador', 'Diretor', 'Presidente', 'Delegado'] as Role[]).map(role => (
            <button
              key={role}
              onClick={() => setActivePermRole(role)}
              type="button"
              className={cn(
                "px-4 py-2 rounded-xl font-bold text-[10px] uppercase tracking-wider whitespace-nowrap transition-all",
                activePermRole === role ? "bg-indigo-600 text-white shadow-md" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
              )}
            >
              {t[role.toLowerCase()] || role}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                <th className="pb-3 pr-4">Módulo / Menu</th>
                <th className="pb-3 px-4 text-center">{t.view}</th>
                <th className="pb-3 px-4 text-center">{t.edit}</th>
                <th className="pb-3 pl-4 text-center">{t.delete}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {Object.keys(permissions[activePermRole] || {}).map(moduleKey => (
                <tr key={moduleKey} className="group hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 pr-4 font-semibold text-slate-700 text-sm">{t[moduleKey] || moduleKey}</td>
                  <td className="py-3 px-4 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-indigo-600 rounded border-slate-200 focus:ring-indigo-500"
                      checked={localPermissions[activePermRole]?.[moduleKey]?.view || false}
                      onChange={(e) => {
                        const newPerms = JSON.parse(JSON.stringify(localPermissions));
                        if (!newPerms[activePermRole][moduleKey]) newPerms[activePermRole][moduleKey] = { view: false, edit: false, delete: false };
                        newPerms[activePermRole][moduleKey].view = e.target.checked;
                        setLocalPermissions(newPerms);
                      }}
                    />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-indigo-600 rounded border-slate-200 focus:ring-indigo-500"
                      checked={localPermissions[activePermRole]?.[moduleKey]?.edit || false}
                      onChange={(e) => {
                        const newPerms = JSON.parse(JSON.stringify(localPermissions));
                        if (!newPerms[activePermRole][moduleKey]) newPerms[activePermRole][moduleKey] = { view: false, edit: false, delete: false };
                        newPerms[activePermRole][moduleKey].edit = e.target.checked;
                        setLocalPermissions(newPerms);
                      }}
                    />
                  </td>
                  <td className="py-3 pl-4 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 text-indigo-600 rounded border-slate-200 focus:ring-indigo-500"
                      checked={localPermissions[activePermRole]?.[moduleKey]?.delete || false}
                      onChange={(e) => {
                        const newPerms = JSON.parse(JSON.stringify(localPermissions));
                        if (!newPerms[activePermRole][moduleKey]) newPerms[activePermRole][moduleKey] = { view: false, edit: false, delete: false };
                        newPerms[activePermRole][moduleKey].delete = e.target.checked;
                        setLocalPermissions(newPerms);
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center pt-6 pb-12">
        <button 
          onClick={handleSave}
          className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold shadow-xl hover:bg-slate-800 transition-all flex items-center gap-2 group"
        >
          <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
          Guardar Alterações
        </button>
      </div>
    </motion.div>
  );
}

function PlayerProfileModal({ player, onClose, t }: { player: Player, onClose: () => void, t: any }) {
  const calculateAge = (birthDate: string) => differenceInYears(new Date(), parseISO(birthDate));

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-600 text-white">
          <h3 className="text-lg font-bold">Ficha do Atleta</h3>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center font-bold text-3xl shadow-inner">
              {player.name.charAt(0)}
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-900">{player.name}</h4>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">{player.category}</p>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                  player.isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                )}>
                  {player.isActive ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase">{t.gender || 'Sexo'}</p>
              <p className="text-sm font-bold text-slate-700">{player.gender || 'Masculino'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Data de Nascimento</p>
              <p className="text-sm font-bold text-slate-700">{format(parseISO(player.birthDate), 'dd/MM/yyyy')}</p>
              <p className="text-[10px] text-slate-500">{calculateAge(player.birthDate)} anos</p>
            </div>
          </div>

          {(player.guardianName || player.guardianContact) && (
            <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Encarregado de Educação</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">{t.name || 'Nome'}</p>
                  <p className="text-sm font-bold text-slate-700">{player.guardianName || '-'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">{t.phone || 'Telemóvel'}</p>
                  <p className="text-sm font-bold text-slate-700">{player.guardianContact || '-'}</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase">{t.fifaNumber || 'Nº FIFA'}</p>
              <p className="text-sm font-bold text-slate-700">{player.fifaNumber || '-'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase">{t.afVianaNumber || 'Nº AFVIANA'}</p>
              <p className="text-sm font-bold text-slate-700">{player.afVianaNumber || '-'}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {player.category === 'Jogador' ? (
              <>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Posição</p>
                  <p className="text-sm font-bold text-slate-700">{player.position || '-'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Pé Preferido</p>
                  <p className="text-sm font-bold text-slate-700">{player.preferredFoot || '-'}</p>
                </div>
              </>
            ) : (
              <div className="space-y-1 col-span-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Cargo</p>
                <p className="text-sm font-bold text-slate-700">{player.staffRole || '-'}</p>
              </div>
            )}
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-50 rounded-lg">
                <Phone className="w-4 h-4 text-slate-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Telemóvel</p>
                <p className="text-sm font-bold text-slate-700">{player.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-50 rounded-lg">
                <Mail className="w-4 h-4 text-slate-400" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                <p className="text-sm font-bold text-slate-700">{player.email}</p>
              </div>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-full bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all"
          >
            Fechar
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('futsal_lang');
    return (saved as Language) || 'pt';
  });
  const t = translations[lang];

  const [activeTab, setActiveTab] = useState<'dashboard' | 'squad' | 'agenda' | 'attendance' | 'match' | 'opponents' | 'users' | 'config' | 'reports' | 'finances' | 'equipment'>('dashboard');
  const [showPassword, setShowPassword] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('futsal_current_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [globalViewingPlayer, setGlobalViewingPlayer] = useState<Player | null>(null);
  
  const [clubs, setClubs] = useState<Club[]>(() => {
    const saved = localStorage.getItem('futsal_clubs');
    return saved ? JSON.parse(saved) : [{ 
      id: 'default_club', 
      name: 'Arcas Academia de Futsal', 
      adminEmail: 'coordenador@arcasacademiadefutsal.pt',
      activeSeasonId: 'default_season',
      activeEscaloes: ['Petizes', 'Traquinas', 'Benjamins', 'Infantis', 'Iniciados', 'Juvenis', 'Juniores', 'Seniores']
    }];
  });

  const [teams, setTeams] = useState<Team[]>(() => {
    const saved = localStorage.getItem('futsal_teams');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeClubId, setActiveClubId] = useState<string | null>(() => {
    const saved = localStorage.getItem('futsal_active_club_id');
    return saved || 'default_club';
  });

  const [activeTeamId, setActiveTeamId] = useState<string | null>(() => {
    const saved = localStorage.getItem('futsal_active_team_id');
    return saved || null;
  });

  const DEFAULT_SYSTEM_USERS: User[] = [
    { id: 'admin', name: 'Coordenador Geral', email: 'coordenador@arcasacademiadefutsal.pt', password: 'Pioneiro1#', role: 'Coordenador', clubId: 'default_club', isActive: true },
    { id: 'coach1', name: 'Treinador Principal', email: 'arcasfutsal@gmail.com', password: 'Arcas123++', role: 'Treinador', clubId: 'default_club', isActive: true },
    { id: 'matus_dados', name: 'Matus Dados', email: 'matus.dados@gmail.com', password: 'Arcas123++', role: 'Treinador', clubId: 'default_club', isActive: true, escaloes: ['Seniores'] },
    { id: 'coach_iniciados', name: 'Treinador Iniciados', email: 'iniciados@arcasacademiadefutsal.pt', password: 'Arcas123##', role: 'Treinador', clubId: 'default_club', isActive: true, escaloes: ['Iniciados'] },
    { id: 'coach_benjamins', name: 'Treinador Benjamins', email: 'benjamins@arcasacademiadefutsal.pt', password: 'Arcas123$$', role: 'Treinador', clubId: 'default_club', isActive: true, escaloes: ['Benjamins'] }
  ];

  const [users, setUsers] = useState<User[]>(DEFAULT_SYSTEM_USERS);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users');
        if (response.ok) {
          const data = await response.json();
          if (data.length === 0) {
            // Seed defaults if empty
            for (const user of DEFAULT_SYSTEM_USERS) {
              await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(user)
              });
            }
            setUsers(DEFAULT_SYSTEM_USERS);
          } else {
            setUsers(data);
            // Sync currentUser with database if logged in
            setCurrentUser(curr => {
              if (!curr) return null;
              const matched = data.find((u: User) => u.email.toLowerCase() === curr.email.toLowerCase());
              return matched ? { ...curr, ...matched } : curr;
            });
          }
        }
      } catch (error) {
        console.error('Failed to fetch users:', error);
      }
    };
    fetchUsers();
  }, []);

  const [seasons, setSeasons] = useState<Season[]>(() => {
    const saved = localStorage.getItem('futsal_seasons');
    return saved ? JSON.parse(saved) : [{ id: 'default_season', clubId: 'default_club', name: '2025/2026', isActive: true }];
  });

  const [activeSeasonId, setActiveSeasonId] = useState<string>(() => {
    const active = seasons.find(s => s.isActive && s.clubId === activeClubId);
    return active ? active.id : (seasons.find(s => s.clubId === activeClubId)?.id || 'default_season');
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
  const [equipmentRecords, setEquipmentRecords] = useState<EquipmentRecord[]>(() => {
    const saved = localStorage.getItem('futsal_equipment_records');
    return saved ? JSON.parse(saved) : [];
  });
  const [reports, setReports] = useState<PlayerReport[]>(() => {
    const saved = localStorage.getItem('futsal_reports');
    return saved ? JSON.parse(saved) : [];
  });

  const [permissions, setPermissions] = useState<AppPermissions>(() => {
    const saved = localStorage.getItem('futsal_permissions');
    const parsedSaved = saved ? JSON.parse(saved) : {};

    const roles: Role[] = ['Coordenador', 'Treinador', 'Jogador', 'Diretor', 'Presidente', 'Delegado'];
    const tabs = ['dashboard', 'planteis', 'squad', 'agenda', 'attendance', 'match', 'reports', 'equipment', 'opponents', 'users', 'config', 'finances', 'google_workspace'];
    
    const defaults: AppPermissions = {};
    roles.forEach(role => {
      defaults[role] = {};
      tabs.forEach(tab => {
        // Coordenador and Presidente have all permissions by default
        if (role === 'Coordenador' || role === 'Presidente') {
          defaults[role][tab] = { view: true, edit: true, delete: true };
        } else if (role === 'Diretor') {
          const staffAllowed = ['dashboard', 'planteis', 'squad', 'agenda', 'attendance', 'match', 'reports', 'equipment', 'opponents', 'finances', 'google_workspace'];
          defaults[role][tab] = { 
            view: staffAllowed.includes(tab), 
            edit: staffAllowed.includes(tab) && !['opponents'].includes(tab),
            delete: false 
          };
        } else if (role === 'Jogador') {
          // Player has very limited view-only access
          const allowed = ['dashboard', 'agenda', 'equipment', 'match', 'reports', 'google_workspace'];
          defaults[role][tab] = { 
            view: allowed.includes(tab), 
            edit: false, 
            delete: false 
          };
        } else {
          // Others have some view/edit, no delete usually
          const staffAllowed = ['dashboard', 'planteis', 'squad', 'agenda', 'attendance', 'match', 'reports', 'equipment', 'opponents', 'google_workspace'];
          defaults[role][tab] = { 
            view: staffAllowed.includes(tab), 
            edit: staffAllowed.includes(tab) && !['opponents'].includes(tab),
            delete: false 
          };
        }
      });
    });

    // Merge saved permissions, keeping defaults for missing keys (like new tabs)
    if (saved) {
      Object.keys(parsedSaved).forEach(role => {
        if (defaults[role]) {
          Object.keys(parsedSaved[role]).forEach(tab => {
            if (defaults[role][tab]) {
              defaults[role][tab] = parsedSaved[role][tab];
            }
          });
        }
      });
    }

    return defaults;
  });

  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig>(() => {
    const saved = localStorage.getItem('futsal_smtp_config');
    return saved ? JSON.parse(saved) : {
      host: '',
      port: 587,
      user: '',
      pass: '',
      secure: false,
      fromName: 'Futsal Manager',
      fromEmail: ''
    };
  });

  const [integrityReport, setIntegrityReport] = useState<{
    status: 'ok' | 'warning' | 'error';
    checks: { name: string; status: 'pass' | 'fail' | 'warn'; message: string }[];
    timestamp: string;
  } | null>(null);

  const runIntegrityCheck = () => {
    const checks: { name: string; status: 'pass' | 'fail' | 'warn'; message: string }[] = [];
    let overallStatus: 'ok' | 'warning' | 'error' = 'ok';

    const addCheck = (name: string, status: 'pass' | 'fail' | 'warn', message: string) => {
      checks.push({ name, status, message });
      if (status === 'fail') overallStatus = 'error';
      if (status === 'warn' && overallStatus === 'ok') overallStatus = 'warning';
    };

    // 1. Data Structure Checks
    const keys = ['futsal_users', 'futsal_seasons', 'futsal_players', 'futsal_events', 'futsal_opponents', 'futsal_attendances', 'futsal_match_stats'];
    keys.forEach(key => {
      if (!localStorage.getItem(key)) {
        addCheck(`Estrutura: ${key}`, 'warn', 'Chave não encontrada no armazenamento local.');
      } else {
        try {
          JSON.parse(localStorage.getItem(key) || '');
          addCheck(`Estrutura: ${key}`, 'pass', 'Formato JSON válido.');
        } catch (e) {
          addCheck(`Estrutura: ${key}`, 'fail', 'Erro ao processar dados (JSON inválido).');
        }
      }
    });

    // 2. Referential Integrity
    // Events -> Opponents
    const orphanedEvents = events.filter(e => e.opponentId && !opponents.find(o => o.id === e.opponentId));
    if (orphanedEvents.length > 0) {
      addCheck('Integridade: Eventos', 'warn', `${orphanedEvents.length} eventos referenciam adversários inexistentes.`);
    } else {
      addCheck('Integridade: Eventos', 'pass', 'Todos os adversários referenciados existem.');
    }

    // Attendances -> Events/Players
    const orphanedAttendances = attendances.filter(a => !events.find(e => e.id === a.eventId));
    if (orphanedAttendances.length > 0) {
      addCheck('Integridade: Assiduidade', 'warn', `${orphanedAttendances.length} registos referenciam eventos inexistentes.`);
    } else {
      addCheck('Integridade: Assiduidade', 'pass', 'Todos os eventos de assiduidade existem.');
    }

    // MatchStats -> Events/Players
    const orphanedStats = matchStats.filter(s => !events.find(e => e.id === s.eventId) || !players.find(p => p.id === s.playerId));
    if (orphanedStats.length > 0) {
      addCheck('Integridade: Estatísticas', 'warn', `${orphanedStats.length} registos de estatísticas órfãos encontrados.`);
    } else {
      addCheck('Integridade: Estatísticas', 'pass', 'Todas as estatísticas estão ligadas a eventos e jogadores válidos.');
    }

    // 3. Uniqueness
    const checkUniqueness = (arr: any[], name: string) => {
      const ids = arr.map(i => i.id);
      const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
      if (duplicates.length > 0) {
        addCheck(`Unicidade: ${name}`, 'fail', `IDs duplicados encontrados: ${duplicates.join(', ')}`);
      } else {
        addCheck(`Unicidade: ${name}`, 'pass', `Todos os IDs de ${name} são únicos.`);
      }
    };
    checkUniqueness(users, 'Utilizadores');
    checkUniqueness(players, 'Jogadores');
    checkUniqueness(events, 'Eventos');
    checkUniqueness(seasons, 'Épocas');

    // 4. Mandatory Users
    const coordinator = users.find(u => u.email === 'coordenador@arcasacademiadefutsal.pt');
    if (!coordinator) {
      addCheck('Segurança: Coordenador', 'fail', 'Utilizador coordenador padrão não encontrado.');
    } else {
      addCheck('Segurança: Coordenador', 'pass', 'Coordenador padrão presente.');
    }

    setIntegrityReport({
      status: overallStatus,
      checks,
      timestamp: new Date().toISOString()
    });
  };

  useEffect(() => {
    const autoCheck = localStorage.getItem('futsal_auto_integrity_check') === 'true';
    if (autoCheck) {
      runIntegrityCheck();
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('futsal_clubs', JSON.stringify(clubs));
  }, [clubs]);

  useEffect(() => {
    localStorage.setItem('futsal_teams', JSON.stringify(teams));
  }, [teams]);

  useEffect(() => {
    if (activeClubId) localStorage.setItem('futsal_active_club_id', activeClubId);
    else localStorage.removeItem('futsal_active_club_id');
  }, [activeClubId]);

  useEffect(() => {
    if (activeTeamId) localStorage.setItem('futsal_active_team_id', activeTeamId);
    else localStorage.removeItem('futsal_active_team_id');
  }, [activeTeamId]);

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
    localStorage.setItem('futsal_equipment_records', JSON.stringify(equipmentRecords));
  }, [equipmentRecords]);

  useEffect(() => {
    localStorage.setItem('futsal_reports', JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem('futsal_permissions', JSON.stringify(permissions));
  }, [permissions]);



  useEffect(() => {
    localStorage.setItem('futsal_smtp_config', JSON.stringify(smtpConfig));
  }, [smtpConfig]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('futsal_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('futsal_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('futsal_lang', lang);
  }, [lang]);

  const tabs = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'planteis', label: t.planteis || 'Plantéis', icon: Shield },
    { id: 'squad', label: t.squad, icon: Users },
    { id: 'agenda', label: t.agenda, icon: Calendar },
    { id: 'attendance', label: t.attendance, icon: ClipboardCheck },
    { id: 'match', label: t.match, icon: Trophy },
    { id: 'reports', label: t.reports, icon: Award },
    { id: 'equipment', label: t.equipment, icon: Shirt },
    { id: 'opponents', label: t.opponents, icon: Users },
    { id: 'finances', label: 'Finanças', icon: DollarSign },
    { id: 'google_workspace', label: t.google_workspace || 'Google & Gmail', icon: Mail },
  ].filter(tab => {
    if (!currentUser) return false;
    const rolePermissions = permissions[currentUser.role];
    return rolePermissions?.[tab.id]?.view;
  });

  if (['Coordenador', 'Presidente'].includes(currentUser?.role || '')) {
    if (permissions[currentUser.role]?.users?.view) {
      tabs.push({ id: 'users', label: t.users, icon: UserCog });
    }
    if (permissions[currentUser.role]?.config?.view) {
      tabs.push({ id: 'config', label: t.config, icon: LayoutDashboard });
    }
  }

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string)?.trim().toLowerCase();
    const password = (formData.get('password') as string)?.trim();

    // Check regular users
    const user = users.find(u => u.email.toLowerCase() === email && u.password === password);
    if (user) {
      setCurrentUser(user);
      const userClubId = user.clubId || 'default_club';
      setActiveClubId(userClubId);
      
      // Determine user's teams in the active season
      const possibleTeams = teams.filter(t => 
        t.seasonId === activeSeasonId && 
        t.clubId === userClubId && 
        ((user.teamIds && user.teamIds.includes(t.id)) || 
         (user.escaloes && user.escaloes.includes(t.escalao as Escalao)))
      );

      // If user has only one team, select it automatically
      if (possibleTeams.length === 1) {
        setActiveTeamId(possibleTeams[0].id);
      } else {
        setActiveTeamId(null); // Will trigger selection screen
      }
      return;
    }

    // Check players
    const player = players.find(p => p.email.toLowerCase() === email);
    if (player) {
      // Password is birthDate in DDMMAAAA format
      const [year, month, day] = player.birthDate.split('-');
      const expectedPassword = `${day}${month}${year}`;
      
      if (password === expectedPassword) {
        setCurrentUser({
          id: player.id,
          name: player.name,
          email: player.email,
          role: 'Jogador',
          playerId: player.id,
          clubId: player.clubId,
          teamIds: [player.teamId]
        });
        setActiveClubId(player.clubId);
        setActiveTeamId(player.teamId);
        return;
      }
    }

    alert('Credenciais inválidas');
  };

  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const handleGoogleLogin = async () => {
    setIsGoogleSigningIn(true);
    try {
      const res = await googleSignIn();
      if (!res?.user) return;
      const gEmail = res.user.email?.toLowerCase() || '';

      // Check existing user
      let matchedUser = users.find(u => u.email.toLowerCase() === gEmail);
      if (!matchedUser && (gEmail === 'matus.dados@gmail.com' || gEmail.includes('admin') || gEmail.includes('coordenador'))) {
        matchedUser = {
          id: res.user.uid,
          name: res.user.displayName || 'Coordenador Google',
          email: gEmail,
          password: '',
          role: 'Coordenador',
          clubId: activeClubId || 'default_club'
        };
        setUsers(prev => [...prev.filter(u => u.email.toLowerCase() !== gEmail), matchedUser!]);
      } else if (!matchedUser) {
        const matchedPlayer = players.find(p => p.email.toLowerCase() === gEmail);
        if (matchedPlayer) {
          matchedUser = {
            id: matchedPlayer.id,
            name: matchedPlayer.name,
            email: matchedPlayer.email,
            role: 'Jogador',
            playerId: matchedPlayer.id,
            clubId: matchedPlayer.clubId,
            teamIds: [matchedPlayer.teamId]
          };
        } else {
          matchedUser = {
            id: res.user.uid,
            name: res.user.displayName || 'Membro Google',
            email: gEmail,
            password: '',
            role: 'Treinador',
            clubId: activeClubId || 'default_club'
          };
          setUsers(prev => [...prev, matchedUser!]);
        }
      }

      setCurrentUser(matchedUser);
      const userClubId = matchedUser.clubId || 'default_club';
      setActiveClubId(userClubId);
    } catch (err: any) {
      console.error('Falha no login Google:', err);
      alert(err.message || 'Erro ao autenticar com a conta Google.');
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('squad');
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md relative"
        >
          <div className="absolute top-6 right-6 flex gap-2">
            <button 
              onClick={() => setLang('pt')}
              className={cn(
                "w-8 h-8 flex items-center justify-center rounded-full border transition-all",
                lang === 'pt' ? "border-indigo-600 bg-indigo-50" : "border-slate-100 hover:bg-slate-50"
              )}
              title="Português"
            >
              <span className="text-lg">🇵🇹</span>
            </button>
            <button 
              onClick={() => setLang('fr')}
              className={cn(
                "w-8 h-8 flex items-center justify-center rounded-full border transition-all",
                lang === 'fr' ? "border-indigo-600 bg-indigo-50" : "border-slate-100 hover:bg-slate-50"
              )}
              title="Français"
            >
              <span className="text-lg">🇫🇷</span>
            </button>
          </div>

          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-indigo-200">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{t.loginTitle}</h1>
            <p className="text-slate-500 text-sm">{t.loginSubtitle}</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">{t.email}</label>
              <input 
                required 
                type="email" 
                name="email" 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="exemplo@futsal.com"
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-semibold text-slate-700 mb-1">{t.password}</label>
              <input 
                required 
                type={showPassword ? "text" : "password"} 
                name="password" 
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all pr-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-9 text-slate-400 hover:text-indigo-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <button 
              type="submit" 
              className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <LogIn className="w-5 h-5" />
              {t.loginButton}
            </button>

            <div className="relative my-3 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full"></div>
              <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                ou
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleSigningIn}
              className="w-full bg-white hover:bg-slate-50 text-slate-700 font-bold py-3.5 px-4 rounded-xl border border-slate-300 shadow-xs transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span className="text-xs">{isGoogleSigningIn ? 'A autenticar com Google...' : 'Entrar com Conta Google'}</span>
            </button>
          </form>
          
          <div className="mt-8 pt-6 border-t border-slate-100 text-center space-y-4">
            <button 
              onClick={() => {
                if (confirm(t.resetConfirm)) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              className="text-[10px] text-slate-300 hover:text-rose-400 transition-colors uppercase font-bold"
            >
              {t.resetData}
            </button>
          </div>
        </motion.div>
        
        <div className="mt-8 text-center">
          <p className="text-[10px] text-slate-500 font-medium tracking-wider">
            {t.pioneiro_copyright}
          </p>
        </div>
      </div>
    );
  }

  const userTeams = teams.filter(t => 
    t.seasonId === activeSeasonId && 
    t.clubId === activeClubId && 
    ((currentUser.teamIds && currentUser.teamIds.includes(t.id)) || 
     (currentUser.escaloes && currentUser.escaloes.includes(t.escalao as Escalao)))
  );

  const isGlobalAdmin = ['Coordenador', 'Presidente'].includes(currentUser.role);
  const visibleTeams = isGlobalAdmin 
    ? teams.filter(t => t.clubId === activeClubId && t.seasonId === activeSeasonId) 
    : userTeams;

  if (!activeTeamId && !isGlobalAdmin) {
    
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md text-center">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Users className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.selectTeam}</h2>
          <p className="text-slate-500 text-sm mb-8">{t.welcome}, {currentUser.name}</p>

          <div className="grid gap-3">
            {userTeams.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">{t.noTeamsFound}</p>
              </div>
            ) : (
              userTeams.map(team => (
                <button
                  key={team.id}
                  onClick={() => setActiveTeamId(team.id)}
                  className="w-full p-4 bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-200 rounded-2xl transition-all flex items-center justify-between group"
                >
                  <span className="font-bold text-slate-700 group-hover:text-indigo-600">{t[team.escalao.toLowerCase()] || team.escalao}</span>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-400" />
                </button>
              ))
            )}
            <button 
              onClick={handleLogout}
              className="mt-4 text-slate-400 hover:text-rose-600 font-bold text-xs uppercase tracking-widest"
            >
              {t.logout}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const activeSeason = seasons.find(s => s.id === activeSeasonId);

  const addSeason = () => {
    const currentSeason = seasons.find(s => s.id === activeSeasonId);
    let suggestedName = '';
    if (currentSeason && currentSeason.name.includes('/')) {
      const [start, end] = currentSeason.name.split('/').map(Number);
      if (!isNaN(start) && !isNaN(end)) {
        suggestedName = `${start + 1}/${end + 1}`;
      }
    }
    
    const name = prompt('Nome da nova época (ex: 2026/2027):', suggestedName);
    if (name) {
      const newSeason: Season = { id: crypto.randomUUID(), clubId: activeClubId || 'default_club', name, isActive: false };
      setSeasons([...seasons, newSeason]);
      
      const currentClub = clubs.find(c => c.id === (activeClubId || 'default_club'));
      if (currentClub && currentClub.activeEscaloes) {
        const newTeams = currentClub.activeEscaloes.map(escalao => ({
          id: crypto.randomUUID(),
          clubId: currentClub.id,
          seasonId: newSeason.id,
          escalao: escalao as Escalao
        }));
        setTeams(prev => [...prev, ...newTeams]);
      }
    }
  };

  const filteredPlayers = players.filter(p => p.seasonId === activeSeasonId && p.clubId === activeClubId && (!activeTeamId || p.teamId === activeTeamId || (p.teamIds && p.teamIds.includes(activeTeamId))));
  const filteredEvents = events.filter(e => e.seasonId === activeSeasonId && e.clubId === activeClubId && (!activeTeamId || e.teamId === activeTeamId));
  const filteredAttendances = attendances.filter(a => a.seasonId === activeSeasonId && a.clubId === activeClubId && (!activeTeamId || a.teamId === activeTeamId));
  const filteredMatchStats = matchStats.filter(s => s.seasonId === activeSeasonId && s.clubId === activeClubId && (!activeTeamId || s.teamId === activeTeamId));
  const filteredOpponents = opponents.filter(o => o.clubId === activeClubId);
  const filteredEquipmentRecords = equipmentRecords.filter(r => r.clubId === activeClubId);

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              {activeClubId && clubs.find(c => c.id === activeClubId)?.logo ? (
                <img src={clubs.find(c => c.id === activeClubId)?.logo} alt="Logo" className="w-8 h-8 object-contain" referrerPolicy="no-referrer" />
              ) : (
                <Trophy className="w-6 h-6 text-indigo-600" />
              )}
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {activeClubId ? clubs.find(c => c.id === activeClubId)?.name : 'Futsal Manager'}
              </h1>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <select 
                value={activeSeasonId} 
                onChange={(e) => setActiveSeasonId(e.target.value)}
                className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase outline-none border-none cursor-pointer"
              >
                {seasons.filter(s => s.clubId === activeClubId).map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              {activeTeamId && (
                <select
                  value={activeTeamId}
                  onChange={(e) => setActiveTeamId(e.target.value)}
                  className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full uppercase outline-none border-none cursor-pointer"
                >
                  {visibleTeams.map(t => (
                    <option key={t.id} value={t.id}>{t.escalao}</option>
                  ))}
                  {isGlobalAdmin && <option value="">{t.all_teams || 'Todas as Equipas'}</option>}
                </select>
              )}
              {!activeTeamId && isGlobalAdmin && (
                <select
                  value=""
                  onChange={(e) => setActiveTeamId(e.target.value)}
                  className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase outline-none border-none cursor-pointer"
                >
                  <option value="">{t.all_teams || 'Todas as Equipas'}</option>
                  {visibleTeams.map(t => (
                    <option key={t.id} value={t.id}>{t.escalao}</option>
                  ))}
                </select>
              )}
              {isGlobalAdmin && (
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
            <div className="flex gap-1">
              <button 
                onClick={() => setLang('pt')}
                className={cn(
                  "w-6 h-6 flex items-center justify-center rounded-full border transition-all text-xs",
                  lang === 'pt' ? "border-indigo-600 bg-indigo-50" : "border-slate-100 hover:bg-slate-50"
                )}
              >
                🇵🇹
              </button>
              <button 
                onClick={() => setLang('fr')}
                className={cn(
                  "w-6 h-6 flex items-center justify-center rounded-full border transition-all text-xs",
                  lang === 'fr' ? "border-indigo-600 bg-indigo-50" : "border-slate-100 hover:bg-slate-50"
                )}
              >
                🇫🇷
              </button>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
              title={t.logout}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <div key="dashboard">
              <DashboardTab 
                players={filteredPlayers} 
                events={filteredEvents} 
                matchStats={filteredMatchStats} 
                attendances={filteredAttendances}
                opponents={filteredOpponents}
                setActiveTab={setActiveTab}
                onViewPlayer={setGlobalViewingPlayer}
                t={t}
              />
            </div>
          )}
          {activeTab === 'planteis' && (
            <div key="planteis">
              <PlanteisTab
                players={players}
                setPlayers={setPlayers}
                users={users}
                setUsers={setUsers}
                clubs={clubs}
                activeClubId={activeClubId}
                seasons={seasons}
                activeSeasonId={activeSeasonId}
                teams={teams}
                setTeams={setTeams}
                currentUser={currentUser}
                onViewPlayer={setGlobalViewingPlayer}
                t={t}
              />
            </div>
          )}
          {activeTab === 'squad' && (
            <div key="squad">
              <SquadTab 
                players={players} 
                setPlayers={setPlayers} 
                users={users}
                setUsers={setUsers}
                seasons={seasons} 
                teams={teams}
                seasonId={activeSeasonId} 
                clubId={activeClubId}
                teamId={activeTeamId}
                userRole={currentUser.role} 
                t={t} 
              />
            </div>
          )}
          {activeTab === 'agenda' && (
            <div key="agenda">
              <AgendaTab 
                events={events} 
                setEvents={setEvents} 
                players={filteredPlayers} 
                opponents={filteredOpponents} 
                seasonId={activeSeasonId} 
                clubId={activeClubId}
                teamId={activeTeamId}
                userRole={currentUser.role}
                equipmentRecords={filteredEquipmentRecords}
                smtpConfig={smtpConfig}
                onViewPlayer={setGlobalViewingPlayer}
                t={t}
              />
            </div>
          )}
          {activeTab === 'attendance' && (
            <div key="attendance">
              <AttendanceTab 
                attendances={attendances} 
                setAttendances={setAttendances} 
                events={filteredEvents} 
                players={filteredPlayers} 
                seasonId={activeSeasonId} 
                clubId={activeClubId}
                teamId={activeTeamId}
                userRole={currentUser.role}
                onViewPlayer={setGlobalViewingPlayer} 
                t={t} 
              />
            </div>
          )}
          {activeTab === 'match' && (
            <div key="match">
              <MatchTab 
                matchStats={matchStats} 
                setMatchStats={setMatchStats} 
                events={filteredEvents} 
                players={filteredPlayers} 
                opponents={filteredOpponents} 
                seasonId={activeSeasonId} 
                clubId={activeClubId}
                teamId={activeTeamId}
                onViewPlayer={setGlobalViewingPlayer}
                t={t} 
              />
            </div>
          )}
          {activeTab === 'opponents' && (
            <div key="opponents">
              <OpponentsTab 
                opponents={opponents} 
                setOpponents={setOpponents} 
                clubId={activeClubId}
                userRole={currentUser.role} 
                t={t} 
              />
            </div>
          )}
          {activeTab === 'equipment' && (
            <div key="equipment">
              <EquipmentTab 
                players={filteredPlayers} 
                equipmentRecords={equipmentRecords} 
                setEquipmentRecords={setEquipmentRecords} 
                seasonId={activeSeasonId} 
                clubId={activeClubId}
                currentUser={currentUser}
                t={t}
              />
            </div>
          )}
          {activeTab === 'reports' && (
            <div key="reports">
              <ReportsTab 
                reports={reports}
                setReports={setReports}
                players={filteredPlayers}
                seasonId={activeSeasonId}
                clubId={activeClubId}
                teamId={activeTeamId}
                smtpConfig={smtpConfig}
                permissions={permissions}
                currentUser={currentUser}
                onViewPlayer={setGlobalViewingPlayer}
                t={t}
              />
            </div>
          )}
          {activeTab === 'users' && isGlobalAdmin && (
            <div key="users">
              <UsersTab 
                users={users} 
                setUsers={setUsers} 
                clubs={clubs}
                integrityReport={integrityReport} 
                runIntegrityCheck={runIntegrityCheck} 
                smtpConfig={smtpConfig} 
                setSmtpConfig={setSmtpConfig} 
                players={players} 
                setPlayers={setPlayers} 
                activeSeasonId={activeSeasonId} 
                activeClubId={activeClubId}
                seasons={seasons} 
                setSeasons={setSeasons} 
                setActiveSeasonId={setActiveSeasonId} 
                teams={teams}
                t={t} 
              />
            </div>
          )}
          {activeTab === 'config' && isGlobalAdmin && (
            <div key="config">
              <ConfigTab 
                clubs={clubs} 
                setClubs={setClubs} 
                activeClubId={activeClubId} 
                seasons={seasons} 
                setSeasons={setSeasons} 
                activeSeasonId={activeSeasonId} 
                setActiveSeasonId={setActiveSeasonId} 
                permissions={permissions}
                setPermissions={setPermissions}
                teams={teams}
                setTeams={setTeams}
                t={t} 
              />
            </div>
          )}
          {activeTab === 'finances' && (
            <div key="finances">
              <Finances 
                activeClubId={activeClubId} 
                activeSeasonId={activeSeasonId} 
                players={players} 
                seasons={seasons} 
                onUpdateSeason={(season) => {
                  setSeasons(seasons.map(s => s.id === season.id ? season : s));
                  // In a real app we'd also call the backend to update the season.
                  // For now, it updates local state which gets synced.
                }} 
              />
            </div>
          )}
          {activeTab === 'google_workspace' && (
            <div key="google_workspace">
              <GoogleWorkspaceHub 
                events={filteredEvents} 
                setEvents={setEvents} 
                players={filteredPlayers} 
                opponents={filteredOpponents} 
                club={clubs.find(c => c.id === activeClubId) || null} 
                season={seasons.find(s => s.id === activeSeasonId) || null} 
                t={t} 
              />
            </div>
          )}
        </AnimatePresence>
        {globalViewingPlayer && (
          <PlayerProfileModal player={globalViewingPlayer} onClose={() => setGlobalViewingPlayer(null)} t={t} />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
        <div className="max-w-4xl mx-auto flex justify-around items-center">
          {tabs.filter(t => ['dashboard', 'squad', 'agenda'].includes(t.id)).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setIsMoreMenuOpen(false);
              }}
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
          
          <div className="relative">
            <button
              onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all duration-200",
                isMoreMenuOpen || !['dashboard', 'squad', 'agenda'].includes(activeTab)
                  ? "text-indigo-600 bg-indigo-50" 
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              )}
            >
              <MoreHorizontal className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">{t.more || 'Mais'}</span>
            </button>

            <AnimatePresence>
              {isMoreMenuOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsMoreMenuOpen(false)}
                    className="fixed inset-0 bg-black/20 z-40"
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute bottom-full right-0 mb-4 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50"
                  >
                    <div className="py-2">
                      {tabs.filter(t => !['dashboard', 'squad', 'agenda'].includes(t.id)).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id as any);
                            setIsMoreMenuOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-colors",
                            activeTab === tab.id 
                              ? "text-indigo-600 bg-indigo-50" 
                              : "text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          <tab.icon className="w-5 h-5" />
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
    </div>
  );
}

// --- Tab Components (to be implemented in separate files or below) ---

function ReportsTab({ reports, setReports, players, seasonId, clubId, teamId, smtpConfig, permissions, currentUser, onViewPlayer, t }: {
  reports: PlayerReport[],
  setReports: React.Dispatch<React.SetStateAction<PlayerReport[]>>,
  players: Player[],
  seasonId: string,
  clubId: string | null,
  teamId: string | null,
  smtpConfig: SmtpConfig,
  permissions: AppPermissions,
  currentUser: User | null,
  onViewPlayer?: (player: Player) => void,
  t: any
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingReport, setEditingReport] = useState<PlayerReport | null>(null);

  const canEdit = currentUser && permissions[currentUser.role]?.reports?.edit;
  const canDelete = currentUser && permissions[currentUser.role]?.reports?.delete;
  
  const filteredReports = reports.filter(r => 
    r.seasonId === seasonId && 
    r.clubId === clubId &&
    (!teamId || r.teamId === teamId) &&
    (currentUser?.role !== 'Jogador' || r.playerId === currentUser?.playerId)
  );

  const saveReport = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newReport: PlayerReport = {
      id: editingReport?.id || crypto.randomUUID(),
      clubId: clubId || 'default_club',
      teamId: teamId || '',
      seasonId: seasonId,
      playerId: formData.get('playerId') as string,
      date: formData.get('date') as string,
      ratings: {
        strength: Number(formData.get('strength')),
        balanceCoordination: Number(formData.get('balanceCoordination')),
        speedAgility: Number(formData.get('speedAgility')),
        offensive1v1: Number(formData.get('offensive1v1')),
        defensive1v1: Number(formData.get('defensive1v1')),
        laterality: Number(formData.get('laterality')),
        creativity: Number(formData.get('creativity')),
        gameReading: Number(formData.get('gameReading')),
        ballRelationship: Number(formData.get('ballRelationship')),
        teammateRelationship: Number(formData.get('teammateRelationship')),
      },
      notes: {
        toImprove: formData.get('toImprove') as string,
        positiveAspects: formData.get('positiveAspects') as string,
        psychologicalAspects: formData.get('psychologicalAspects') as string,
        spaceMastery: formData.get('spaceMastery') as string,
      },
      updatedAt: new Date().toISOString()
    };

    if (editingReport) {
      setReports(reports.map(r => r.id === editingReport.id ? newReport : r));
    } else {
      setReports([...reports, newReport]);
    }
    setIsAdding(false);
    setEditingReport(null);
  };

  const getPdfData = (report: PlayerReport) => {
    const player = players.find(p => p.id === report.playerId);
    if (!player) return null;

    const age = differenceInYears(new Date(), parseISO(player.birthDate));
    
    const doc = new jsPDF();
    const clubLogo = localStorage.getItem('futsal_club_logo');

    if (clubLogo) {
      try {
        doc.addImage(clubLogo, 'PNG', 10, 10, 30, 30);
      } catch (e) {}
    }

    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // indigo-600
    doc.text(t.reportsTitle, 50, 25);
    
    doc.setFontSize(12);
    doc.setTextColor(31, 41, 55); // slate-800
    doc.text(`${t.player}: ${player.name}`, 50, 35);
    doc.text(`${t.date}: ${report.date}`, 50, 42);

    // Athlete Info Card
    doc.setDrawColor(229, 231, 235);
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(10, 50, 190, 25, 3, 3, 'FD');
    
    doc.setFontSize(10);
    doc.text(`${t.birthDate}: ${player.birthDate}`, 15, 60);
    doc.text(`${t.age || 'Idade'}: ${age}`, 80, 60);
    doc.text(`${t.preferredFoot}: ${t[player.preferredFoot?.toLowerCase() || ''] || player.preferredFoot || '-'}`, 130, 60);
    doc.text(`${t.category}: ${player.category || '-'}`, 15, 70);
    
    // Ratings Table
    const ratingsData = [
      [t.strength, report.ratings.strength],
      [t.balanceCoordination, report.ratings.balanceCoordination],
      [t.speedAgility, report.ratings.speedAgility],
      [t.offensive1v1, report.ratings.offensive1v1],
      [t.defensive1v1, report.ratings.defensive1v1],
      [t.laterality, report.ratings.laterality],
      [t.creativity, report.ratings.creativity],
      [t.gameReading, report.ratings.gameReading],
      [t.ballRelationship, report.ratings.ballRelationship],
      [t.teammateRelationship, report.ratings.teammateRelationship],
    ];

    (doc as any).autoTable({
      startY: 85,
      head: [[t.attribute || 'Atributo', t.rating || 'Avaliação (0-5)']],
      body: ratingsData,
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;

    // Notes
    const addNote = (title: string, content: string, y: number) => {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(title, 10, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const splitText = doc.splitTextToSize(content || '-', 180);
      doc.text(splitText, 10, y + 7);
      return y + 15 + (splitText.length * 5);
    };

    let currentY = finalY;
    currentY = addNote(t.positiveAspects, report.notes.positiveAspects, currentY);
    currentY = addNote(t.toImprove, report.notes.toImprove, currentY);
    currentY = addNote(t.psychologicalAspects, report.notes.psychologicalAspects, currentY);
    currentY = addNote(t.spaceMastery, report.notes.spaceMastery, currentY);

    return doc;
  };

  const downloadPdf = (report: PlayerReport) => {
    const doc = getPdfData(report);
    if (doc) {
      const player = players.find(p => p.id === report.playerId);
      doc.save(`relatorio_${player?.name.replace(/\s+/g, '_')}_${report.date}.pdf`);
    }
  };

  const sendByEmail = (report: PlayerReport) => {
    const player = players.find(p => p.id === report.playerId);
    if (!player || !player.email) {
      alert(t.invalid_email);
      return;
    }

    const doc = getPdfData(report);
    if (!doc) return;

    const pdfBase64 = doc.output('datauristring');
    const mailto = `mailto:${player.email}?subject=Relatório de Avaliação - ${player.name}&body=Olá ${player.name}, segue em anexo o teu relatório de avaliação individual de ${report.date}.`;
    window.location.href = mailto;
    
    // In a real app with a backend, we would send the PDF base64 to an API
    alert('Tentando abrir cliente de email... (Em produção, o PDF seria enviado como anexo automaticamente)');
  };

  const RatingSelect = ({ label, name, defaultValue }: { label: string, name: string, defaultValue?: number }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</label>
      <select 
        name={name}
        defaultValue={defaultValue || 0}
        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
      >
        {[0, 1, 2, 3, 4, 5].map(v => (
          <option key={v} value={v}>{v}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-800">{t.reportsTitle}</h2>
          <p className="text-sm text-slate-500 italic">Lista de avaliações individuais</p>
        </div>
        {canEdit && (
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            {t.add}
          </button>
        )}
      </div>

      {(isAdding || editingReport) && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100"
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-lg">
              {editingReport ? t.editReport : t.newReport}
            </h3>
            <button onClick={() => { setIsAdding(false); setEditingReport(null); }} className="text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={saveReport} className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.player}</label>
                <select 
                  name="playerId" 
                  required 
                  defaultValue={editingReport?.playerId || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">{t.selectPlayer}</option>
                  {players.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.reportDate}</label>
                <input 
                  type="date" 
                  name="date" 
                  required 
                  defaultValue={editingReport?.date || format(new Date(), 'yyyy-MM-dd')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 bg-slate-50 p-4 rounded-2xl">
              <RatingSelect label={t.strength} name="strength" defaultValue={editingReport?.ratings.strength} />
              <RatingSelect label={t.balanceCoordination} name="balanceCoordination" defaultValue={editingReport?.ratings.balanceCoordination} />
              <RatingSelect label={t.speedAgility} name="speedAgility" defaultValue={editingReport?.ratings.speedAgility} />
              <RatingSelect label={t.offensive1v1} name="offensive1v1" defaultValue={editingReport?.ratings.offensive1v1} />
              <RatingSelect label={t.defensive1v1} name="defensive1v1" defaultValue={editingReport?.ratings.defensive1v1} />
              <RatingSelect label={t.laterality} name="laterality" defaultValue={editingReport?.ratings.laterality} />
              <RatingSelect label={t.creativity} name="creativity" defaultValue={editingReport?.ratings.creativity} />
              <RatingSelect label={t.gameReading} name="gameReading" defaultValue={editingReport?.ratings.gameReading} />
              <RatingSelect label={t.ballRelationship} name="ballRelationship" defaultValue={editingReport?.ratings.ballRelationship} />
              <RatingSelect label={t.teammateRelationship} name="teammateRelationship" defaultValue={editingReport?.ratings.teammateRelationship} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.positiveAspects}</label>
                <textarea 
                  name="positiveAspects"
                  defaultValue={editingReport?.notes.positiveAspects}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.toImprove}</label>
                <textarea 
                  name="toImprove"
                  defaultValue={editingReport?.notes.toImprove}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.psychologicalAspects}</label>
                <textarea 
                  name="psychologicalAspects"
                  defaultValue={editingReport?.notes.psychologicalAspects}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.spaceMastery}</label>
                <textarea 
                  name="spaceMastery"
                  defaultValue={editingReport?.notes.spaceMastery}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
            </div>

            <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
              <Save className="w-5 h-5" />
              {t.save}
            </button>
          </form>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredReports.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <p className="text-slate-400">{t.noData}</p>
          </div>
        ) : (
          filteredReports.map(report => {
            const player = players.find(p => p.id === report.playerId);
            const ratingsArray = Object.values(report.ratings) as number[];
            const averageRating = (ratingsArray.reduce((a, b) => a + b, 0) / 10).toFixed(1);

            return (
              <motion.div 
                key={report.id}
                layout
                onClick={() => downloadPdf(report)}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all group cursor-pointer active:scale-[0.98]"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 
                      className="font-bold text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); if (player && onViewPlayer) onViewPlayer(player); }}
                    >
                      {player?.name || 'Unknown'}
                    </h4>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {report.date}
                    </span>
                  </div>
                  <div className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-sm font-bold">
                    {averageRating}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <button 
                    onClick={() => downloadPdf(report)}
                    className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                    title={t.exportPdf}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  {canEdit && (
                    <>
                      <button 
                        onClick={() => sendByEmail(report)}
                        className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        title={t.sendEmail}
                      >
                        <Mail className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setEditingReport(report)}
                        className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-amber-50 hover:text-amber-600 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button 
                      onClick={() => {
                        if(confirm(t.deleteSeasonConfirm)) {
                          setReports(reports.filter(r => r.id !== report.id));
                        }
                      }}
                      className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Breve Resumo</div>
                  <p className="text-xs text-slate-600 line-clamp-2 italic">
                    {report.notes.positiveAspects || '-'}
                  </p>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}

function DashboardTab({ players, events, matchStats, attendances, opponents, setActiveTab, onViewPlayer, t }: { 
  players: Player[], 
  events: Event[], 
  matchStats: MatchStats[], 
  attendances: Attendance[],
  opponents: Opponent[],
  setActiveTab: (tab: any) => void,
  onViewPlayer?: (player: Player) => void,
  t: any
}) {
  const [detailView, setDetailView] = useState<string | null>(null);

  const playedGames = events.filter(e => e.type === 'Jogo' && isBefore(parseISO(e.date), new Date())).sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
  const upcomingGames = events.filter(e => e.type === 'Jogo' && isAfter(parseISO(e.date), new Date())).sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  const trainings = events.filter(e => e.type === 'Treino' && isBefore(parseISO(e.date), new Date()));

  // Stats calculation
  const playerStats = players.filter(p => p.category === 'Jogador' || !p.category).map(player => {
    const stats = matchStats.reduce((acc, curr) => {
      const playerEvents = curr.events.filter(e => e.playerId === player.id);
      const minutes = curr.playerMinutes?.[player.id] || 0;
      const isPlayed = curr.startingFiveIds.includes(player.id) || playerEvents.length > 0 || minutes > 0;
      
      return {
        goals: acc.goals + playerEvents.filter(e => e.type === 'golo').length,
        assists: acc.assists + playerEvents.filter(e => e.type === 'assistência').length,
        games: acc.games + (isPlayed ? 1 : 0),
        minutes: acc.minutes + minutes,
        saves: acc.saves + playerEvents.filter(e => e.type === 'defesa').length,
        yellows: acc.yellows + playerEvents.filter(e => e.type === 'amarelo').length,
        reds: acc.reds + playerEvents.filter(e => e.type === 'vermelho').length,
      };
    }, { goals: 0, assists: 0, games: 0, minutes: 0, saves: 0, yellows: 0, reds: 0 });

    const playerAttendances = attendances.filter(a => 
      a.playerStatuses?.[player.id] === 'Presente' || 
      a.playerStatuses?.[player.id] === 'Atrasado' || 
      (a as any).playerIds?.includes(player.id)
    );
    const attendanceRate = trainings.length > 0 ? (playerAttendances.length / trainings.length) * 100 : 0;

    return {
      id: player.id,
      name: player.name,
      ...stats,
      attendanceRate,
      absenceRate: 100 - attendanceRate,
      trainingsCount: playerAttendances.length
    };
  });

  const topGoals = [...playerStats].sort((a, b) => b.goals - a.goals).slice(0, 5);
  const topAssists = [...playerStats].sort((a, b) => b.assists - a.assists).slice(0, 5);
  const topGames = [...playerStats].sort((a, b) => b.games - a.games).slice(0, 5);
  const topMinutes = [...playerStats].sort((a, b) => b.minutes - a.minutes).slice(0, 5);
  const topCards = [...playerStats].sort((a, b) => (b.yellows + b.reds) - (a.yellows + a.reds)).slice(0, 5);
  const topSaves = [...playerStats].filter(p => p.saves > 0).sort((a, b) => (b.saves / (b.games || 1)) - (a.saves / (a.games || 1))).slice(0, 5);

  const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b'];

  const StatCard = ({ title, data, dataKey, color, icon: Icon, onViewAll }: any) => (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className={cn("p-2 rounded-xl bg-opacity-10", color.replace('bg-', 'bg-opacity-10 text-'))}>
            <Icon className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-800">{title}</h3>
        </div>
        <button onClick={onViewAll} className="text-[10px] font-bold text-indigo-600 hover:underline uppercase">{t.view_all}</button>
      </div>
      
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" hide />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              cursor={{ fill: '#f8fafc' }}
            />
            <Bar dataKey={dataKey} fill={color.includes('indigo') ? '#6366f1' : color.includes('emerald') ? '#10b981' : color.includes('amber') ? '#f59e0b' : '#f43f5e'} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        {data.map((item: any, idx: number) => (
          <div key={idx} className="flex justify-between items-center text-xs">
            <span className="text-slate-600 font-medium truncate max-w-[120px]">{item.name}</span>
            <span className="font-bold text-slate-900">{item[dataKey]}</span>
          </div>
        ))}
      </div>
    </div>
  );

  if (detailView) {
    const detailData = [...playerStats].sort((a: any, b: any) => b[detailView] - a[detailView]);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setDetailView(null)} className="p-2 hover:bg-slate-100 rounded-xl transition-all">
            <ChevronRight className="w-6 h-6 rotate-180" />
          </button>
          <h2 className="text-2xl font-bold text-slate-800 capitalize">Estatística Detalhada: {detailView}</h2>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Jogador</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detailData.map((p: any) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-all">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs">
                        {p.name.charAt(0)}
                      </div>
                      <span className="font-bold text-slate-700">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-indigo-600">
                    {detailView === 'attendanceRate' || detailView === 'absenceRate' ? `${p[detailView].toFixed(1)}%` : p[detailView]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-indigo-100 text-sm font-bold uppercase tracking-wider mb-1">Jogos Realizados</h3>
            <div className="text-4xl font-bold mb-4">{playedGames.length}</div>
            <div className="space-y-3">
              <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest">Últimos 3 Jogos</p>
              {playedGames.slice(0, 3).map(game => {
                const opp = opponents.find(o => o.id === game.opponentId);
                const stats = matchStats.find(s => s.eventId === game.id);
                const goals = stats?.events.filter(e => e.type === 'golo').length || 0;
                return (
                  <div key={game.id} className="flex justify-between items-center bg-white/10 p-3 rounded-2xl backdrop-blur-sm">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold">vs {opp?.name || 'Adversário'}</span>
                      <span className="text-[10px] opacity-60">{format(parseISO(game.date), 'dd MMM yyyy')}</span>
                    </div>
                    <span className="text-lg font-bold">{goals}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <TrendingUp className="absolute -bottom-4 -right-4 w-32 h-32 text-white/5 rotate-12" />
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider">Próximos 5 Jogos</h3>
            <button onClick={() => setActiveTab('agenda')} className="text-[10px] font-bold text-indigo-600 uppercase">Ver Agenda</button>
          </div>
          <div className="space-y-3">
            {upcomingGames.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-sm">Sem jogos agendados.</p>
            ) : (
              upcomingGames.slice(0, 5).map(game => {
                const opp = opponents.find(o => o.id === game.opponentId);
                return (
                  <div key={game.id} className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-100">
                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex flex-col items-center justify-center">
                      <span className="text-[10px] font-bold leading-none">{format(parseISO(game.date), 'dd')}</span>
                      <span className="text-[8px] font-bold uppercase">{format(parseISO(game.date), 'MMM')}</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-slate-800">vs {opp?.name || 'Adversário'}</h4>
                      <p className="text-[10px] text-slate-400">{game.time} • {game.venue}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard title="Top Golos" data={topGoals} dataKey="goals" color="bg-emerald-500" icon={Award} onViewAll={() => setDetailView('goals')} />
        <StatCard title="Top Assistências" data={topAssists} dataKey="assists" color="bg-indigo-500" icon={TrendingUp} onViewAll={() => setDetailView('assists')} />
        <StatCard title="Top Jogos" data={topGames} dataKey="games" color="bg-amber-500" icon={Trophy} onViewAll={() => setDetailView('games')} />
        <StatCard title="Top Minutos" data={topMinutes} dataKey="minutes" color="bg-rose-500" icon={Clock} onViewAll={() => setDetailView('minutes')} />
        <StatCard title="Cartões (A+V)" data={topCards.map(p => ({ ...p, totalCards: p.yellows + p.reds }))} dataKey="totalCards" color="bg-rose-600" icon={AlertCircle} onViewAll={() => setDetailView('yellows')} />
        
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-800">Defesas / Jogo</h3>
            </div>
            <button onClick={() => setDetailView('saves')} className="text-[10px] font-bold text-indigo-600 hover:underline uppercase">Ver Tudo</button>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topSaves}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="saves"
                >
                  {topSaves.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {topSaves.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-slate-600 font-medium truncate max-w-[100px]">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900">{(item.saves / (item.games || 1)).toFixed(1)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Attendance Section */}
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Assiduidade aos Treinos</h3>
            <p className="text-xs text-slate-400">Percentagem de ausência e total de treinos realizados</p>
          </div>
          <button onClick={() => setDetailView('absenceRate')} className="text-[10px] font-bold text-indigo-600 hover:underline uppercase">Ver Detalhes</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={playerStats.slice(0, 8)} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }} />
                <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                <Bar dataKey="absenceRate" fill="#f43f5e" radius={[0, 4, 4, 0]} name="Abstinência" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Resumo de Treinos</h4>
            <div className="grid grid-cols-2 gap-4">
              {playerStats.sort((a, b) => b.trainingsCount - a.trainingsCount).slice(0, 4).map(p => (
                <div key={p.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <button onClick={() => {
                    const player = players.find(x => x.id === p.id);
                    if (player && onViewPlayer) onViewPlayer(player);
                  }} className="text-[10px] font-bold text-slate-400 truncate hover:text-indigo-600 uppercase text-left w-full cursor-pointer">
                    {p.name}
                  </button>
                  <p className="text-xl font-bold text-slate-900">{p.trainingsCount} <span className="text-[10px] text-slate-400">TREINOS</span></p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SquadTab({ players, setPlayers, users, setUsers, seasons, teams, seasonId, clubId, teamId, userRole, t }: { 
  players: Player[], 
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>, 
  users: User[],
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
  seasons: Season[], 
  teams: Team[],
  seasonId: string, 
  clubId: string | null,
  teamId: string | null,
  userRole: Role, 
  t: any 
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [targetSeasonId, setTargetSeasonId] = useState('');
  const [formCategory, setFormCategory] = useState<MemberCategory>('Jogador');

  const currentTeam = teams.find(t => t.id === teamId);
  const isJuniorOrAbove = currentTeam && (
    currentTeam.escalao === 'Juniores' || 
    currentTeam.escalao === 'Seniores' || 
    currentTeam.escalao === 'Veteranos' ||
    currentTeam.escalao === 'Juniores Femininos' ||
    currentTeam.escalao === 'Seniores Femininos'
  );
  const showGuardianFields = !isJuniorOrAbove;

  useEffect(() => {
    if (editingPlayer) {
      setFormCategory(editingPlayer.category || 'Jogador');
    } else if (isAdding) {
      setFormCategory('Jogador');
    }
  }, [editingPlayer, isAdding]);

  const canEdit = ['Coordenador', 'Presidente'].includes(userRole);

  const filteredPlayers = players.filter(p => p.seasonId === seasonId);
  const squadPlayers = filteredPlayers.filter(p => p.category === 'Jogador');
  
  const calculateAge = (birthDate: string) => {
    return differenceInYears(new Date(), parseISO(birthDate));
  };

  // Stats
  const avgAge = squadPlayers.length > 0 
    ? squadPlayers.reduce((acc, p) => acc + calculateAge(p.birthDate), 0) / squadPlayers.length 
    : 0;
  
  const positionsCount = squadPlayers.reduce((acc, p) => {
    if (p.position) acc[p.position] = (acc[p.position] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const footCount = squadPlayers.reduce((acc, p) => {
    if (p.preferredFoot) acc[p.preferredFoot] = (acc[p.preferredFoot] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Birthdays
  const currentMonth = getMonth(new Date());
  const nextMonth = getMonth(addMonths(new Date(), 1));

  const birthdaysCurrent = filteredPlayers.filter(p => getMonth(parseISO(p.birthDate)) === currentMonth);
  const birthdaysNext = filteredPlayers.filter(p => getMonth(parseISO(p.birthDate)) === nextMonth);

  const savePlayer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const category = editingPlayer?.category || 'Jogador';
    
    const newPlayer: Player = {
      id: editingPlayer?.id || crypto.randomUUID(),
      seasonId: seasonId,
      clubId: clubId || 'default_club',
      teamId: teamId || '',
      category: category,
      name: formData.get('name') as string,
      gender: formData.get('gender') as Gender,
      birthDate: formData.get('birthDate') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      guardianName: formData.get('guardianName') as string,
      guardianContact: formData.get('guardianContact') as string,
      fifaNumber: formData.get('fifaNumber') as string,
      afVianaNumber: formData.get('afVianaNumber') as string,
      position: category === 'Jogador' ? formData.get('position') as Position : undefined,
      staffRole: category === 'Staff' ? formData.get('staffRole') as StaffRole : undefined,
      preferredFoot: category === 'Jogador' ? formData.get('preferredFoot') as PreferredFoot : undefined,
      isActive: formData.get('isActive') === 'on',
      updatedAt: new Date().toISOString(),
    };

    if (editingPlayer) {
      setPlayers(players.map(p => p.id === editingPlayer.id ? newPlayer : p));
    } else {
      setPlayers([...players, newPlayer]);
    }

    // Automatically create/update User for Player role
    if (newPlayer.category === 'Jogador' && newPlayer.email) {
      const birthDateObj = parseISO(newPlayer.birthDate);
      const password = format(birthDateObj, 'ddMMyyyy');
      
      const existingUser = users.find(u => u.playerId === newPlayer.id || u.email === newPlayer.email);
      if (existingUser) {
        const updatedUser = { 
          ...existingUser, 
          email: newPlayer.email, 
          name: newPlayer.name, 
          password: password,
          playerId: newPlayer.id 
        };
        try {
          await fetch(`/api/users/${existingUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedUser)
          });
          setUsers(users.map(u => u.id === existingUser.id ? updatedUser : u));
        } catch (error) {
          console.error("Failed to update user:", error);
        }
      } else {
        const newUser: User = {
          id: crypto.randomUUID(),
          name: newPlayer.name,
          email: newPlayer.email,
          password: password,
          role: 'Jogador',
          clubId: newPlayer.clubId,
          playerId: newPlayer.id,
          teamIds: [newPlayer.teamId],
          isActive: true
        };
        try {
          await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newUser)
          });
          setUsers([...users, newUser]);
        } catch (error) {
          console.error("Failed to create user:", error);
        }
      }
    }

    setIsAdding(false);
    setEditingPlayer(null);
  };

  const deletePlayer = (id: string) => {
    if (confirm('Tem a certeza que deseja eliminar este jogador?')) {
      setPlayers(players.filter(p => p.id !== id));
    }
  };

  const togglePlayerStatus = (id: string) => {
    setPlayers(players.map(p => p.id === id ? { ...p, isActive: !p.isActive, updatedAt: new Date().toISOString() } : p));
  };

  const handleTransition = () => {
    if (!viewingPlayer || !targetSeasonId) return;
    
    // Check if player already exists in target season
    const exists = players.find(p => p.name === viewingPlayer.name && p.seasonId === targetSeasonId);
    if (exists) {
      alert('Este membro já está inscrito na época selecionada.');
      return;
    }

    const transitionedPlayer: Player = {
      ...viewingPlayer,
      id: crypto.randomUUID(),
      seasonId: targetSeasonId,
      clubId: clubId || 'default_club',
      teamId: teamId || '',
      updatedAt: new Date().toISOString()
    };

    setPlayers(prev => [...prev, transitionedPlayer]);
    setIsTransitioning(false);
    setViewingPlayer(null);
    alert('Membro transitado com sucesso!');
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

      {/* Stats Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Jogadores</p>
            <p className="text-xl font-bold text-slate-900">{squadPlayers.length}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Média de Idades</p>
            <p className="text-xl font-bold text-slate-900">{avgAge.toFixed(1)} anos</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Por Posição</p>
          <div className="flex flex-wrap gap-1">
            {Object.entries(positionsCount).map(([pos, count]) => (
              <span key={pos} className="text-[9px] font-bold bg-slate-50 text-slate-600 px-2 py-0.5 rounded-full">
                {pos}: {count}
              </span>
            ))}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Pé Dominante</p>
          <div className="flex flex-wrap gap-1">
            {Object.entries(footCount).map(([foot, count]) => (
              <span key={foot} className="text-[9px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                {foot}: {count}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Birthdays Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600" />
            Aniversários de {format(new Date(), 'MMMM', { locale: pt })}
          </h3>
          <div className="space-y-3">
            {birthdaysCurrent.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Sem aniversários este mês.</p>
            ) : (
              birthdaysCurrent.map(p => (
                <div key={p.id} className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                  <span className="text-xs font-bold text-slate-700">{p.name}</span>
                  <span className="text-[10px] font-bold text-indigo-600">{format(parseISO(p.birthDate), 'dd MMM')}</span>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-slate-400" />
            Aniversários de {format(addMonths(new Date(), 1), 'MMMM', { locale: pt })}
          </h3>
          <div className="space-y-3">
            {birthdaysNext.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Sem aniversários no próximo mês.</p>
            ) : (
              birthdaysNext.map(p => (
                <div key={p.id} className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                  <span className="text-xs font-bold text-slate-700">{p.name}</span>
                  <span className="text-[10px] font-bold text-slate-400">{format(parseISO(p.birthDate), 'dd MMM')}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {(isAdding || editingPlayer) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{editingPlayer ? 'Editar Membro' : 'Novo Membro'}</h3>
              <button onClick={() => { setIsAdding(false); setEditingPlayer(null); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={savePlayer} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{t.name}</label>
                  <input required name="name" defaultValue={editingPlayer?.name} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{t.gender}</label>
                  <select name="gender" defaultValue={editingPlayer?.gender || 'Masculino'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="Masculino">{t.male}</option>
                    <option value="Feminino">{t.female}</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Data Nascimento</label>
                  <input required type="date" name="birthDate" defaultValue={editingPlayer?.birthDate} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                {formCategory === 'Jogador' ? (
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
                ) : (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Cargo Staff</label>
                    <select name="staffRole" defaultValue={editingPlayer?.staffRole || 'Treinador'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option>Treinador</option>
                      <option>Delegado</option>
                      <option>Fisioterapeuta</option>
                      <option>Treinador Adjunto</option>
                      <option>Treinador Estagiário</option>
                      <option>Treinador de Guarda-redes</option>
                      <option>Diretor</option>
                    </select>
                  </div>
                )}
              </div>

              {showGuardianFields && formCategory === 'Jogador' && (
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.guardianName}</label>
                    <input name="guardianName" defaultValue={editingPlayer?.guardianName} className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t.guardianContact}</label>
                    <input name="guardianContact" defaultValue={editingPlayer?.guardianContact} className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{t.fifaNumber}</label>
                  <input name="fifaNumber" defaultValue={editingPlayer?.fifaNumber} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{t.afVianaNumber}</label>
                  <input name="afVianaNumber" defaultValue={editingPlayer?.afVianaNumber} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Telemóvel</label>
                  <input required type="tel" name="phone" defaultValue={editingPlayer?.phone} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                {formCategory === 'Jogador' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Pé Preferido</label>
                    <select name="preferredFoot" defaultValue={editingPlayer?.preferredFoot || 'Direito'} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option>Direito</option>
                      <option>Esquerdo</option>
                      <option>Ambos</option>
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                <input required type="email" name="email" defaultValue={editingPlayer?.email} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <input 
                  type="checkbox" 
                  name="isActive" 
                  id="isActive"
                  defaultChecked={editingPlayer ? editingPlayer.isActive : true}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" 
                />
                <label htmlFor="isActive" className="text-sm font-semibold text-slate-700">Membro Ativo</label>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Membro
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {viewingPlayer && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-600 text-white">
              <h3 className="text-lg font-bold">Ficha do Atleta</h3>
              <button onClick={() => setViewingPlayer(null)} className="text-white/80 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center font-bold text-3xl shadow-inner">
                  {viewingPlayer.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-xl font-bold text-slate-900">{viewingPlayer.name}</h4>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">{viewingPlayer.category}</p>
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                      viewingPlayer.isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    )}>
                      {viewingPlayer.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{t.gender}</p>
                  <p className="text-sm font-bold text-slate-700">{viewingPlayer.gender || 'Masculino'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Data de Nascimento</p>
                  <p className="text-sm font-bold text-slate-700">{format(parseISO(viewingPlayer.birthDate), 'dd/MM/yyyy')}</p>
                  <p className="text-[10px] text-slate-500">{calculateAge(viewingPlayer.birthDate)} anos</p>
                </div>
              </div>

              {(viewingPlayer.guardianName || viewingPlayer.guardianContact) && (
                <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Encarregado de Educação</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase">{t.name}</p>
                      <p className="text-sm font-bold text-slate-700">{viewingPlayer.guardianName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase">{t.phone}</p>
                      <p className="text-sm font-bold text-slate-700">{viewingPlayer.guardianContact || '-'}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{t.fifaNumber}</p>
                  <p className="text-sm font-bold text-slate-700">{viewingPlayer.fifaNumber || '-'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{t.afVianaNumber}</p>
                  <p className="text-sm font-bold text-slate-700">{viewingPlayer.afVianaNumber || '-'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {viewingPlayer.category === 'Jogador' ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Posição</p>
                      <p className="text-sm font-bold text-slate-700">{viewingPlayer.position}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Pé Preferido</p>
                      <p className="text-sm font-bold text-slate-700">{viewingPlayer.preferredFoot}</p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1 col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Cargo</p>
                    <p className="text-sm font-bold text-slate-700">{viewingPlayer.staffRole}</p>
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <Phone className="w-4 h-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Telemóvel</p>
                    <p className="text-sm font-bold text-slate-700">{viewingPlayer.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <Mail className="w-4 h-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                    <p className="text-sm font-bold text-slate-700">{viewingPlayer.email}</p>
                  </div>
                </div>
              </div>

              {canEdit && (
                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => { setEditingPlayer(viewingPlayer); setViewingPlayer(null); }}
                    className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                  >
                    <Edit3 className="w-5 h-5" />
                    Editar Dados
                  </button>
                  <button 
                    onClick={() => setIsTransitioning(true)}
                    className="w-full bg-indigo-50 text-indigo-600 font-bold py-3 rounded-xl hover:bg-indigo-100 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-5 h-5" />
                    {t.transitionMember}
                  </button>
                </div>
              )}
              <button 
                onClick={() => setViewingPlayer(null)}
                className="w-full bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {isTransitioning && viewingPlayer && (
        <div className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
              <h3 className="text-lg font-bold text-indigo-900">{t.transitionMember}</h3>
              <button onClick={() => setIsTransitioning(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">
                Transitar <strong>{viewingPlayer.name}</strong> para uma nova época.
              </p>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">{t.selectTargetSeason}</label>
                <select 
                  value={targetSeasonId}
                  onChange={(e) => setTargetSeasonId(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">{t.selectSeason}</option>
                  {seasons.filter(s => s.id !== seasonId).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <button 
                onClick={handleTransition}
                disabled={!targetSeasonId}
                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirmar Transição
              </button>
            </div>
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
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg transition-all",
                  player.isActive ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400 grayscale"
                )}>
                  {player.name.charAt(0)}
                </div>
                <div className={cn(!player.isActive && "opacity-60")}>
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <button 
                      onClick={() => setViewingPlayer(player)}
                      className="hover:text-indigo-600 transition-colors text-left"
                    >
                      {player.name}
                    </button>
                    {!player.isActive && (
                      <span className="text-[8px] font-bold bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded uppercase">Inativo</span>
                    )}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                      player.category === 'Staff' ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {player.category === 'Staff' ? player.staffRole : player.position}
                    </span>
                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase">{calculateAge(player.birthDate)} anos</span>
                    {player.category === 'Jogador' && (
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full uppercase">{player.preferredFoot}</span>
                    )}
                    {player.updatedAt && (
                      <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                        <RotateCcw className="w-3 h-3" />
                        Modificado em: {format(parseISO(player.updatedAt), 'dd/MM/yyyy HH:mm')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setViewingPlayer(player)} 
                  title="Ver Ficha"
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                >
                  <LayoutDashboard className="w-5 h-5" />
                </button>
                {canEdit && (
                  <>
                    <button 
                      onClick={() => setEditingPlayer(player)} 
                      title="Editar"
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => togglePlayerStatus(player.id)} 
                      title={player.isActive ? "Desativar" : "Ativar"}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        player.isActive 
                          ? "text-slate-400 hover:text-amber-600 hover:bg-amber-50" 
                          : "text-emerald-400 hover:text-emerald-600 hover:bg-emerald-50"
                      )}
                    >
                      {player.isActive ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    </button>
                    <button 
                      onClick={() => deletePlayer(player.id)} 
                      title="Eliminar"
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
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

function OpponentsTab({ opponents, setOpponents, clubId, userRole, t }: { 
  opponents: Opponent[], 
  setOpponents: React.Dispatch<React.SetStateAction<Opponent[]>>, 
  clubId: string | null,
  userRole: Role, 
  t: any 
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingOpponent, setEditingOpponent] = useState<Opponent | null>(null);

  const canEdit = ['Coordenador', 'Presidente'].includes(userRole);

  const saveOpponent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newOpponent: Opponent = {
      id: editingOpponent?.id || crypto.randomUUID(),
      clubId: clubId || 'default_club',
      teamId: '', // Opponents are usually club-wide or can be tied to a team if needed
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      contactPerson: formData.get('contactPerson') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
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
                <label className="block text-sm font-semibold text-slate-700 mb-1">Pavilhão</label>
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
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" name="email" defaultValue={editingOpponent?.email} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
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
              <div className="flex-1">
                <h3 className="font-bold text-slate-900">{opponent.name}</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                  {opponent.location && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      {opponent.location}
                    </span>
                  )}
                  {opponent.contactPerson && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {opponent.contactPerson}
                    </span>
                  )}
                  {opponent.phone && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {opponent.phone}
                    </span>
                  )}
                  {opponent.email && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {opponent.email}
                    </span>
                  )}
                </div>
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

function UsersTab({ users, setUsers, clubs, integrityReport, runIntegrityCheck, smtpConfig, setSmtpConfig, players, setPlayers, activeSeasonId, activeClubId, seasons, setSeasons, setActiveSeasonId, teams, t }: { 
  users: User[], 
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
  clubs: Club[],
  integrityReport: any,
  runIntegrityCheck: () => void,
  smtpConfig: SmtpConfig,
  setSmtpConfig: React.Dispatch<React.SetStateAction<SmtpConfig>>,
  players: Player[],
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>,
  activeSeasonId: string,
  activeClubId: string | null,
  seasons: Season[],
  setSeasons: React.Dispatch<React.SetStateAction<Season[]>>,
  setActiveSeasonId: React.Dispatch<React.SetStateAction<string>>,
  teams: Team[],
  t: any
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedEscaloes, setSelectedEscaloes] = useState<Escalao[]>([]);
  const [currentFormRole, setCurrentFormRole] = useState<Role>('Treinador');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [playerBaseEscalao, setPlayerBaseEscalao] = useState<Escalao>('Infantis');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showIntegrity, setShowIntegrity] = useState(false);
  const [autoCheck, setAutoCheck] = useState(() => localStorage.getItem('futsal_auto_integrity_check') === 'true');
  
  const [isClosingSeason, setIsClosingSeason] = useState(false);
  const [nextSeasonName, setNextSeasonName] = useState('');
  const [transitionPlayerIds, setTransitionPlayerIds] = useState<Set<string>>(new Set());
  const [transitionUserIds, setTransitionUserIds] = useState<Set<string>>(new Set());
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  const currentClub = clubs.find(c => c.id === activeClubId);
  const activeEscaloes = currentClub?.activeEscaloes || [];
  const currentSeason = seasons.find(s => s.id === activeSeasonId);

  const currentSeasonPlayers = players.filter(p => p.seasonId === activeSeasonId);

  const toggleAutoCheck = () => {
    const newVal = !autoCheck;
    setAutoCheck(newVal);
    localStorage.setItem('futsal_auto_integrity_check', newVal.toString());
  };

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

  useEffect(() => {
    if (editingUser) {
      setSelectedTeams(editingUser.teamIds || []);
      setSelectedEscaloes(editingUser.escaloes || []);
      setCurrentFormRole(editingUser.role);

      if (editingUser.role === 'Jogador') {
        setSelectedPlayerId(editingUser.playerId || null);
        const linkedPlayer = players.find(p => p.id === editingUser.playerId || p.email.toLowerCase() === editingUser.email.toLowerCase());
        const base = (linkedPlayer?.baseEscalao as Escalao) || (linkedPlayer?.birthDate ? estimateNaturalEscalao(linkedPlayer.birthDate, currentSeason?.name) : null) || (editingUser.escaloes?.[0] as Escalao) || 'Infantis';
        setPlayerBaseEscalao(base);
        if (!editingUser.escaloes || editingUser.escaloes.length === 0) {
          setSelectedEscaloes([base]);
        }
      } else {
        setSelectedPlayerId(null);
        setPlayerBaseEscalao('Infantis');
      }
    } else {
      setSelectedTeams([]);
      setSelectedEscaloes([]);
      setCurrentFormRole('Treinador');
      setSelectedPlayerId(null);
      setPlayerBaseEscalao('Infantis');
    }
  }, [editingUser]);

  const saveUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const role = formData.get('role') as Role;
    const userEscaloes = ['Treinador', 'Delegado', 'Diretor', 'Jogador'].includes(role) ? selectedEscaloes : [];

    const newUser: User = {
      id: editingUser?.id || crypto.randomUUID(),
      clubId: activeClubId || 'default_club',
      teamIds: selectedTeams,
      escaloes: userEscaloes,
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      role: role,
      playerId: role === 'Jogador' ? (selectedPlayerId || editingUser?.playerId) : undefined,
      isActive: formData.get('isActive') === 'on',
    };

    // Sincronizar escalão base e equipas com o Jogador (se vinculado)
    if (role === 'Jogador' && newUser.playerId) {
      const targetPlayer = players.find(p => p.id === newUser.playerId);
      if (targetPlayer) {
        const matchingTeamIds = teams
          .filter(t => t.clubId === (activeClubId || 'default_club') && t.seasonId === activeSeasonId && userEscaloes.includes(t.escalao))
          .map(t => t.id);

        const updatedPlayer: Player = {
          ...targetPlayer,
          baseEscalao: playerBaseEscalao,
          teamIds: Array.from(new Set([...(targetPlayer.teamIds || []), ...matchingTeamIds]))
        };
        const updatedPlayersList = players.map(p => p.id === targetPlayer.id ? updatedPlayer : p);
        setPlayers(updatedPlayersList);
        localStorage.setItem('futsal_players', JSON.stringify(updatedPlayersList));
      }
    }

    try {
      if (editingUser) {
        await fetch(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser)
        });
        setUsers(users.map(u => u.id === editingUser.id ? newUser : u));
      } else {
        await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser)
        });
        setUsers([...users, newUser]);
      }
    } catch (error) {
      console.error("Failed to save user:", error);
    }
    
    setIsAdding(false);
    setEditingUser(null);
  };

  const deleteUser = async (id: string) => {
    if (id === 'admin') {
      alert('Não é possível eliminar o coordenador principal.');
      return;
    }
    if (confirm('Deseja eliminar este utilizador?')) {
      try {
        await fetch(`/api/users/${id}`, { method: 'DELETE' });
        setUsers(users.filter(u => u.id !== id));
      } catch (error) {
        console.error("Failed to delete user:", error);
      }
    }
  };

  const downloadTemplate = () => {
    const template = [
      {
        'Categoria (Jogador/Staff)': 'Jogador',
        'Nome Completo': 'Exemplo Jogador',
        'Sexo (Masculino/Feminino)': 'Masculino',
        'Data Nascimento (AAAA-MM-DD)': '2010-01-01',
        'Telemóvel': '912345678',
        'Email': 'jogador@exemplo.com',
        'Posição (Guarda-redes/Fixo/Ala/Pivot/Universal)': 'Ala',
        'Cargo Staff (Apenas se Staff)': '',
        'Pé Preferido (Direito/Esquerdo/Ambos)': 'Direito',
        'Número FIFA': '',
        'Número AFVIANA': '',
        'Encarregado Educação': '',
        'Contacto Encarregado': ''
      },
      {
        'Categoria (Jogador/Staff)': 'Staff',
        'Nome Completo': 'Exemplo Treinador',
        'Sexo (Masculino/Feminino)': 'Masculino',
        'Data Nascimento (AAAA-MM-DD)': '1985-05-15',
        'Telemóvel': '987654321',
        'Email': 'treinador@exemplo.com',
        'Posição (Guarda-redes/Fixo/Ala/Pivot/Universal)': '',
        'Cargo Staff (Apenas se Staff)': 'Treinador',
        'Pé Preferido (Direito/Esquerdo/Ambos)': '',
        'Número FIFA': '',
        'Número AFVIANA': '',
        'Encarregado Educação': '',
        'Contacto Encarregado': ''
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Modelo Importação');
    XLSX.writeFile(wb, 'modelo_importacao_futsal.xlsx');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const newPlayers: Player[] = jsonData.map((row: any) => ({
          id: crypto.randomUUID(),
          seasonId: activeSeasonId,
          clubId: activeClubId || 'default_club',
          teamId: '', // Will need to be assigned manually or via another column
          category: (row['Categoria (Jogador/Staff)'] || 'Jogador') as MemberCategory,
          name: row['Nome Completo'] || 'Sem Nome',
          gender: (row['Sexo (Masculino/Feminino)'] || 'Masculino') as Gender,
          birthDate: row['Data Nascimento (AAAA-MM-DD)'] || new Date().toISOString().split('T')[0],
          phone: String(row['Telemóvel'] || ''),
          email: row['Email'] || '',
          guardianName: row['Encarregado Educação'] || '',
          guardianContact: String(row['Contacto Encarregado'] || ''),
          fifaNumber: String(row['Número FIFA'] || ''),
          afVianaNumber: String(row['Número AFVIANA'] || ''),
          position: row['Posição (Guarda-redes/Fixo/Ala/Pivot/Universal)'] as Position,
          staffRole: row['Cargo Staff (Apenas se Staff)'] as StaffRole,
          preferredFoot: row['Pé Preferido (Direito/Esquerdo/Ambos)'] as PreferredFoot,
          isActive: true,
          updatedAt: new Date().toISOString()
        }));

        setPlayers(prev => [...prev, ...newPlayers]);
        alert(`${newPlayers.length} membros importados com sucesso!`);
        e.target.value = ''; // Reset input
      } catch (err) {
        alert('Erro ao processar o ficheiro Excel. Verifique se o formato está correto.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCloseSeason = async () => {
    if (!nextSeasonName.trim()) {
      alert(t.field_required);
      return;
    }

    const newSeasonId = crypto.randomUUID();
    const newSeason: Season = {
      id: newSeasonId,
      clubId: activeClubId || 'default_club',
      name: nextSeasonName,
      isActive: true
    };

    // Deactivate current season
    const updatedSeasons = seasons.map(s => ({ ...s, isActive: s.id === newSeasonId }));
    setSeasons([...updatedSeasons.filter(s => s.id !== newSeasonId), newSeason]);

    // Transition players
    const playersToTransition = currentSeasonPlayers.filter(p => transitionPlayerIds.has(p.id));
    const transitionedPlayers: Player[] = playersToTransition.map(p => ({
      ...p,
      id: crypto.randomUUID(),
      seasonId: newSeasonId,
      clubId: activeClubId || 'default_club',
      updatedAt: new Date().toISOString()
    }));

    setPlayers(prev => [...prev, ...transitionedPlayers]);

    const updatedUsers = users.map(u => {
      if (['Coordenador', 'Presidente'].includes(u.role)) return u; // Admin always transits
      if (u.role === 'Jogador') return u; // Players are handled by the Players table transition
      return {
        ...u,
        isActive: transitionUserIds.has(u.id)
      };
    });
    
    // Save users async
    for (const u of updatedUsers) {
      if (!['Coordenador', 'Presidente', 'Jogador'].includes(u.role)) {
        try {
          await fetch(`/api/users/${u.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(u)
          });
        } catch (error) {
          console.error("Failed to update transitioned user:", error);
        }
      }
    }
    setUsers(updatedUsers);

    setActiveSeasonId(newSeasonId);
    setIsClosingSeason(false);
    setNextSeasonName('');
    setTransitionPlayerIds(new Set());
    alert(t.transitionSuccess);
  };

  useEffect(() => {
    if (isClosingSeason && !nextSeasonName) {
      const currentSeason = seasons.find(s => s.id === activeSeasonId);
      if (currentSeason && currentSeason.name.includes('/')) {
        const [start, end] = currentSeason.name.split('/').map(Number);
        if (!isNaN(start) && !isNaN(end)) {
          setNextSeasonName(`${start + 1}/${end + 1}`);
        }
      }
    }
  }, [isClosingSeason, activeSeasonId, seasons, nextSeasonName]);

  const staffUsers = users.filter(u => u.role !== 'Jogador' && u.id !== 'admin');

  const toggleTransitionPlayer = (id: string) => {
    const newSet = new Set(transitionPlayerIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setTransitionPlayerIds(newSet);
  };

  const toggleTransitionUser = (id: string) => {
    const newSet = new Set(transitionUserIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setTransitionUserIds(newSet);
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
                <select 
                  name="role" 
                  value={currentFormRole} 
                  onChange={(e) => {
                    const role = e.target.value as Role;
                    setCurrentFormRole(role);
                    if (role === 'Jogador') {
                      const allowed = getAllowedEscaloesForPlayer(playerBaseEscalao);
                      if (selectedEscaloes.length === 0 || !selectedEscaloes.some(esc => allowed.includes(esc))) {
                        setSelectedEscaloes([playerBaseEscalao]);
                      }
                    } else if (!['Treinador', 'Diretor', 'Delegado'].includes(role)) {
                      setSelectedTeams([]);
                      setSelectedEscaloes([]);
                    }
                  }}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="Treinador">{t.coach}</option>
                  <option value="Coordenador">{t.coordinator}</option>
                  <option value="Jogador">{t.player}</option>
                  <option value="Diretor">{t.director}</option>
                  <option value="Presidente">{t.president}</option>
                  <option value="Delegado">{t.delegate}</option>
                </select>
              </div>

              {currentFormRole === 'Jogador' && (
                <div className="space-y-3 p-3.5 bg-indigo-50/60 rounded-2xl border border-indigo-100">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">Inscrição em Escalões</h4>
                  </div>

                  {currentSeasonPlayers.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Vincular a Atleta Existente</label>
                      <select
                        value={selectedPlayerId || ''}
                        onChange={(e) => {
                          const pId = e.target.value;
                          setSelectedPlayerId(pId || null);
                          if (pId) {
                            const p = players.find(player => player.id === pId);
                            if (p) {
                              const natEsc = (p.baseEscalao as Escalao) || (p.birthDate ? estimateNaturalEscalao(p.birthDate, currentSeason?.name) : null);
                              if (natEsc) {
                                setPlayerBaseEscalao(natEsc);
                                const allowed = getAllowedEscaloesForPlayer(natEsc);
                                setSelectedEscaloes(prev => {
                                  const valid = prev.filter(esc => allowed.includes(esc));
                                  return valid.length > 0 ? valid : [natEsc];
                                });
                              }
                            }
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="">-- Sem vínculo / Criar Novo Atleta --</option>
                        {currentSeasonPlayers.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.category || 'Atleta'})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Escalão Próprio / Natural do Jogador</label>
                    <select
                      value={playerBaseEscalao}
                      onChange={(e) => {
                        const newBase = e.target.value as Escalao;
                        setPlayerBaseEscalao(newBase);
                        const allowed = getAllowedEscaloesForPlayer(newBase);
                        setSelectedEscaloes(prev => {
                          const valid = prev.filter(esc => allowed.includes(esc));
                          return valid.length > 0 ? valid : [newBase];
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                    >
                      {ALL_ESCALOES.map(esc => (
                        <option key={esc} value={esc}>{t[esc.toLowerCase()] || esc}</option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white/80 p-2.5 rounded-xl border border-indigo-100 text-[11px] text-indigo-900 flex items-start gap-2">
                    <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Regulamento de Formação FPF:</p>
                      <p className="text-slate-600 leading-relaxed">
                        O jogador pode estar inscrito no seu escalão próprio e nos dois seguintes (até Juniores).
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Escalões em que está Inscrito</label>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {getAllowedEscaloesForPlayer(playerBaseEscalao).map((esc, index) => {
                        const isBase = esc === playerBaseEscalao;
                        const isSelected = selectedEscaloes.includes(esc);
                        return (
                          <label
                            key={esc}
                            className={cn(
                              "flex items-center justify-between p-2 rounded-xl text-xs font-semibold cursor-pointer border transition-colors",
                              isSelected ? "bg-white border-indigo-400 shadow-xs" : "bg-white/50 border-slate-200 text-slate-600 hover:bg-white"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedEscaloes([...selectedEscaloes, esc]);
                                  } else {
                                    if (selectedEscaloes.length === 1 && isSelected) {
                                      alert('O jogador deve ter pelo menos um escalão selecionado.');
                                      return;
                                    }
                                    setSelectedEscaloes(selectedEscaloes.filter(e => e !== esc));
                                  }
                                }}
                                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                              />
                              <span>{t[esc.toLowerCase()] || esc}</span>
                            </div>
                            <span className={cn(
                              "text-[9px] px-1.5 py-0.5 rounded font-bold uppercase",
                              isBase ? "bg-indigo-100 text-indigo-700" : index === 1 ? "bg-amber-100 text-amber-800" : "bg-purple-100 text-purple-800"
                            )}>
                              {isBase ? 'Escalão Próprio' : index === 1 ? '+1 Escalão' : '+2 Escalões'}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {['Treinador', 'Diretor', 'Delegado'].includes(currentFormRole) && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{t.activeEscaloes}</label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50">
                    {activeEscaloes.map(esc => (
                      <label key={esc} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={selectedEscaloes.includes(esc)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedEscaloes([...selectedEscaloes, esc]);
                            else setSelectedEscaloes(selectedEscaloes.filter(e => e !== esc));
                          }}
                          className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                        />
                        {t[esc.toLowerCase()] || esc}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <input 
                  type="checkbox" 
                  name="isActive" 
                  id="user_isActive"
                  defaultChecked={editingUser ? editingUser.isActive : true}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" 
                />
                <label htmlFor="user_isActive" className="text-sm font-semibold text-slate-700">Conta Ativa</label>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" />
                Guardar Utilizador
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {isClosingSeason && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-rose-50">
              <h3 className="text-lg font-bold text-rose-900">{t.closeSeasonTitle}</h3>
              <button onClick={() => setIsClosingSeason(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">{t.nextSeasonName}</label>
                <input 
                  required 
                  value={nextSeasonName}
                  onChange={(e) => setNextSeasonName(e.target.value)}
                  placeholder="ex: 2026/2027"
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500 outline-none" 
                />
              </div>
              
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-2">{t.closeSeasonDesc}</p>
                <div className="grid gap-2">
                  {currentSeasonPlayers.map(p => (
                    <button
                      key={p.id}
                      onClick={() => toggleTransitionPlayer(p.id)}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all text-left",
                        transitionPlayerIds.has(p.id) 
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900" 
                          : "border-slate-100 hover:border-slate-200 text-slate-600"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center font-bold text-xs border border-slate-100">
                          {p.name.charAt(0)}
                        </div>
                        <span className="text-xs font-bold">{p.name}</span>
                      </div>
                      {transitionPlayerIds.has(p.id) && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-700 mb-2">Transitar Staff</p>
                <div className="grid gap-2">
                  {staffUsers.map(u => (
                    <button
                      key={u.id}
                      onClick={() => toggleTransitionUser(u.id)}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all text-left",
                        transitionUserIds.has(u.id) 
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900" 
                          : "border-slate-100 hover:border-slate-200 text-slate-600"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center font-bold text-xs border border-slate-100">
                          {u.name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold">{u.name}</span>
                          <span className="text-[10px] text-slate-400 capitalize">{u.role}</span>
                        </div>
                      </div>
                      {transitionUserIds.has(u.id) && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <button 
                onClick={handleCloseSeason}
                className="w-full bg-rose-600 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-rose-700 transition-all flex items-center justify-center gap-2"
              >
                <Trophy className="w-5 h-5" />
                {t.transitionPlayers}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Search and Active/Inactive Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar por nome, email ou cargo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-full sm:w-auto self-stretch sm:self-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={cn(
              "flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
              statusFilter === 'all'
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Todos ({users.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={cn(
              "flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5",
              statusFilter === 'active'
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Ativos ({users.filter(u => u.isActive).length})
          </button>
          <button
            onClick={() => setStatusFilter('inactive')}
            className={cn(
              "flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5",
              statusFilter === 'inactive'
                ? "bg-white text-rose-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            Inativos ({users.filter(u => !u.isActive).length})
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {users
          .filter(user => {
            const query = searchQuery.trim().toLowerCase();
            const matchesSearch = !query || 
              user.name.toLowerCase().includes(query) || 
              user.email.toLowerCase().includes(query) ||
              user.role.toLowerCase().includes(query);
            const matchesStatus = statusFilter === 'all' 
              ? true 
              : statusFilter === 'active' 
                ? user.isActive 
                : !user.isActive;
            return matchesSearch && matchesStatus;
          })
          .map(user => (
            <div key={user.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between group hover:shadow-md transition-all">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 font-bold shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{user.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                      user.role === 'Jogador' ? "bg-purple-100 text-purple-700 border border-purple-200" : "bg-indigo-50 text-indigo-600"
                    )}>
                      {user.role}
                    </span>
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                      user.isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    )}>
                      {user.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                    <span className="text-xs text-slate-400">{user.email}</span>
                    <button
                      type="button"
                      onClick={() => setRevealedPasswords(prev => ({ ...prev, [user.id]: !prev[user.id] }))}
                      className="text-xs text-slate-500 font-mono border-l border-slate-200 pl-2 hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer"
                      title="Clique para ver ou ocultar palavra-passe"
                    >
                      <span>PW:</span>
                      <span className={cn(
                        "transition-all",
                        revealedPasswords[user.id] ? "font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded select-all" : "blur hover:blur-none"
                      )}>
                        {user.password || 'Sem password'}
                      </span>
                    </button>
                  </div>
                  {user.escaloes && user.escaloes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[10px] font-semibold text-slate-400">
                        {user.role === 'Jogador' ? 'Inscrição Escalões:' : 'Escalões:'}
                      </span>
                      {user.escaloes.map(esc => (
                        <span 
                          key={esc} 
                          className={cn(
                            "text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border",
                            user.role === 'Jogador' 
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200" 
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          )}
                        >
                          {t[esc.toLowerCase()] || esc}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setEditingUser(user)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors">
                  <Edit3 className="w-5 h-5" />
                </button>
                <button onClick={() => deleteUser(user.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}

        {users.filter(user => {
          const query = searchQuery.trim().toLowerCase();
          const matchesSearch = !query || 
            user.name.toLowerCase().includes(query) || 
            user.email.toLowerCase().includes(query) ||
            user.role.toLowerCase().includes(query);
          const matchesStatus = statusFilter === 'all' 
            ? true 
            : statusFilter === 'active' 
              ? user.isActive 
              : !user.isActive;
          return matchesSearch && matchesStatus;
        }).length === 0 && (
          <div className="bg-white p-8 rounded-2xl border border-slate-100 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Nenhum utilizador encontrado</p>
            <p className="text-xs text-slate-400 mt-1">Tente ajustar o termo de pesquisa ou o filtro de estado (Ativos/Inativos).</p>
          </div>
        )}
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

          <button 
            onClick={() => setIsClosingSeason(true)}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-rose-50 text-rose-600 font-bold rounded-2xl hover:bg-rose-100 transition-all border border-rose-100 sm:col-span-2"
          >
            <Trophy className="w-5 h-5" />
            {t.closeSeason}
          </button>
        </div>
        
        <div className="mt-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
          <p className="text-[10px] text-amber-700 leading-relaxed">
            <strong>Aviso:</strong> O restauro de um backup irá substituir permanentemente todos os dados atuais (jogadores, jogos, assiduidade e utilizadores). Recomendamos que faça um backup antes de restaurar.
          </p>
        </div>
      </div>

      <div className="mt-6 p-6 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-xl">
              <ShieldCheck className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Integridade do Sistema</h3>
              <p className="text-xs text-slate-500">Verificar consistência de dados e erros</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Auto-verificar no arranque</span>
              <button 
                onClick={toggleAutoCheck}
                className={cn(
                  "w-10 h-5 rounded-full transition-colors relative",
                  autoCheck ? "bg-indigo-600" : "bg-slate-200"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                  autoCheck ? "left-6" : "left-1"
                )} />
              </button>
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <button 
            onClick={() => {
              runIntegrityCheck();
              setShowIntegrity(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            <ShieldCheck className="w-5 h-5" />
            Executar Verificação Completa
          </button>

          {showIntegrity && integrityReport && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }} 
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4 space-y-3"
            >
              <div className={cn(
                "p-4 rounded-2xl border flex items-center gap-3",
                integrityReport.status === 'ok' ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                integrityReport.status === 'warning' ? "bg-amber-50 border-amber-100 text-amber-700" :
                "bg-rose-50 border-rose-100 text-rose-700"
              )}>
                {integrityReport.status === 'ok' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                <div>
                  <p className="font-bold text-sm">
                    {integrityReport.status === 'ok' ? 'Sistema Íntegro' : 
                     integrityReport.status === 'warning' ? 'Avisos Encontrados' : 'Erros Críticos Encontrados'}
                  </p>
                  <p className="text-[10px] opacity-80">Última verificação: {format(parseISO(integrityReport.timestamp), 'HH:mm:ss')}</p>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                {integrityReport.checks.map((check: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{check.name}</span>
                      <span className="text-xs text-slate-700">{check.message}</span>
                    </div>
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      check.status === 'pass' ? "bg-emerald-500" :
                      check.status === 'warn' ? "bg-amber-500" : "bg-rose-500"
                    )} />
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className="mt-6 p-6 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-50 rounded-xl">
            <Mail className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Configuração SMTP</h3>
            <p className="text-xs text-slate-500">Configure o servidor de email para notificações</p>
          </div>
        </div>

        <form 
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            setSmtpConfig({
              host: formData.get('host') as string,
              port: parseInt(formData.get('port') as string) || 587,
              user: formData.get('user') as string,
              pass: formData.get('pass') as string,
              secure: formData.get('secure') === 'on',
              fromName: formData.get('fromName') as string,
              fromEmail: formData.get('fromEmail') as string,
            });
            alert('Configuração SMTP guardada com sucesso!');
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Servidor SMTP (Host)</label>
              <input 
                name="host" 
                defaultValue={smtpConfig.host}
                placeholder="ex: smtp.gmail.com"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Porta</label>
              <input 
                type="number"
                name="port" 
                defaultValue={smtpConfig.port}
                placeholder="587"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Utilizador</label>
              <input 
                name="user" 
                defaultValue={smtpConfig.user}
                placeholder="Email ou utilizador"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Palavra-passe</label>
              <input 
                type="password"
                name="pass" 
                defaultValue={smtpConfig.pass}
                placeholder="••••••••"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Nome do Remetente</label>
              <input 
                name="fromName" 
                defaultValue={smtpConfig.fromName}
                placeholder="Futsal Manager"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email do Remetente</label>
              <input 
                type="email"
                name="fromEmail" 
                defaultValue={smtpConfig.fromEmail}
                placeholder="no-reply@futsal.com"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
            <input 
              type="checkbox" 
              name="secure" 
              id="secure"
              defaultChecked={smtpConfig.secure}
              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
            />
            <label htmlFor="secure" className="text-sm font-semibold text-slate-700 cursor-pointer">
              Usar SSL/TLS (Secure Connection)
            </label>
          </div>

          <button type="submit" className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl shadow-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
            <Save className="w-5 h-5" />
            Guardar Configuração SMTP
          </button>
        </form>
      </div>

      <div className="mt-6 p-6 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-50 rounded-xl">
            <Upload className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Importação de Jogadores</h3>
            <p className="text-xs text-slate-500">Importe vários membros de uma vez via Excel</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button 
            onClick={downloadTemplate}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-slate-50 text-slate-700 font-bold rounded-2xl hover:bg-slate-100 transition-all border border-slate-100"
          >
            <Download className="w-5 h-5" />
            Descarregar Modelo Excel
          </button>
          
          <label className="flex items-center justify-center gap-2 px-6 py-4 bg-emerald-50 text-emerald-600 font-bold rounded-2xl hover:bg-emerald-100 transition-all border border-emerald-100 cursor-pointer">
            <Upload className="w-5 h-5" />
            Importar Ficheiro Excel
            <input 
              type="file" 
              accept=".xlsx, .xls" 
              onChange={handleImportExcel} 
              className="hidden" 
            />
          </label>
        </div>
        
        <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <p className="text-[10px] text-slate-500 leading-relaxed">
            <strong>Instruções:</strong> Descarregue o modelo, preencha os dados respeitando as colunas e as opções sugeridas (ex: Ala, Fixo, etc.) e faça o upload do ficheiro preenchido. Os jogadores serão adicionados à época ativa.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function EquipmentTab({ players, equipmentRecords, setEquipmentRecords, seasonId, clubId, currentUser, t }: { 
  players: Player[], 
  equipmentRecords: EquipmentRecord[], 
  setEquipmentRecords: React.Dispatch<React.SetStateAction<EquipmentRecord[]>>,
  seasonId: string,
  clubId: string | null,
  currentUser: User,
  t: any
}) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(
    currentUser.role === 'Jogador' ? (currentUser.playerId || null) : null
  );

  const squadPlayers = players.filter(p => p.isActive);
  const isJogador = currentUser.role === 'Jogador';

  const getRecord = (playerId: string) => {
    const record = equipmentRecords.find(r => r.playerId === playerId && r.seasonId === seasonId);
    if (record) return record;

    const defaultItem = (): EquipmentItem => ({ size: 'M', delivered: false });
    return {
      id: crypto.randomUUID(),
      playerId,
      seasonId,
      clubId: clubId || 'default_club',
      items: {
        polo: defaultItem(),
        shorts: defaultItem(),
        tracksuit: defaultItem(),
        hoodie: defaultItem(),
        jacket: defaultItem(),
        socks: defaultItem(),
        bag: defaultItem(),
        matchShorts: defaultItem(),
        matchJersey: defaultItem(),
        trainingShorts: defaultItem(),
        trainingJersey: defaultItem(),
      },
      preferredNumber: ''
    } as EquipmentRecord;
  };

  const updateRecord = (playerId: string, updates: Partial<EquipmentRecord>) => {
    const existing = equipmentRecords.find(r => r.playerId === playerId && r.seasonId === seasonId);
    if (existing) {
      setEquipmentRecords(equipmentRecords.map(r => 
        (r.playerId === playerId && r.seasonId === seasonId) ? { ...r, ...updates } : r
      ));
    } else {
      const newRecord = { ...getRecord(playerId), ...updates };
      setEquipmentRecords([...equipmentRecords, newRecord]);
    }
  };

  const updateItem = (playerId: string, itemKey: keyof EquipmentRecord['items'], field: keyof EquipmentItem, value: any) => {
    const record = getRecord(playerId);
    const updatedItems = { ...record.items };
    const updatedItem = { ...updatedItems[itemKey] };

    if (field === 'delivered' && value === true) {
      updatedItem.deliveryDate = new Date().toISOString();
    } else if (field === 'delivered' && value === false) {
      updatedItem.deliveryDate = undefined;
    }

    (updatedItem as any)[field] = value;
    updatedItems[itemKey] = updatedItem;
    updateRecord(playerId, { items: updatedItems });
  };

  const itemLabels: { [key in keyof EquipmentRecord['items']]: string } = {
    polo: 'Polo',
    shorts: 'Calção',
    tracksuit: 'Fato de Treino',
    hoodie: 'Hoodie',
    jacket: 'Casaco',
    socks: 'Meias',
    bag: 'Saco',
    matchShorts: 'Calção de Jogo',
    matchJersey: 'Camisola de Jogo',
    trainingShorts: 'Calção de Treino',
    trainingJersey: 'Camisola de Treino',
  };

  const exportPlayerPDF = (player: Player) => {
    const record = getRecord(player.id);
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text('Ficha de Equipamento', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Jogador: ${player.name}`, 20, 40);
    doc.text(`Época: ${seasonId}`, 20, 50);
    doc.text(`Número Preferencial: ${record.preferredNumber || '-'}`, 20, 60);

    const tableData = Object.entries(itemLabels).map(([key, label]) => {
      const item = record.items[key as keyof EquipmentRecord['items']];
      return [
        label,
        item.size,
        item.delivered ? 'Entregue' : 'Pendente',
        item.deliveryDate ? format(parseISO(item.deliveryDate), 'dd/MM/yyyy') : '-'
      ];
    });

    (doc as any).autoTable({
      startY: 70,
      head: [['Artigo', 'Tamanho', 'Estado', 'Data Entrega']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillStyle: [79, 70, 229] }
    });

    doc.save(`equipamento_${player.name.replace(/\s+/g, '_')}.pdf`);
  };

  const exportSquadPDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    doc.text(`Listagem de Equipamentos - Plantel ${seasonId}`, 148, 20, { align: 'center' });

    const tableData = squadPlayers.map(player => {
      const record = getRecord(player.id);
      return [
        player.name,
        record.preferredNumber || '-',
        record.items.polo.size,
        record.items.shorts.size,
        record.items.tracksuit.size,
        record.items.hoodie.size,
        record.items.jacket.size,
        record.items.socks.size,
        record.items.bag.size,
        record.items.matchShorts.size,
        record.items.matchJersey.size,
        record.items.trainingShorts.size,
        record.items.trainingJersey.size,
      ];
    });

    (doc as any).autoTable({
      startY: 30,
      head: [['Jogador', 'Nº', 'Polo', 'Calç.', 'Fato', 'Hood.', 'Cas.', 'Meias', 'Saco', 'C.Jogo', 'Jers.', 'C.Tre.', 'J.Tre.']],
      body: tableData,
      styles: { fontSize: 7 },
      headStyles: { fillStyle: [79, 70, 229] }
    });

    doc.save(`equipamentos_plantel_${seasonId}.pdf`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Equipamentos</h2>
        <button 
          onClick={exportSquadPDF}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 transition-all font-bold text-sm"
        >
          <Download className="w-4 h-4" />
          Exportar Plantel
        </button>
      </div>

      <div className="space-y-6">
        {!isJogador && (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
            <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Jogador</label>
            <select 
              className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              value={selectedPlayerId || ''}
            >
              <option value="">Escolha um jogador...</option>
              {squadPlayers.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}

        {selectedPlayerId && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {players.find(p => p.id === selectedPlayerId)?.name}
                  </h3>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mt-1">Gestão de Tamanhos e Entregas</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      const p = players.find(p => p.id === selectedPlayerId);
                      if (p) exportPlayerPDF(p);
                    }}
                    className="p-2 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-all"
                    title="Exportar PDF"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="mb-6 p-4 bg-indigo-50 rounded-2xl border border-indigo-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-xl shadow-sm">
                    <Trophy className="w-5 h-5 text-indigo-600" />
                  </div>
                  <span className="font-bold text-indigo-900">Número Preferencial</span>
                </div>
                <input 
                  type="text"
                  maxLength={2}
                  value={getRecord(selectedPlayerId).preferredNumber}
                  onChange={(e) => updateRecord(selectedPlayerId, { preferredNumber: e.target.value.replace(/\D/g, '') })}
                  className="w-16 px-3 py-2 rounded-xl border border-indigo-200 text-center font-bold text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="00"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left border-b border-slate-100">
                      <th className="pb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Artigo</th>
                      <th className="pb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Tamanho</th>
                      <th className="pb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Entregue</th>
                      <th className="pb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Data</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {(Object.keys(itemLabels) as Array<keyof EquipmentRecord['items']>).map(key => {
                      const record = getRecord(selectedPlayerId);
                      const item = record.items[key];
                      return (
                        <tr key={key} className="group hover:bg-slate-50/50 transition-colors">
                          <td className="py-4">
                            <span className="text-sm font-bold text-slate-700">{itemLabels[key]}</span>
                          </td>
                          <td className="py-4 text-center">
                            <select 
                              value={item.size}
                              onChange={(e) => updateItem(selectedPlayerId, key, 'size', e.target.value)}
                              className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                              {['S', 'M', 'L', 'XL', 'XXL'].map(size => (
                                <option key={size} value={size}>{size}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-4 text-center">
                            <button 
                              disabled={isJogador}
                              onClick={() => updateItem(selectedPlayerId, key, 'delivered', !item.delivered)}
                              className={cn(
                                "p-2 rounded-xl transition-all",
                                item.delivered ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400",
                                isJogador && "opacity-50 cursor-not-allowed"
                              )}
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                          </td>
                          <td className="py-4 text-right">
                            <span className="text-[10px] font-bold text-slate-400">
                              {item.deliveryDate ? format(parseISO(item.deliveryDate), 'dd/MM/yyyy') : '-'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

function AgendaTab({ events, setEvents, players, opponents, seasonId, clubId, teamId, userRole, equipmentRecords, smtpConfig, onViewPlayer, t }: { 
  events: Event[], 
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>, 
  players: Player[], 
  opponents: Opponent[], 
  seasonId: string,
  clubId: string | null,
  teamId: string | null,
  userRole: Role,
  equipmentRecords: EquipmentRecord[],
  smtpConfig: SmtpConfig | null,
  onViewPlayer?: (player: Player) => void,
  t: any
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showCallUpId, setShowCallUpId] = useState<string | null>(null);
  const [formVenue, setFormVenue] = useState('');
  const [isHome, setIsHome] = useState(true);
  const [eventType, setEventType] = useState<EventType>('Treino');
  const [selectedOpponentId, setSelectedOpponentId] = useState('');
  const [gmailCallUpEvent, setGmailCallUpEvent] = useState<Event | null>(null);
  const [syncingGoogleEventId, setSyncingGoogleEventId] = useState<string | null>(null);
  const [creatingGoogleTaskId, setCreatingGoogleTaskId] = useState<string | null>(null);

  const handleCreateTaskForEvent = async (event: Event) => {
    setCreatingGoogleTaskId(event.id);
    try {
      const opp = opponents.find(o => o.id === event.opponentId);
      const title = `[Futsal] Preparar ${event.type}: ${opp ? `vs ${opp.name}` : (event.venue || 'Jogo')}`;
      const notes = `Data: ${event.date} às ${event.time}\nPavilhão: ${event.venue || 'A definir'}\n${event.meetingTime ? `Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''}`;
      const due = new Date(`${event.date}T12:00:00.000Z`).toISOString();
      await GoogleTasksService.createTask('@default', { title, notes, due });
      alert(`Tarefa "${title}" adicionada com sucesso ao seu Google Tasks!`);
    } catch (err: any) {
      alert(`Erro ao criar tarefa no Google Tasks: ${err.message}`);
    } finally {
      setCreatingGoogleTaskId(null);
    }
  };

  const syncEventToGoogle = async (event: Event) => {
    setSyncingGoogleEventId(event.id);
    try {
      const opp = opponents.find(o => o.id === event.opponentId);
      const summary = `[Futsal] ${event.type}: ${opp ? `vs ${opp.name}` : (event.venue || 'Jogo/Treino')}`;
      const startDateTime = new Date(`${event.date}T${event.time}:00`).toISOString();
      const endDate = new Date(`${event.date}T${event.time}:00`);
      endDate.setHours(endDate.getHours() + 2);

      const calData = {
        summary,
        description: `Local: ${event.venue}\n${event.meetingTime ? `Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''}`,
        location: event.venue,
        start: { dateTime: startDateTime },
        end: { dateTime: endDate.toISOString() },
      };

      if (event.googleCalendarEventId) {
        await GoogleCalendarService.updateEvent(event.googleCalendarEventId, calData);
      } else {
        const res = await GoogleCalendarService.createEvent(calData);
        setEvents(prev => prev.map(e => e.id === event.id ? { ...e, googleCalendarEventId: res.id } : e));
      }
      alert(`Evento "${summary}" sincronizado com sucesso no Google Calendar!`);
    } catch (err: any) {
      alert(`Erro ao sincronizar com Google Calendar: ${err.message}`);
    } finally {
      setSyncingGoogleEventId(null);
    }
  };

  const isStaff = ['Coordenador', 'Presidente', 'Treinador'].includes(userRole);

  useEffect(() => {
    if (editingEvent) {
      setFormVenue(editingEvent.venue);
      setIsHome(editingEvent.isHome ?? true);
      setEventType(editingEvent.type);
      setSelectedOpponentId(editingEvent.opponentId || '');
    } else if (isAdding) {
      setFormVenue('');
      setIsHome(true);
      setEventType('Treino');
      setSelectedOpponentId('');
    }
  }, [editingEvent, isAdding]);

  // Logic for venue auto-fill based on Home/Away and Opponent
  useEffect(() => {
    if (eventType === 'Jogo') {
      if (isHome) {
        setFormVenue('Pavilhão Municipal');
      } else if (selectedOpponentId) {
        const opp = opponents.find(o => o.id === selectedOpponentId);
        setFormVenue(opp?.location || 'Pavilhão Fora');
      } else {
        setFormVenue('Pavilhão Fora');
      }
    }
  }, [isHome, eventType, selectedOpponentId, opponents]);

  const showCallUp = events.find(e => e.id === showCallUpId);
  const filteredEvents = events.filter(e => e.seasonId === seasonId);

  const saveEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newEvent: Event = {
      id: editingEvent?.id || crypto.randomUUID(),
      seasonId: seasonId,
      clubId: clubId || 'default_club',
      teamId: teamId || '',
      type: eventType,
      isHome: eventType === 'Jogo' ? isHome : undefined,
      date: formData.get('date') as string,
      time: formData.get('time') as string,
      venue: formVenue,
      opponentId: selectedOpponentId || undefined,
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

  const exportCallUp = (event: Event, type: 'text' | 'pdf' | 'email') => {
    const calledPlayers = players.filter(p => event.callUpIds?.includes(p.id)).map(p => {
      const record = equipmentRecords.find(r => r.playerId === p.id);
      return { ...p, number: record?.preferredNumber || '-' };
    });
    const opponent = opponents.find(o => o.id === event.opponentId);
    
    const title = `🏆 CONVOCATÓRIA: ${opponent ? `vs ${opponent.name}` : 'Treino'}`;
    const details = `
📅 Data: ${format(parseISO(event.date), 'dd/MM/yyyy')}
⏰ Hora: ${event.time}
📍 Local: ${event.venue}
${event.meetingTime ? `🕒 Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''}
${event.departureTime ? `🚌 Saída: ${event.departureTime}` : ''}
    `;

    const playersList = `
🏃 JOGADORES CONVOCADOS:
${calledPlayers.map((p, i) => `${i + 1}. ${p.name} (${p.position}) - #${p.number}`).join('\n')}
    `;

    const footer = `\nBoa sorte equipa! ⚽🔥`;

    const fullText = `${title}\n${details}\n${playersList}${footer}`;

    if (type === 'text') {
      const url = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
      window.open(url, '_blank');
    } else if (type === 'email') {
      const subject = encodeURIComponent(title);
      const body = encodeURIComponent(fullText);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
    } else {
      const doc = new jsPDF();
      doc.setFontSize(20);
      doc.text('CONVOCATÓRIA', 105, 20, { align: 'center' });
      doc.setFontSize(12);
      doc.text(`Evento: ${event.type} ${opponent ? `vs ${opponent.name}` : ''}`, 20, 40);
      doc.text(`Data: ${format(parseISO(event.date), 'dd/MM/yyyy')} - ${event.time}`, 20, 50);
      doc.text(`Local: ${event.venue}`, 20, 60);
      if (event.meetingTime) doc.text(`Concentração: ${event.meetingTime} em ${event.meetingPlace}`, 20, 70);
      
      const tableData = calledPlayers.map((p, i) => [i + 1, p.name, p.position, p.number]);
      (doc as any).autoTable({
        startY: 80,
        head: [['#', 'Nome', 'Posição', 'Número']],
        body: tableData,
      });
      doc.save(`convocatoria_${event.date}.pdf`);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Agenda</h2>
        {isStaff && (
          <button onClick={() => setIsAdding(true)} className="bg-indigo-600 text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 transition-colors">
            <Plus className="w-6 h-6" />
          </button>
        )}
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
                  <select 
                    name="type" 
                    value={eventType} 
                    onChange={(e) => setEventType(e.target.value as EventType)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="Treino">Treino</option>
                    <option value="Jogo">Jogo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Data</label>
                  <input required type="date" name="date" defaultValue={editingEvent?.date} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              {eventType === 'Jogo' && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-center gap-4">
                  <span className="text-xs font-bold text-slate-500 uppercase">Local do Jogo:</span>
                  <div className="flex bg-white rounded-lg p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setIsHome(true)}
                      className={cn(
                        "px-4 py-1.5 rounded-md text-xs font-bold transition-all",
                        isHome ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"
                      )}
                    >
                      Casa
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsHome(false)}
                      className={cn(
                        "px-4 py-1.5 rounded-md text-xs font-bold transition-all",
                        !isHome ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"
                      )}
                    >
                      Fora
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Hora</label>
                  <input required type="time" name="time" defaultValue={editingEvent?.time} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Pavilhão/Local</label>
                  <input required name="venue" value={formVenue} onChange={(e) => setFormVenue(e.target.value)} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none" />
                  {eventType === 'Treino' && (
                    <div className="flex gap-2 mt-2">
                      <button 
                        type="button" 
                        onClick={() => setFormVenue('Pavilhão Municipal')}
                        className="text-[9px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded hover:bg-slate-200 transition-all"
                      >
                        Municipal
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setFormVenue('Pavilhão Escolar')}
                        className="text-[9px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded hover:bg-slate-200 transition-all"
                      >
                        Escolar
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Adversário (se Jogo)</label>
                <select 
                  name="opponentId" 
                  value={selectedOpponentId} 
                  onChange={(e) => setSelectedOpponentId(e.target.value)} 
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button onClick={() => exportCallUp(showCallUp, 'text')} className="flex items-center justify-center gap-1 bg-emerald-500 text-white py-2 rounded-xl text-[10px] font-bold hover:bg-emerald-600 transition-all cursor-pointer">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </button>
                <button onClick={() => exportCallUp(showCallUp, 'email')} className="flex items-center justify-center gap-1 bg-indigo-500 text-white py-2 rounded-xl text-[10px] font-bold hover:bg-indigo-600 transition-all cursor-pointer">
                  <Mail className="w-4 h-4" /> Email
                </button>
                <button 
                  onClick={() => setGmailCallUpEvent(showCallUp)} 
                  className="flex items-center justify-center gap-1 bg-red-600 text-white py-2 rounded-xl text-[10px] font-bold hover:bg-red-700 transition-all shadow-xs cursor-pointer"
                  title="Enviar Convocatória Oficial via Gmail"
                >
                  <Mail className="w-4 h-4" /> Gmail (API)
                </button>
                <button onClick={() => exportCallUp(showCallUp, 'pdf')} className="flex items-center justify-center gap-1 bg-rose-500 text-white py-2 rounded-xl text-[10px] font-bold hover:bg-rose-600 transition-all cursor-pointer">
                  <Download className="w-4 h-4" /> PDF
                </button>
              </div>
              <div className="space-y-2">
                {players.filter(p => (p.category === 'Jogador' || !p.category) && p.isActive).map(player => {
                  const isSelected = showCallUp.callUpIds?.includes(player.id);
                  const limitReached = (showCallUp.callUpIds?.length || 0) >= 14;
                  const record = equipmentRecords.find(r => r.playerId === player.id);
                  const number = record?.preferredNumber || '-';
                  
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
                        <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-xs font-bold">
                          {number !== '-' ? number : player.name.charAt(0)}
                        </div>
                        <div>
                          <p 
                            className="font-bold text-sm text-slate-700 leading-none cursor-pointer hover:text-indigo-600 transition-colors"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); if(onViewPlayer) onViewPlayer(player); }}
                          >
                            {player.name}
                          </p>
                          <p className="text-[10px] font-medium text-slate-400 mt-1 uppercase tracking-wider">{player.position || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "text-[9px] font-bold px-2 py-0.5 rounded-full uppercase",
                          isSelected ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"
                        )}>
                          {isSelected ? 'Convocado' : 'Não'}
                        </span>
                        <input 
                          type="checkbox" 
                          checked={isSelected} 
                          disabled={!isSelected && limitReached}
                          onChange={() => toggleCallUp(showCallUp.id, player.id)}
                          className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {gmailCallUpEvent && (
        <CallUpGmailModal
          event={gmailCallUpEvent}
          players={players}
          opponents={opponents}
          onClose={() => setGmailCallUpEvent(null)}
        />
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
                        {event.type === 'Jogo' && event.isHome !== undefined && (
                          <span className={cn(
                            "text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase",
                            event.isHome ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          )}>
                            {event.isHome ? 'Casa' : 'Fora'}
                          </span>
                        )}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1"><RotateCcw className="w-3 h-3" /> {event.time}</span>
                        <span className="flex items-center gap-1"><ChevronRight className="w-3 h-3" /> {event.venue}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => syncEventToGoogle(event)} 
                      disabled={syncingGoogleEventId === event.id}
                      className={cn(
                        "p-2 rounded-lg transition-all text-xs flex items-center gap-1 cursor-pointer",
                        event.googleCalendarEventId 
                          ? "bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold" 
                          : "bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                      )}
                      title={event.googleCalendarEventId ? "Sincronizado com Google Calendar (Clique para atualizar)" : "Sincronizar no Google Calendar"}
                    >
                      <Calendar className="w-4 h-4" />
                      {syncingGoogleEventId === event.id ? (
                        <span className="text-[9px] font-bold text-blue-600 animate-pulse">...</span>
                      ) : event.googleCalendarEventId ? (
                        <span className="text-[9px] font-bold text-blue-600 hidden sm:inline">Google</span>
                      ) : null}
                    </button>
                    <button
                      onClick={() => handleCreateTaskForEvent(event)}
                      disabled={creatingGoogleTaskId === event.id}
                      className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-all text-xs flex items-center gap-1 cursor-pointer"
                      title="Adicionar tarefa deste jogo ao Google Tasks"
                    >
                      <CheckSquare className="w-4 h-4" />
                      {creatingGoogleTaskId === event.id ? (
                        <span className="text-[9px] font-bold text-emerald-600 animate-pulse">...</span>
                      ) : (
                        <span className="text-[9px] font-bold text-emerald-700 hidden sm:inline">Tasks</span>
                      )}
                    </button>
                    <button onClick={() => setShowCallUpId(event.id)} className="p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-all cursor-pointer" title="Convocatória">
                      <ClipboardCheck className="w-5 h-5" />
                    </button>
                    {isStaff && (
                      <>
                        <button onClick={() => setEditingEvent(event)} className="p-2 text-slate-400 hover:text-indigo-600 rounded-lg cursor-pointer" title="Editar">
                          <Edit3 className="w-5 h-5" />
                        </button>
                        <button onClick={() => deleteEvent(event.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer" title="Eliminar">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {event.callUpIds && event.callUpIds.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">Convocados:</span>
                    {event.callUpIds.map(pid => {
                      const p = players.find(pl => pl.id === pid);
                      return p ? (
                        <div 
                          key={pid} 
                          className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[8px] font-bold shrink-0 border border-white shadow-sm cursor-pointer hover:bg-slate-200" 
                          title={p.name}
                          onClick={() => { if(onViewPlayer) onViewPlayer(p); }}
                        >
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

function AttendanceTab({ attendances, setAttendances, events, players, seasonId, clubId, teamId, userRole, onViewPlayer, t }: { 
  attendances: Attendance[], 
  setAttendances: React.Dispatch<React.SetStateAction<Attendance[]>>, 
  events: Event[], 
  players: Player[], 
  seasonId: string,
  clubId: string | null,
  teamId: string | null,
  userRole: Role,
  onViewPlayer?: (player: Player) => void,
  t: any
}) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'player'>('day');

  const isStaff = ['Coordenador', 'Presidente', 'Treinador'].includes(userRole);

  const trainingEvents = events.filter(e => e.type === 'Treino');
  const selectedEvent = trainingEvents.find(e => e.id === selectedEventId);
  const currentAttendance = attendances.find(a => a.eventId === selectedEventId);

  const updateAttendanceStatus = (playerId: string, status: AttendanceStatus) => {
    if (!selectedEventId) return;
    const existing = attendances.find(a => a.eventId === selectedEventId);
    if (existing) {
      const nextStatuses = { ...existing.playerStatuses };
      if (nextStatuses[playerId] === status) {
        delete nextStatuses[playerId];
      } else {
        nextStatuses[playerId] = status;
      }
      setAttendances(attendances.map(a => a.id === existing.id ? { ...a, playerStatuses: nextStatuses } : a));
    } else {
      setAttendances([...attendances, {
        id: crypto.randomUUID(),
        seasonId: seasonId,
        clubId: clubId || 'default_club',
        teamId: teamId || '',
        eventId: selectedEventId,
        playerStatuses: { [playerId]: status },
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

    const playerStats = players.filter(p => p.category === 'Jogador' || !p.category).map(p => {
      const presenceCount = filteredAttendances.filter(a => 
        a.playerStatuses?.[p.id] === 'Presente' || 
        a.playerStatuses?.[p.id] === 'Atrasado' || 
        (a as any).playerIds?.includes(p.id)
      ).length;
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
              <div className="flex gap-1">
                <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full" title="Presente">
                  {Object.values(currentAttendance?.playerStatuses || {}).filter(s => s === 'Presente').length} P
                </span>
                <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full" title="Atrasado">
                  {Object.values(currentAttendance?.playerStatuses || {}).filter(s => s === 'Atrasado').length} A
                </span>
                <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full" title="Falta Justificada">
                  {Object.values(currentAttendance?.playerStatuses || {}).filter(s => s === 'Falta Justificada').length} FJ
                </span>
                <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full" title="Falta Não Justificada">
                  {Object.values(currentAttendance?.playerStatuses || {}).filter(s => s === 'Falta Não Justificada').length} FNJ
                </span>
              </div>
            </div>
            <div className="space-y-2">
              {players.filter(p => (p.category === 'Jogador' || !p.category) && p.isActive).map(player => {
                const status = currentAttendance?.playerStatuses[player.id];
                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white hover:bg-slate-50 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                        {player.name.charAt(0)}
                      </div>
                      <button 
                        onClick={() => { if(onViewPlayer) onViewPlayer(player); }}
                        className="text-sm font-bold text-slate-700 hover:text-indigo-600 transition-colors text-left"
                      >
                        {player.name}
                      </button>
                    </div>
                    <div className="flex gap-1">
                      {(['Presente', 'Atrasado', 'Falta Justificada', 'Falta Não Justificada'] as AttendanceStatus[]).map(s => (
                        <button
                          key={s}
                          disabled={!isStaff}
                          onClick={() => updateAttendanceStatus(player.id, s)}
                          className={cn(
                            "px-2 py-1.5 rounded-lg text-[9px] font-bold transition-all border",
                            status === s
                              ? s === 'Presente' ? "bg-emerald-600 border-emerald-600 text-white" :
                                s === 'Atrasado' ? "bg-amber-500 border-amber-500 text-white" :
                                s === 'Falta Justificada' ? "bg-blue-500 border-blue-500 text-white" :
                                "bg-rose-600 border-rose-600 text-white"
                              : "bg-white border-slate-200 text-slate-400 hover:bg-slate-50",
                            !isStaff && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          {s === 'Presente' ? 'PRE' : s === 'Atrasado' ? 'ATR' : s === 'Falta Justificada' ? 'FJ' : 'FNJ'}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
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

function MatchTab({ matchStats, setMatchStats, events, players, opponents, seasonId, clubId, teamId, onViewPlayer, t }: { 
  matchStats: MatchStats[], 
  setMatchStats: React.Dispatch<React.SetStateAction<MatchStats[]>>, 
  events: Event[], 
  players: Player[], 
  opponents: Opponent[], 
  seasonId: string, 
  clubId: string | null,
  teamId: string | null,
  onViewPlayer?: (player: Player) => void,
  t: any 
}) {
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [startingFive, setStartingFive] = useState<string[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const squadPlayers = players.filter(p => (p.category === 'Jogador' || !p.category) && p.isActive);

  const matches = events.filter(e => e.type === 'Jogo').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const currentMatch = matches.find(m => m.id === selectedMatchId);
  const currentStats = matchStats.find(s => s.eventId === selectedMatchId);
  const currentOpponent = opponents.find(o => o.id === currentMatch?.opponentId);

  const [showAllMatches, setShowAllMatches] = useState(false);
  const displayedMatches = showAllMatches ? matches : matches.slice(0, 3);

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
    const pId = playerId || selectedPlayerId || undefined;
    const newEvent = { minute, type, playerId: pId };
    
    const existing = matchStats.find(s => s.eventId === selectedMatchId);
    if (existing) {
      setMatchStats(matchStats.map(s => s.eventId === selectedMatchId ? { ...s, events: [...s.events, newEvent] } : s));
    } else {
      setMatchStats([...matchStats, {
        id: crypto.randomUUID(),
        seasonId: seasonId,
        clubId: clubId || 'default_club',
        teamId: teamId || '',
        eventId: selectedMatchId,
        startingFiveIds: startingFive,
        events: [newEvent],
        playerMinutes: {}
      }]);
    }
  };

  const updateMinutes = (playerId: string, minutes: number) => {
    if (!selectedMatchId) return;
    const existing = matchStats.find(s => s.eventId === selectedMatchId);
    if (existing) {
      const nextMinutes = { ...(existing.playerMinutes || {}), [playerId]: minutes };
      setMatchStats(matchStats.map(s => s.eventId === selectedMatchId ? { ...s, playerMinutes: nextMinutes } : s));
    } else {
      setMatchStats([...matchStats, {
        id: crypto.randomUUID(),
        seasonId: seasonId,
        clubId: clubId || 'default_club',
        teamId: teamId || '',
        eventId: selectedMatchId,
        startingFiveIds: startingFive,
        events: [],
        playerMinutes: { [playerId]: minutes }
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
      ['Assistências', getStatCount('assistência')],
      ['Remates', getStatCount('remate')],
      ['Desarmes', getStatCount('desarme')],
      ['Defesas', getStatCount('defesa')],
      ['Faltas Feitas', getStatCount('falta_feita')],
      ['Faltas Sofridas', getStatCount('falta_sofrida')],
      ['Amarelos', getStatCount('amarelo')],
      ['Vermelhos', getStatCount('vermelho')],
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
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Jogo para Estatísticas</label>
            <select 
              className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
              onChange={(e) => setSelectedMatchId(e.target.value)}
              value={selectedMatchId || ''}
            >
              <option value="">Escolha um jogo...</option>
              {matches.map(e => {
                const opp = opponents.find(o => o.id === e.opponentId);
                return (
                  <option key={e.id} value={e.id}>
                    {format(parseISO(e.date), 'dd/MM')} vs {opp?.name || 'Sem Adversário'} 
                    {e.isHome !== undefined ? ` (${e.isHome ? 'Casa' : 'Fora'})` : ''}
                  </option>
                );
              })}
            </select>
          </div>
          {selectedMatchId && (
            <button
              onClick={() => setSelectedMatchId(null)}
              className="px-4 py-2 mt-6 sm:mt-0 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm whitespace-nowrap"
            >
              Ver Resumo
            </button>
          )}
        </div>

        {!selectedMatchId ? (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900">Resumo de Jogos</h3>
              {matches.length > 3 && (
                <button 
                  onClick={() => setShowAllMatches(!showAllMatches)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-wider"
                >
                  {showAllMatches ? 'Ocultar' : 'Ver Todos'}
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {displayedMatches.map(m => {
                const opp = opponents.find(o => o.id === m.opponentId);
                const stats = matchStats.find(s => s.eventId === m.id);
                const goals = stats?.events.filter(e => e.type === 'golo').length || 0;
                const matchesPlayedCount = matchStats.filter(s => s.events.length > 0)
                
                return (
                  <div key={m.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block mb-1">
                          {format(parseISO(m.date), 'dd/MM/yyyy')} 
                          {m.isHome !== undefined ? ` · ${m.isHome ? 'Casa' : 'Fora'}` : ''}
                        </span>
                        <h4 className="font-bold text-slate-800 line-clamp-1">{opp?.name || 'Adversário Desconhecido'}</h4>
                      </div>
                      <div className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg font-bold text-lg">
                        {goals}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-50">
                      <div className="text-center">
                        <span className="block text-[9px] font-bold text-slate-400 tracking-widest uppercase mb-0.5">Remates</span>
                        <span className="text-sm font-bold text-slate-700">{stats?.events.filter(e => e.type === 'remate').length || 0}</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-[9px] font-bold text-slate-400 tracking-widest uppercase mb-0.5">Faltas</span>
                        <span className="text-sm font-bold text-slate-700">{stats?.events.filter(e => e.type === 'falta_feita').length || 0}</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-[9px] font-bold text-slate-400 tracking-widest uppercase mb-0.5">Defesas</span>
                        <span className="text-sm font-bold text-slate-700">{stats?.events.filter(e => e.type === 'defesa').length || 0}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setSelectedMatchId(m.id)}
                      className="w-full mt-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                    >
                      Ver Detalhes
                    </button>
                  </div>
                );
              })}
              {matches.length === 0 && (
                <div className="col-span-full p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                  <p className="text-slate-500 font-medium">Não há jogos registados.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-white rounded-xl shadow-sm">
                <Users className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h4 className="font-bold text-indigo-900">{currentOpponent.name}</h4>
                <div className="flex items-center gap-2">
                  <p className="text-[10px] font-medium text-indigo-600 uppercase tracking-wider">Informações do Adversário</p>
                  {currentMatch?.isHome !== undefined && (
                    <span className={cn(
                      "text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase",
                      currentMatch.isHome ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    )}>
                      {currentMatch.isHome ? 'Casa' : 'Fora'}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              {currentOpponent.location && (
                <div className="flex items-center gap-2 text-xs text-indigo-700">
                  <Database className="w-3.5 h-3.5" />
                  <span className="font-semibold">Pavilhão:</span> {currentOpponent.location}
                </div>
              )}
              {currentOpponent.contactPerson && (
                <div className="flex items-center gap-2 text-xs text-indigo-700">
                  <Users className="w-3.5 h-3.5" />
                  <span className="font-semibold">Contacto:</span> {currentOpponent.contactPerson}
                </div>
              )}
              {currentOpponent.phone && (
                <div className="flex items-center gap-2 text-xs text-indigo-700">
                  <Phone className="w-3.5 h-3.5" />
                  <span className="font-semibold">Tel:</span> {currentOpponent.phone}
                </div>
              )}
              {currentOpponent.email && (
                <div className="flex items-center gap-2 text-xs text-indigo-700">
                  <Mail className="w-3.5 h-3.5" />
                  <span className="font-semibold">Email:</span> {currentOpponent.email}
                </div>
              )}
            </div>
          </motion.div>
        )}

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
                {squadPlayers.map(player => (
                  <button
                    key={player.id}
                    onClick={() => {
                        // toggle starting five
                        toggleStartingFive(player.id);
                    }}
                    onDoubleClick={() => { if(onViewPlayer) onViewPlayer(player); }}
                    title="Duplo clique para abrir ficha"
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

            {/* Player Selection for Stats */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                Jogador Ativo
              </h3>
              <div className="flex flex-wrap gap-2">
                {squadPlayers.map(player => (
                  <button
                    key={player.id}
                    onClick={() => setSelectedPlayerId(selectedPlayerId === player.id ? null : player.id)}
                    onDoubleClick={() => { if(onViewPlayer) onViewPlayer(player); }}
                    title="Duplo clique para abrir ficha"
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold border transition-all",
                      selectedPlayerId === player.id
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-md"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {player.name}
                  </button>
                ))}
              </div>
              {!selectedPlayerId && (
                <p className="text-[10px] text-amber-600 mt-2 font-bold">⚠️ Selecione um jogador para atribuir estatísticas individuais.</p>
              )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Golos', type: 'golo', color: 'bg-emerald-500' },
                { label: 'Assistências', type: 'assistência', color: 'bg-indigo-500' },
                { label: 'Remates', type: 'remate', color: 'bg-slate-500' },
                { label: 'Desarmes', type: 'desarme', color: 'bg-amber-500' },
                { label: 'Defesas', type: 'defesa', color: 'bg-sky-500' },
                { label: 'Faltas Feitas', type: 'falta_feita', color: 'bg-rose-500' },
                { label: 'Faltas Sofridas', type: 'falta_sofrida', color: 'bg-teal-500' },
                { label: 'Amarelo', type: 'amarelo', color: 'bg-yellow-400' },
                { label: 'Vermelho', type: 'vermelho', color: 'bg-red-600' },
              ].map(stat => (
                <div key={stat.type} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">{stat.label}</span>
                  <span className="text-2xl font-bold text-slate-900">{getStatCount(stat.type as any)}</span>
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

            {/* Minutes Played */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-900 mb-4">Minutos Jogados</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {players.map(player => (
                  <div key={player.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-xl">
                    <button 
                      onClick={() => { if(onViewPlayer) onViewPlayer(player); }}
                      className="text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors cursor-pointer text-left"
                    >
                      {player.name}
                    </button>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        min="0"
                        max="40"
                        value={currentStats?.playerMinutes?.[player.id] || 0}
                        onChange={(e) => updateMinutes(player.id, parseInt(e.target.value) || 0)}
                        className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-[10px] font-bold text-slate-400">MIN</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Events */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-900 mb-4">Cronologia</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {currentStats?.events.slice().reverse().map((e, i) => {
                  const p = players.find(p => p.id === e.playerId);
                  return (
                    <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded-lg">
                      <span className="font-mono font-bold text-indigo-600">{e.minute}'</span>
                      <span className="font-bold uppercase text-slate-700">{e.type.replace('_', ' ')}</span>
                      {p ? (
                        <button 
                          onClick={() => { if(onViewPlayer) onViewPlayer(p); }} 
                          className="text-slate-400 hover:text-indigo-600 font-bold transition-colors cursor-pointer text-right"
                        >
                          {p.name}
                        </button>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
