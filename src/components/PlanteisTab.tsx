import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  UserPlus, 
  UserMinus, 
  Search, 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  X, 
  Info, 
  Filter, 
  ChevronRight,
  ArrowUpRight,
  Eye,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';
import { Player, Team, Season, Club, User, Escalao, Role } from '../types';
import { 
  FORMATION_ESCALOES, 
  getAllowedEscaloesForPlayer, 
  isEligibleForEscalao, 
  estimateNaturalEscalao 
} from '../utils/escalaoRules';
import { cn } from '../lib/utils';
import { differenceInYears, parseISO } from 'date-fns';

interface PlanteisTabProps {
  players: Player[];
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  clubs: Club[];
  activeClubId: string | null;
  seasons: Season[];
  activeSeasonId: string;
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
  currentUser: User | null;
  onViewPlayer?: (player: Player) => void;
  t: any;
}

export function PlanteisTab({
  players,
  setPlayers,
  users,
  setUsers,
  clubs,
  activeClubId,
  seasons,
  activeSeasonId,
  teams,
  setTeams,
  currentUser,
  onViewPlayer,
  t
}: PlanteisTabProps) {
  const [selectedEscalao, setSelectedEscalao] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAssociateModalOpen, setIsAssociateModalOpen] = useState(false);
  const [targetAssociateEscalao, setTargetAssociateEscalao] = useState<Escalao | null>(null);
  const [modalSearch, setModalSearch] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const currentClub = clubs.find(c => c.id === activeClubId);
  const currentSeason = seasons.find(s => s.id === activeSeasonId);
  const activeEscaloes: Escalao[] = currentClub?.activeEscaloes || [];

  // Coordenador e Presidente têm permissão total de gestão dos plantéis
  const isCoordinator = currentUser?.role === 'Coordenador' || currentUser?.role === 'Presidente';

  // Mostrar notificação temporária
  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Helper para obter todos os jogadores desta época e clube
  const clubSeasonPlayers = useMemo(() => {
    return players.filter(p => p.clubId === activeClubId && p.seasonId === activeSeasonId && p.category === 'Jogador');
  }, [players, activeClubId, activeSeasonId]);

  // Helper para saber o escalão base / natural de um jogador
  const getPlayerBaseEscalao = (player: Player): Escalao => {
    if (player.baseEscalao) return player.baseEscalao;
    // Se estiver associado a uma equipa primária:
    const primaryTeam = teams.find(t => t.id === player.teamId);
    if (primaryTeam) return primaryTeam.escalao;
    // Caso contrário calcula pela data de nascimento e época
    return estimateNaturalEscalao(player.birthDate, currentSeason?.name || '');
  };

  // Verificar se o jogador pertence a uma determinada equipa / escalão
  const isPlayerInEscalao = (player: Player, escalao: Escalao): boolean => {
    const matchingTeams = teams.filter(t => 
      t.clubId === activeClubId && 
      t.seasonId === activeSeasonId && 
      t.escalao === escalao
    );
    const matchingTeamIds = matchingTeams.map(t => t.id);

    // Verifica por player.teamId ou player.teamIds
    if (matchingTeamIds.includes(player.teamId)) return true;
    if (player.teamIds && player.teamIds.some(id => matchingTeamIds.includes(id))) return true;

    // Verifica também pelo utilizador vinculado
    const linkedUser = users.find(u => u.playerId === player.id || u.email.toLowerCase() === player.email.toLowerCase());
    if (linkedUser?.escaloes && linkedUser.escaloes.includes(escalao)) return true;

    return false;
  };

  // Obter jogadores de um determinado escalão
  const getPlayersOfEscalao = (escalao: Escalao): Player[] => {
    return clubSeasonPlayers.filter(p => isPlayerInEscalao(p, escalao));
  };

  // Obter ou criar equipa para um escalão na época ativa
  const getOrCreateTeamForEscalao = (escalao: Escalao): Team => {
    const existing = teams.find(t => 
      t.clubId === activeClubId && 
      t.seasonId === activeSeasonId && 
      t.escalao === escalao
    );
    if (existing) return existing;

    const newTeam: Team = {
      id: crypto.randomUUID(),
      clubId: activeClubId || 'default_club',
      seasonId: activeSeasonId,
      escalao
    };
    const updatedTeams = [...teams, newTeam];
    setTeams(updatedTeams);
    localStorage.setItem('futsal_teams', JSON.stringify(updatedTeams));
    return newTeam;
  };

  // Associar jogador a um escalão
  const handleAssociatePlayer = async (player: Player, escalao: Escalao) => {
    const team = getOrCreateTeamForEscalao(escalao);
    const currentTeamIds = player.teamIds || (player.teamId ? [player.teamId] : []);
    
    if (currentTeamIds.includes(team.id)) {
      alert(`O jogador ${player.name} já faz parte do plantel de ${escalao}.`);
      return;
    }

    const updatedTeamIds = [...currentTeamIds, team.id];
    const updatedPlayer: Player = {
      ...player,
      teamId: player.teamId || team.id,
      teamIds: updatedTeamIds,
      baseEscalao: player.baseEscalao || getPlayerBaseEscalao(player)
    };

    // Atualizar players
    const updatedPlayers = players.map(p => p.id === player.id ? updatedPlayer : p);
    setPlayers(updatedPlayers);
    localStorage.setItem('futsal_players', JSON.stringify(updatedPlayers));

    // Atualizar utilizador vinculado se existir
    const linkedUser = users.find(u => u.playerId === player.id || u.email.toLowerCase() === player.email.toLowerCase());
    if (linkedUser) {
      const userEscaloes = Array.from(new Set([...(linkedUser.escaloes || []), escalao]));
      const userTeamIds = Array.from(new Set([...(linkedUser.teamIds || []), team.id]));
      const updatedUser: User = {
        ...linkedUser,
        escaloes: userEscaloes,
        teamIds: userTeamIds
      };
      setUsers(users.map(u => u.id === linkedUser.id ? updatedUser : u));
      try {
        await fetch(`/api/users/${linkedUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedUser)
        });
      } catch (err) {
        console.error('Failed to update user on associate:', err);
      }
    }

    showToast(`${player.name} associado com sucesso ao plantel de ${escalao}!`);
    setIsAssociateModalOpen(false);
  };

  // Desassociar jogador de um escalão
  const handleDisassociatePlayer = async (player: Player, escalao: Escalao) => {
    if (!window.confirm(`Tem a certeza que deseja desassociar ${player.name} do plantel de ${escalao}?`)) {
      return;
    }

    const matchingTeams = teams.filter(t => 
      t.clubId === activeClubId && 
      t.seasonId === activeSeasonId && 
      t.escalao === escalao
    );
    const matchingTeamIds = matchingTeams.map(t => t.id);

    const currentTeamIds = player.teamIds || (player.teamId ? [player.teamId] : []);
    const remainingTeamIds = currentTeamIds.filter(id => !matchingTeamIds.includes(id));

    let newPrimaryTeamId = player.teamId;
    if (matchingTeamIds.includes(player.teamId)) {
      newPrimaryTeamId = remainingTeamIds.length > 0 ? remainingTeamIds[0] : '';
    }

    const updatedPlayer: Player = {
      ...player,
      teamId: newPrimaryTeamId,
      teamIds: remainingTeamIds
    };

    const updatedPlayers = players.map(p => p.id === player.id ? updatedPlayer : p);
    setPlayers(updatedPlayers);
    localStorage.setItem('futsal_players', JSON.stringify(updatedPlayers));

    // Atualizar utilizador vinculado
    const linkedUser = users.find(u => u.playerId === player.id || u.email.toLowerCase() === player.email.toLowerCase());
    if (linkedUser) {
      const userEscaloes = (linkedUser.escaloes || []).filter(e => e !== escalao);
      const userTeamIds = (linkedUser.teamIds || []).filter(id => !matchingTeamIds.includes(id));
      const updatedUser: User = {
        ...linkedUser,
        escaloes: userEscaloes,
        teamIds: userTeamIds
      };
      setUsers(users.map(u => u.id === linkedUser.id ? updatedUser : u));
      try {
        await fetch(`/api/users/${linkedUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedUser)
        });
      } catch (err) {
        console.error('Failed to update user on disassociate:', err);
      }
    }

    showToast(`${player.name} desassociado do plantel de ${escalao}.`);
  };

  // Estatísticas globais
  const multiSquadPlayersCount = useMemo(() => {
    let count = 0;
    clubSeasonPlayers.forEach(p => {
      let squadsCount = 0;
      activeEscaloes.forEach(esc => {
        if (isPlayerInEscalao(p, esc)) squadsCount++;
      });
      if (squadsCount > 1) count++;
    });
    return count;
  }, [clubSeasonPlayers, activeEscaloes, teams]);

  // Escalões a exibir com base no filtro
  const displayedEscaloes = selectedEscalao === 'all' 
    ? activeEscaloes 
    : activeEscaloes.filter(e => e === selectedEscalao);

  // Jogadores disponíveis para associar ao escalão alvo
  const eligibleCandidates = useMemo(() => {
    if (!targetAssociateEscalao) return [];
    return clubSeasonPlayers
      .filter(p => !isPlayerInEscalao(p, targetAssociateEscalao))
      .filter(p => {
        if (!modalSearch) return true;
        return p.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
               (p.phone && p.phone.includes(modalSearch)) ||
               (p.email && p.email.toLowerCase().includes(modalSearch.toLowerCase()));
      })
      .map(p => {
        const baseEscalao = getPlayerBaseEscalao(p);
        const allowed = getAllowedEscaloesForPlayer(baseEscalao);
        const isEligible = allowed.includes(targetAssociateEscalao);
        
        let relation = 'Escalão Próprio';
        if (baseEscalao !== targetAssociateEscalao) {
          const formIdxBase = FORMATION_ESCALOES.indexOf(baseEscalao);
          const formIdxTarget = FORMATION_ESCALOES.indexOf(targetAssociateEscalao);
          if (formIdxBase !== -1 && formIdxTarget !== -1) {
            const diff = formIdxTarget - formIdxBase;
            if (diff > 0) relation = `+${diff} Escalão (${diff === 1 ? '1º seguinte' : '2º seguinte'})`;
            else relation = 'Escalão Inferior';
          } else {
            relation = 'Escalão Alternativo';
          }
        }

        return {
          player: p,
          baseEscalao,
          allowed,
          isEligible,
          relation
        };
      });
  }, [targetAssociateEscalao, clubSeasonPlayers, modalSearch, teams]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-700"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-sm font-semibold">{notification}</span>
            <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white ml-2">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Plantéis do Clube</h1>
              <p className="text-xs text-slate-500">
                Consulta e gestão transversal de jogadores em todos os escalões ({currentSeason?.name || 'Época Ativa'})
              </p>
            </div>
          </div>
        </div>

        {/* Action Button for Coordinator */}
        {isCoordinator && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTargetAssociateEscalao(activeEscaloes[0] || 'Infantis');
                setIsAssociateModalOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Associar Jogador a Plantel</span>
            </button>
          </div>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{clubSeasonPlayers.length}</div>
            <div className="text-xs font-semibold text-slate-500">Jogadores Inscritos no Clube</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{activeEscaloes.length}</div>
            <div className="text-xs font-semibold text-slate-500">Escalões Ativos</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{multiSquadPlayersCount}</div>
            <div className="text-xs font-semibold text-slate-500">Atletas em Múltiplos Escalões (Formação)</div>
          </div>
        </div>
      </div>

      {/* Rule Notice Banner */}
      <div className="bg-amber-50/70 border border-amber-200/60 p-4 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-1">
          <span className="font-bold">Regulamento Oficial de Inscrição na Formação (FPF):</span>
          <p className="text-amber-800">
            Na formação, os jogadores podem ser associados ao seu <span className="font-bold">escalão próprio</span> e até aos <span className="font-bold">dois escalões etários imediatamente seguintes</span> (até Juniores). Como coordenador, pode gerir as presenças em múltiplos plantéis.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Escalão Chips */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedEscalao('all')}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
              selectedEscalao === 'all'
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            Todos os Escalões ({activeEscaloes.length})
          </button>
          {activeEscaloes.map(esc => {
            const count = getPlayersOfEscalao(esc).length;
            const isSelected = selectedEscalao === esc;
            return (
              <button
                key={esc}
                onClick={() => setSelectedEscalao(esc)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5",
                  isSelected
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                <span>{t[esc.toLowerCase()] || esc}</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.2 rounded-full",
                  isSelected ? "bg-white/20 text-white" : "bg-white text-slate-600"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar atleta por nome..."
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
      </div>

      {/* Escalões Sections */}
      <div className="space-y-6">
        {displayedEscaloes.map(esc => {
          let squadPlayers = getPlayersOfEscalao(esc);
          if (searchQuery) {
            squadPlayers = squadPlayers.filter(p => 
              p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.phone && p.phone.includes(searchQuery)) ||
              (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase()))
            );
          }

          return (
            <div key={esc} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              {/* Escalão Header */}
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                    {esc.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{t[esc.toLowerCase()] || esc}</h2>
                      <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                        {squadPlayers.length} {squadPlayers.length === 1 ? 'Jogador' : 'Jogadores'}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Plantel Oficial da Época {currentSeason?.name || ''}
                    </span>
                  </div>
                </div>

                {isCoordinator && (
                  <button
                    onClick={() => {
                      setTargetAssociateEscalao(esc);
                      setIsAssociateModalOpen(true);
                    }}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>+ Associar ao Plantel {esc}</span>
                  </button>
                )}
              </div>

              {/* Players Grid / Table */}
              {squadPlayers.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Users className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                  <p className="text-sm font-semibold text-slate-600">Nenhum jogador associado a este plantel.</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isCoordinator 
                      ? 'Clique no botão acima para associar jogadores a este escalão.' 
                      : 'Nenhum jogador registado neste escalão.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {squadPlayers.map(player => {
                    const baseEscalao = getPlayerBaseEscalao(player);
                    const isPlayingUp = baseEscalao !== esc;
                    const age = player.birthDate ? differenceInYears(new Date(), parseISO(player.birthDate)) : null;

                    return (
                      <div 
                        key={player.id} 
                        className="p-4 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-slate-100 text-slate-700 font-bold rounded-2xl flex items-center justify-center text-sm shadow-inner shrink-0">
                            {player.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-900 text-sm">{player.name}</h3>
                              {player.position && (
                                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                  {player.position}
                                </span>
                              )}
                              {isPlayingUp ? (
                                <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <ArrowUpRight className="w-3 h-3" />
                                  Base: {baseEscalao} (Formação)
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                                  Escalão Próprio
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                              {age !== null && <span>{age} anos</span>}
                              {player.birthDate && <span>Nasc: {player.birthDate}</span>}
                              {player.preferredFoot && <span>Pé: {player.preferredFoot}</span>}
                              {player.phone && <span>Tel: {player.phone}</span>}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 self-end md:self-auto">
                          {onViewPlayer && (
                            <button
                              onClick={() => onViewPlayer(player)}
                              className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                              title="Ver Ficha do Atleta"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}

                          {isCoordinator && (
                            <button
                              onClick={() => handleDisassociatePlayer(player, esc)}
                              className="px-3 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1 border border-rose-100"
                              title="Desassociar este jogador do plantel"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>Desassociar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Associate Player Modal */}
      <AnimatePresence>
        {isAssociateModalOpen && targetAssociateEscalao && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 bg-indigo-50/70 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-indigo-600" />
                    Associar Jogador ao Plantel
                  </h3>
                  <p className="text-xs text-indigo-700/80 mt-0.5">
                    Selecione um atleta para associar ao plantel de <span className="font-bold">{targetAssociateEscalao}</span>
                  </p>
                </div>
                <button
                  onClick={() => setIsAssociateModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Target Escalão Switcher inside Modal */}
              <div className="px-6 pt-4 pb-2 border-b border-slate-100 flex items-center gap-3">
                <label className="text-xs font-bold text-slate-600 whitespace-nowrap">Escalão Alvo:</label>
                <select
                  value={targetAssociateEscalao}
                  onChange={(e) => setTargetAssociateEscalao(e.target.value as Escalao)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none flex-1"
                >
                  {activeEscaloes.map(esc => (
                    <option key={esc} value={esc}>{t[esc.toLowerCase()] || esc}</option>
                  ))}
                </select>
              </div>

              {/* Search Candidate */}
              <div className="p-4 border-b border-slate-100">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filtrar atletas por nome..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl text-xs border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    autoFocus
                  />
                </div>
              </div>

              {/* Candidates List */}
              <div className="p-4 overflow-y-auto space-y-2 flex-1">
                {eligibleCandidates.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    <p className="text-xs">Não foram encontrados atletas disponíveis para este escalão.</p>
                  </div>
                ) : (
                  eligibleCandidates.map(({ player, baseEscalao, isEligible, relation }) => {
                    const age = player.birthDate ? differenceInYears(new Date(), parseISO(player.birthDate)) : null;

                    return (
                      <div
                        key={player.id}
                        className={cn(
                          "p-3 rounded-2xl border transition-all flex items-center justify-between gap-3",
                          isEligible 
                            ? "bg-white border-slate-200 hover:border-indigo-300" 
                            : "bg-slate-50/70 border-slate-200/80 opacity-75"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                            {player.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900">{player.name}</span>
                              {age !== null && <span className="text-[10px] text-slate-400">({age} anos)</span>}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] font-semibold text-slate-500">
                                Escalão Base: <span className="font-bold text-slate-700">{baseEscalao}</span>
                              </span>
                              {isEligible ? (
                                <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded">
                                  {relation}
                                </span>
                              ) : (
                                <span className="text-[9px] font-bold bg-rose-50 text-rose-700 px-1.5 py-0.2 rounded flex items-center gap-1">
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  Fora do limite de 2 escalões
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (!isEligible) {
                              if (!window.confirm(`Atenção: O jogador tem como escalão base ${baseEscalao}, o que ultrapassa os 2 escalões superiores recomendados pela Federação. Deseja associar mesmo assim?`)) {
                                return;
                              }
                            }
                            handleAssociatePlayer(player, targetAssociateEscalao);
                          }}
                          className={cn(
                            "px-3 py-1.5 rounded-xl font-bold text-xs transition-colors flex items-center gap-1 shrink-0",
                            isEligible
                              ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                              : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                          )}
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Associar</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setIsAssociateModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Fechar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
