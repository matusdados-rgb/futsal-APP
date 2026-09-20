import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  ListTodo,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Calendar,
  AlertCircle,
  RefreshCw,
  FolderPlus,
  Sparkles,
  ExternalLink,
  Clock,
  Tag,
  Search,
  Filter,
  Layers,
  ChevronRight,
  ClipboardList,
  Check,
} from 'lucide-react';
import {
  GoogleTasksService,
  GoogleTaskList,
  GoogleTask,
  auth,
  googleSignIn,
} from '../lib/firebase';
import { Event, Opponent } from '../types';
import { format, parseISO } from 'date-fns';

interface GoogleTasksManagerProps {
  events: Event[];
  opponents: Opponent[];
  clubName?: string;
  t: any;
}

export const GoogleTasksManager: React.FC<GoogleTasksManagerProps> = ({
  events,
  opponents,
  clubName,
  t,
}) => {
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('@default');
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filter & Search
  const [statusFilter, setStatusFilter] = useState<'all' | 'needsAction' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New task form state
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  // New list form state
  const [newListName, setNewListName] = useState('');
  const [showNewListModal, setShowNewListModal] = useState(false);

  // Pre-load task lists and tasks
  const loadTaskListsAndTasks = async () => {
    setIsLoading(true);
    setActionMessage(null);
    try {
      const lists = await GoogleTasksService.listTaskLists();
      setTaskLists(lists);
      const activeList = lists.find(l => l.id === selectedListId) || lists[0];
      const listId = activeList ? activeList.id : '@default';
      setSelectedListId(listId);

      const items = await GoogleTasksService.listTasks(listId, true);
      setTasks(items);
    } catch (err: any) {
      console.warn('Google Tasks load:', err);
      setActionMessage({
        type: 'error',
        text: err.message || 'Erro ao comunicar com o Google Tasks. Verifique se tem sessão iniciada com a Google.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (auth.currentUser) {
      loadTaskListsAndTasks();
    }
  }, [auth.currentUser]);

  const handleSelectList = async (listId: string) => {
    setSelectedListId(listId);
    setIsLoading(true);
    try {
      const items = await GoogleTasksService.listTasks(listId, true);
      setTasks(items);
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Erro ao carregar tarefas da lista.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreatingTask(true);
    setActionMessage(null);
    try {
      let rfcDueDate: string | undefined = undefined;
      if (newDueDate) {
        // Format to RFC 3339 for Google Tasks API
        rfcDueDate = new Date(`${newDueDate}T23:59:59.000Z`).toISOString();
      }

      const created = await GoogleTasksService.createTask(selectedListId, {
        title: newTitle.trim(),
        notes: newNotes.trim() || undefined,
        due: rfcDueDate,
      });

      setTasks(prev => [created, ...prev]);
      setNewTitle('');
      setNewNotes('');
      setNewDueDate('');
      setActionMessage({ type: 'success', text: 'Tarefa criada com sucesso no Google Tasks!' });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Erro ao criar tarefa no Google Tasks.' });
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task: GoogleTask) => {
    const isNowCompleted = task.status === 'needsAction';
    const newStatus = isNowCompleted ? 'completed' : 'needsAction';

    // Optimistic UI update
    setTasks(prev =>
      prev.map(t => (t.id === task.id ? { ...t, status: newStatus } : t))
    );

    try {
      await GoogleTasksService.updateTask(selectedListId, task.id, {
        status: newStatus,
        completed: isNowCompleted ? new Date().toISOString() : undefined,
      });
    } catch (err: any) {
      // Revert if error
      setTasks(prev =>
        prev.map(t => (t.id === task.id ? { ...t, status: task.status } : t))
      );
      setActionMessage({ type: 'error', text: `Erro ao atualizar estado: ${err.message}` });
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Eliminar esta tarefa do Google Tasks?')) return;

    const previousTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== taskId));

    try {
      await GoogleTasksService.deleteTask(selectedListId, taskId);
      setActionMessage({ type: 'success', text: 'Tarefa eliminada com sucesso.' });
    } catch (err: any) {
      setTasks(previousTasks);
      setActionMessage({ type: 'error', text: err.message || 'Erro ao eliminar tarefa.' });
    }
  };

  const handleClearCompleted = async () => {
    if (!confirm('Limpar todas as tarefas concluídas desta lista no Google Tasks?')) return;

    setIsLoading(true);
    try {
      await GoogleTasksService.clearCompletedTasks(selectedListId);
      setTasks(prev => prev.filter(t => t.status !== 'completed'));
      setActionMessage({ type: 'success', text: 'Tarefas concluídas eliminadas com sucesso.' });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Erro ao limpar tarefas concluídas.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;

    setIsCreatingList(true);
    try {
      const newList = await GoogleTasksService.createTaskList(newListName.trim());
      setTaskLists(prev => [...prev, newList]);
      setSelectedListId(newList.id);
      setTasks([]);
      setNewListName('');
      setShowNewListModal(false);
      setActionMessage({ type: 'success', text: `Lista "${newList.title}" criada no Google Tasks!` });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Erro ao criar nova lista.' });
    } finally {
      setIsCreatingList(false);
    }
  };

  // Add Preset Templates with 1 Click
  const handleApplyPresetTemplate = async (templateName: string, items: { title: string; notes?: string }[]) => {
    setIsLoading(true);
    setActionMessage(null);
    let createdCount = 0;
    try {
      for (const item of items) {
        const created = await GoogleTasksService.createTask(selectedListId, {
          title: item.title,
          notes: item.notes,
        });
        setTasks(prev => [created, ...prev]);
        createdCount++;
      }
      setActionMessage({
        type: 'success',
        text: `Template "${templateName}" aplicado com sucesso! ${createdCount} tarefas adicionadas ao Google Tasks.`,
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: `Erro ao aplicar template: ${err.message}. (${createdCount} adicionadas).`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add Event Task (e.g. from upcoming matches or trainings)
  const handleCreateEventTask = async (event: Event) => {
    const opp = opponents.find(o => o.id === event.opponentId);
    const title = `[Futsal] Preparar ${event.type}: ${opp ? `vs ${opp.name}` : (event.venue || 'Jogo')}`;
    const notes = `Data: ${event.date} às ${event.time}\nPavilhão: ${event.venue || 'A definir'}\n${event.meetingTime ? `Concentração: ${event.meetingTime} em ${event.meetingPlace}` : ''}`;
    
    setIsLoading(true);
    try {
      const due = new Date(`${event.date}T12:00:00.000Z`).toISOString();
      const created = await GoogleTasksService.createTask(selectedListId, {
        title,
        notes,
        due,
      });
      setTasks(prev => [created, ...prev]);
      setActionMessage({
        type: 'success',
        text: `Tarefa para "${event.type} de ${event.date}" criada no Google Tasks!`,
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: `Erro ao criar tarefa do evento: ${err.message}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    if (statusFilter === 'needsAction' && task.status !== 'needsAction') return false;
    if (statusFilter === 'completed' && task.status !== 'completed') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchNotes = task.notes?.toLowerCase().includes(q);
      return matchTitle || matchNotes;
    }
    return true;
  });

  const pendingCount = tasks.filter(t => t.status === 'needsAction').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Alert Messages */}
      {actionMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-slate-600 ml-4 underline text-[11px] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Task Lists & Presets */}
        <div className="space-y-6">
          {/* Task Lists Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">Listas no Google Tasks</h3>
              </div>
              <button
                onClick={() => setShowNewListModal(true)}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Criar nova lista no Google Tasks"
              >
                <Plus className="w-4 h-4" />
                <span>Nova</span>
              </button>
            </div>

            {/* List Selector Buttons */}
            <div className="space-y-1.5">
              {taskLists.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  <p>A carregar listas...</p>
                </div>
              ) : (
                taskLists.map(list => {
                  const isSelected = selectedListId === list.id;
                  return (
                    <button
                      key={list.id}
                      onClick={() => handleSelectList(list.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <ListTodo className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <span className="truncate">{list.title}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Google Tasks Official Web Link */}
            <a
              href="https://tasks.google.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl text-[11px] font-semibold border border-slate-200 transition-all cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir no Google Tasks Web</span>
            </a>
          </div>

          {/* Quick Futsal Checklists / Presets */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Modelos Rápidos de Futsal</h3>
                <p className="text-[10px] text-slate-400">Adicionar tarefas padrão com 1 clique</p>
              </div>
            </div>

            <div className="space-y-2">
              {/* Template 1: Match Day */}
              <button
                onClick={() =>
                  handleApplyPresetTemplate('Check-list Dia de Jogo', [
                    { title: 'Conferir licenças e cartões dos jogadores convocados' },
                    { title: 'Kit de primeiros socorros: gelo sintético, fitas e compressas' },
                    { title: 'Bolas oficiais de aquecimento e jogo calibradas a 0.6 bar' },
                    { title: 'Coletes suplentes e braçadeiras de capitão preparadas' },
                    { title: 'Garantir garrafas de água e isotónicos para os balneários' },
                  ])
                }
                disabled={isLoading}
                className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    📋 Check-list Dia de Jogo
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Licenças, kit primeiros socorros, bolas, coletes e águas (5 tarefas).
                </p>
              </button>

              {/* Template 2: Transportation & Logistics */}
              <button
                onClick={() =>
                  handleApplyPresetTemplate('Logística de Transporte', [
                    { title: 'Reconfirmar autocarro/carrinha com o município ou transportadora' },
                    { title: 'Avisar encarregados de educação da hora exata de partida' },
                    { title: 'Registar presenças no ponto de concentração antes da partida' },
                  ])
                }
                disabled={isLoading}
                className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    🚌 Logística & Deslocação
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Autocarro, aviso aos pais e ponto de partida (3 tarefas).
                </p>
              </button>

              {/* Template 3: Equipments & Laundry */}
              <button
                onClick={() =>
                  handleApplyPresetTemplate('Gestão de Equipamentos', [
                    { title: 'Conferir equipamento principal e alternativo lavado e dobrado' },
                    { title: 'Verificar camisola de Guarda-Redes Avançado (número oficial)' },
                    { title: 'Conferir caneleiras e fitas adesivas adicionais no saco do staff' },
                  ])
                }
                disabled={isLoading}
                className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                    👕 Equipamentos & Balneário
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Kits principais, alternativas e GR Avançado (3 tarefas).
                </p>
              </button>
            </div>
          </div>

          {/* Create Task directly from Next Events */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-xs">Tarefas para Próximos Jogos</h3>
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <p className="text-[10px] text-slate-400">
              Gera automaticamente uma tarefa com a data limite do jogo no Google Tasks:
            </p>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {events.slice(0, 4).map(event => {
                const opp = opponents.find(o => o.id === event.opponentId);
                return (
                  <div
                    key={event.id}
                    className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="truncate">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {event.type}: {opp ? opp.name : (event.venue || 'Jogo')}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {event.date} às {event.time}
                      </p>
                    </div>
                    <button
                      onClick={() => handleCreateEventTask(event)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shrink-0 transition-all cursor-pointer"
                      title="Adicionar tarefa deste jogo ao Google Tasks"
                    >
                      + Tarefa
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Tasks Management & New Task */}
        <div className="lg:col-span-2 space-y-6">
          {/* New Task Form */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Criar Nova Tarefa Google</h3>
                  <p className="text-[10px] text-slate-400">
                    Sincronizada automaticamente com o ecossistema Google Workspace
                  </p>
                </div>
              </div>
              <button
                onClick={loadTaskListsAndTasks}
                disabled={isLoading}
                className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
                title="Atualizar tarefas do Google"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <input
                  type="text"
                  placeholder="Título da tarefa (ex: Enviar convocatória vs Leões de Porto Salvo)"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <input
                    type="text"
                    placeholder="Notas ou instruções (opcional)"
                    value={newNotes}
                    onChange={e => setNewNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={e => setNewDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-400">
                  Lista de destino: <strong className="text-slate-700">{taskLists.find(l => l.id === selectedListId)?.title || 'Lista Padrão'}</strong>
                </span>
                <button
                  type="submit"
                  disabled={isCreatingTask || !newTitle.trim()}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isCreatingTask ? 'A Adicionar...' : 'Adicionar ao Google Tasks'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Task Filter & List Controls */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">
                  {taskLists.find(l => l.id === selectedListId)?.title || 'Lista de Tarefas'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                  {tasks.length} total
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  {pendingCount} pendentes
                </span>
                {completedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {completedCount} concluídas
                  </span>
                )}
              </div>

              {completedCount > 0 && (
                <button
                  onClick={handleClearCompleted}
                  className="text-[11px] text-slate-400 hover:text-rose-600 font-bold transition-all flex items-center gap-1 cursor-pointer"
                  title="Limpar concluídas no Google Tasks"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar Concluídas</span>
                </button>
              )}
            </div>

            {/* Search & Status Filter Tabs */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquisar tarefas..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`flex-1 sm:flex-initial px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Todas ({tasks.length})
                </button>
                <button
                  onClick={() => setStatusFilter('needsAction')}
                  className={`flex-1 sm:flex-initial px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'needsAction'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Pendentes ({pendingCount})
                </button>
                <button
                  onClick={() => setStatusFilter('completed')}
                  className={`flex-1 sm:flex-initial px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'completed'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Concluídas ({completedCount})
                </button>
              </div>
            </div>

            {/* Task Items List */}
            <div className="space-y-2 pt-2">
              {isLoading ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
                  <p>A sincronizar tarefas com o Google Tasks...</p>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <CheckSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-600">Nenhuma tarefa encontrada</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {searchQuery
                      ? 'Tente ajustar os termos da pesquisa.'
                      : 'Adicione uma nova tarefa ou use um dos Modelos Rápidos de Futsal.'}
                  </p>
                </div>
              ) : (
                filteredTasks.map(task => {
                  const isDone = task.status === 'completed';
                  return (
                    <div
                      key={task.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                        isDone
                          ? 'bg-slate-50/60 border-slate-200 text-slate-400'
                          : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-xs text-slate-800'
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1">
                        <button
                          onClick={() => handleToggleTaskStatus(task)}
                          className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-all cursor-pointer shrink-0"
                          title={isDone ? 'Marcar como pendente' : 'Marcar como concluída'}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50" />
                          ) : (
                            <Circle className="w-5 h-5 hover:text-emerald-600" />
                          )}
                        </button>
                        <div className="space-y-1">
                          <p
                            className={`text-xs font-bold leading-relaxed ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.notes && (
                            <p className="text-[11px] text-slate-500 whitespace-pre-line">
                              {task.notes}
                            </p>
                          )}
                          {task.due && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-600 font-semibold mt-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                Data limite:{' '}
                                {(() => {
                                  try {
                                    return format(parseISO(task.due), 'dd/MM/yyyy');
                                  } catch {
                                    return task.due.slice(0, 10);
                                  }
                                })()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Eliminar tarefa do Google Tasks"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* New List Modal */}
      {showNewListModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Nova Lista no Google Tasks</h3>
              <button
                onClick={() => setShowNewListModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateList} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nome da Lista
                </label>
                <input
                  type="text"
                  placeholder="Ex: Época 2025/2026 - Convocatórias"
                  value={newListName}
                  onChange={e => setNewListName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewListModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingList || !newListName.trim()}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isCreatingList ? 'A Criar...' : 'Criar Lista'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
