import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Camera, Receipt, TrendingUp, TrendingDown, DollarSign, CheckCircle2 } from 'lucide-react';
import { Player, Season, Transaction } from '../types';
import { format, parseISO } from 'date-fns';
import { FinanceReports } from './FinanceReports';

interface FinancesProps {
  activeClubId: string;
  activeSeasonId: string;
  players: Player[];
  seasons: Season[];
  onUpdateSeason: (season: Season) => void;
}

export function Finances({ activeClubId, activeSeasonId, players, seasons, onUpdateSeason }: FinancesProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'despesas' | 'receitas' | 'relatorios'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const activeSeason = seasons.find(s => s.id === activeSeasonId);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const response = await fetch('/api/transactions');
        if (response.ok) {
          const data = await response.json();
          setTransactions(data);
        }
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const clubSeasonTransactions = transactions.filter(t => t.clubId === activeClubId && t.seasonId === activeSeasonId);
  const expenses = clubSeasonTransactions.filter(t => t.type === 'Despesa');
  const incomes = clubSeasonTransactions.filter(t => t.type === 'Receita');
  
  const totalExpenses = expenses.reduce((sum, t) => sum + parseFloat(t.amount || '0'), 0);
  const totalIncomes = incomes.reduce((sum, t) => sum + parseFloat(t.amount || '0'), 0);
  const balance = totalIncomes - totalExpenses;

  const handleDelete = async (id: string) => {
    if (confirm('Eliminar registo?')) {
      try {
        await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
        setTransactions(prev => prev.filter(t => t.id !== id));
      } catch (error) {
        console.error('Error deleting transaction:', error);
      }
    }
  };

  const handleUpdateSeasonConfig = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeSeason) return;
    const formData = new FormData(e.currentTarget);
    const monthlyFee = formData.get('monthlyFee') as string;
    const joia = formData.get('joia') as string;
    const anuidadeParticular = formData.get('anuidadeParticular') as string;
    const anuidadeEmpresa = formData.get('anuidadeEmpresa') as string;
    
    // In a real app we'd call an API to update the season.
    // We'll call the prop to update state, but let's mock the API update.
    onUpdateSeason({ ...activeSeason, monthlyFee, joia, anuidadeParticular, anuidadeEmpresa });
    alert('Configurações atualizadas!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 mb-6 overflow-x-auto pb-2">
        {(['dashboard', 'despesas', 'receitas', 'relatorios'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 rounded-xl font-medium transition-all capitalize ${
              activeTab === tab
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab === 'dashboard' ? 'Resultados' : tab}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Receitas</p>
                <p className="text-2xl font-bold text-slate-900">{totalIncomes.toFixed(2)} €</p>
              </div>
            </div>
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center text-red-600">
                <TrendingDown className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Despesas</p>
                <p className="text-2xl font-bold text-slate-900">{totalExpenses.toFixed(2)} €</p>
              </div>
            </div>
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${balance >= 0 ? 'bg-indigo-100 text-indigo-600' : 'bg-orange-100 text-orange-600'}`}>
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Saldo (Resultado)</p>
                <p className="text-2xl font-bold text-slate-900">{balance.toFixed(2)} €</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Configuração da Época</h3>
            <form onSubmit={handleUpdateSeasonConfig} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mensalidade Formação (€)</label>
                <input
                  type="number"
                  step="0.01"
                  name="monthlyFee"
                  defaultValue={activeSeason?.monthlyFee || ''}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Joia (€)</label>
                <input
                  type="number"
                  step="0.01"
                  name="joia"
                  defaultValue={activeSeason?.joia || ''}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Anuidade Particular (€)</label>
                <input
                  type="number"
                  step="0.01"
                  name="anuidadeParticular"
                  defaultValue={activeSeason?.anuidadeParticular || ''}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Anuidade Empresa (€)</label>
                <input
                  type="number"
                  step="0.01"
                  name="anuidadeEmpresa"
                  defaultValue={activeSeason?.anuidadeEmpresa || ''}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="md:col-span-2 lg:col-span-4 mt-2">
                <button type="submit" className="w-full md:w-auto px-6 py-2 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'despesas' && (
        <ExpenseManager 
          clubId={activeClubId} 
          seasonId={activeSeasonId} 
          transactions={expenses}
          onAdd={tx => setTransactions(prev => [...prev, tx])}
          onDelete={handleDelete}
        />
      )}

      {activeTab === 'receitas' && (
        <IncomeManager 
          clubId={activeClubId} 
          seasonId={activeSeasonId} 
          transactions={incomes}
          players={players}
          activeSeason={activeSeason}
          onAdd={tx => setTransactions(prev => [...prev, tx])}
          onDelete={handleDelete}
        />
      )}

      {activeTab === 'relatorios' && (
        <FinanceReports transactions={clubSeasonTransactions} />
      )}
    </div>
  );
}

function ExpenseManager({ clubId, seasonId, transactions, onAdd, onDelete }: any) {
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newTx: Partial<Transaction> = {
      id: crypto.randomUUID(),
      clubId,
      seasonId,
      type: 'Despesa',
      category: formData.get('category') as string,
      amount: formData.get('amount') as string,
      date: formData.get('date') as string,
      description: formData.get('description') as string,
      documentId: formData.get('documentId') as string,
    };
    
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTx)
      });
      if (response.ok) {
        onAdd(await response.json());
        (e.target as HTMLFormElement).reset();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        const res = await fetch('/api/ocr-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64Data })
        });
        if (res.ok) {
          const data = await res.json();
          // Find inputs and set values
          const amountInput = document.querySelector('input[name="amount"]') as HTMLInputElement;
          const docIdInput = document.querySelector('input[name="documentId"]') as HTMLInputElement;
          if (amountInput && data.totalValue) amountInput.value = data.totalValue;
          if (docIdInput && data.invoiceNumber) docIdInput.value = data.invoiceNumber;
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error(error);
      alert('Erro ao ler fatura');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm sticky top-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-900">Nova Despesa</h3>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100"
              title="Ler fatura com câmara"
            >
              <Camera className="w-5 h-5" />
            </button>
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              ref={fileInputRef}
              className="hidden"
              onChange={handleCapture}
            />
          </div>
          {isScanning && <p className="text-sm text-indigo-600 mb-4 animate-pulse">A analisar fatura...</p>}
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Categoria / Tag</label>
              <select required name="category" className="w-full px-4 py-2 rounded-xl border border-slate-200">
                <option value="">Selecione a categoria...</option>
                <option value="Gasóleo">Gasóleo</option>
                <option value="Portagem">Portagem</option>
                <option value="Alimentação">Alimentação</option>
                <option value="Inscrições">Inscrições</option>
                <option value="Seguros">Seguros</option>
                <option value="Transferências">Transferências</option>
                <option value="Árbitros">Árbitros</option>
                <option value="Policiamentos">Policiamentos</option>
                <option value="Massagista">Massagista</option>
                <option value="Treinadores">Treinadores</option>
                <option value="Segurança Social">Segurança Social</option>
                <option value="Salários">Salários</option>
                <option value="Equipamentos">Equipamentos</option>
                <option value="Lavandaria">Lavandaria</option>
                <option value="Restaurante">Restaurante</option>
                <option value="Festas">Festas</option>
                <option value="Torneio">Torneio</option>
                <option value="Alojamento">Alojamento</option>
                <option value="Multas de Trânsito">Multas de Trânsito</option>
                <option value="Multas AFVC">Multas AFVC</option>
                <option value="Multas FPF">Multas FPF</option>
                <option value="Cursos">Cursos</option>
                <option value="Apoio ao Jogador">Apoio ao Jogador</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Data</label>
              <input required type="date" name="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} className="w-full px-4 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Valor (com IVA)</label>
              <input required type="number" step="0.01" name="amount" placeholder="0.00" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Nº Fatura (Opcional)</label>
              <input name="documentId" placeholder="ex: FT 2023/1" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Descrição</label>
              <input name="description" placeholder="Detalhes" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
            </div>
            <button type="submit" className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700">
              Adicionar Despesa
            </button>
          </form>
        </div>
      </div>
      <div className="lg:col-span-2">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Registo de Despesas</h3>
          <div className="space-y-3">
            {transactions.map((tx: Transaction) => (
              <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{tx.category}</span>
                    <span className="text-xs text-slate-400">{format(parseISO(tx.date), 'dd/MM/yyyy')}</span>
                  </div>
                  {tx.description && <p className="text-xs text-slate-500 mt-1">{tx.description}</p>}
                  {tx.documentId && <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><Receipt className="w-3 h-3"/> {tx.documentId}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-red-600">-{parseFloat(tx.amount).toFixed(2)} €</span>
                  <button onClick={() => onDelete(tx.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {transactions.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Sem despesas registadas.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function IncomeManager({ clubId, seasonId, transactions, players, activeSeason, onAdd, onDelete }: any) {
  const [type, setType] = useState<string>('Mensalidade');
  
  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newTx: Partial<Transaction> = {
      id: crypto.randomUUID(),
      clubId,
      seasonId,
      type: 'Receita',
      category: type,
      amount: formData.get('amount') as string,
      date: formData.get('date') as string,
      description: formData.get('description') as string,
      paymentMethod: formData.get('paymentMethod') as string,
      documentId: formData.get('documentId') as string, // Player ID for mensalidades/socios
      referenceMonth: formData.get('referenceMonth') as string,
    };
    
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTx)
      });
      if (response.ok) {
        onAdd(await response.json());
        (e.target as HTMLFormElement).reset();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const mensalidades = transactions.filter((t: Transaction) => t.category === 'Mensalidade');
  const donativos = transactions.filter((t: Transaction) => t.category === 'Donativo');
  const patrocinios = transactions.filter((t: Transaction) => t.category === 'Patrocínio');
  const socios = transactions.filter((t: Transaction) => t.category === 'Sócio');
  
  const currentMonthStr = format(new Date(), 'yyyy-MM');
  const playersComMensalidadePaga = new Set(
    mensalidades.filter(t => t.referenceMonth === currentMonthStr).map(t => t.documentId)
  );
  
  const jogadoresAtivos = players.filter((p: Player) => p.category === 'Jogador' && p.isActive);
  const jogadoresEmAtraso = jogadoresAtivos.filter(p => !playersComMensalidadePaga.has(p.id));

  // Determine the default value based on the selected type
  let defaultAmount = '';
  if (type === 'Mensalidade') defaultAmount = activeSeason?.monthlyFee || '';
  if (type === 'Sócio') defaultAmount = activeSeason?.anuidadeParticular || '';
  if (type === 'Patrocínio') defaultAmount = activeSeason?.anuidadeEmpresa || '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Nova Receita</h3>
          <div className="flex flex-wrap gap-2 mb-6">
            <button 
              onClick={() => setType('Mensalidade')}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${type === 'Mensalidade' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >Mensalidade</button>
            <button 
              onClick={() => setType('Donativo')}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${type === 'Donativo' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >Donativo</button>
            <button 
              onClick={() => setType('Patrocínio')}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${type === 'Patrocínio' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >Patrocínio</button>
            <button 
              onClick={() => setType('Sócio')}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${type === 'Sócio' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
            >Sócio</button>
          </div>
          
          <form onSubmit={handleAdd} className="space-y-4">
            {(type === 'Mensalidade' || type === 'Sócio') && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Pessoa / Jogador</label>
                  <select required name="documentId" className="w-full px-4 py-2 rounded-xl border border-slate-200">
                    <option value="">Selecione...</option>
                    {players.map((p: Player) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                {type === 'Mensalidade' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Mês de Referência</label>
                    <input required type="month" name="referenceMonth" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
                  </div>
                )}
                {type === 'Sócio' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Ano de Referência</label>
                    <input required type="number" name="referenceMonth" placeholder="Ex: 2026" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
                  </div>
                )}
              </>
            )}
            
            {(type === 'Donativo' || type === 'Patrocínio') && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Origem / Descrição</label>
                <input required name="description" placeholder="ex: Empresa XPTO, Evento" className="w-full px-4 py-2 rounded-xl border border-slate-200" />
              </div>
            )}
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Data</label>
              <input required type="date" name="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} className="w-full px-4 py-2 rounded-xl border border-slate-200" />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Valor (€)</label>
              <input 
                required 
                type="number" 
                step="0.01" 
                name="amount" 
                key={defaultAmount}
                defaultValue={defaultAmount} 
                placeholder="0.00" 
                className="w-full px-4 py-2 rounded-xl border border-slate-200" 
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Método de Pagamento</label>
              <select required name="paymentMethod" className="w-full px-4 py-2 rounded-xl border border-slate-200">
                <option value="Transferência">Transferência</option>
                <option value="MBWay">MBWay</option>
                <option value="Dinheiro">Dinheiro</option>
              </select>
            </div>
            
            <button type="submit" className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700">
              Registar Receita
            </button>
          </form>
        </div>
        
        <div className="bg-red-50 rounded-3xl p-6 border border-red-100 shadow-sm">
          <h3 className="text-sm font-bold text-red-900 mb-4">Em Atraso (Mês Atual)</h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {jogadoresEmAtraso.length === 0 ? (
               <p className="text-xs text-red-700">Todos os jogadores pagaram a mensalidade.</p>
            ) : (
               jogadoresEmAtraso.map((p) => (
                 <div key={p.id} className="flex justify-between items-center text-sm p-2 bg-white/50 rounded-lg">
                   <span className="text-red-900 font-medium">{p.name}</span>
                   <span className="text-xs text-red-600">{currentMonthStr}</span>
                 </div>
               ))
            )}
          </div>
        </div>
      </div>
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Mensalidades Recebidas</h3>
          <div className="space-y-3">
            {mensalidades.map((tx: Transaction) => {
              const player = players.find((p: Player) => p.id === tx.documentId);
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{player?.name || 'Jogador Desconhecido'}</span>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-md">{tx.referenceMonth}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{format(parseISO(tx.date), 'dd/MM/yyyy')} • {tx.paymentMethod}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-emerald-600">+{parseFloat(tx.amount).toFixed(2)} €</span>
                    <button onClick={() => onDelete(tx.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {mensalidades.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Sem mensalidades registadas.</p>}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Donativos / Outros</h3>
          <div className="space-y-3">
            {donativos.map((tx: Transaction) => (
              <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{tx.description}</span>
                    <span className="text-xs text-slate-400">{format(parseISO(tx.date), 'dd/MM/yyyy')}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{tx.paymentMethod}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-emerald-600">+{parseFloat(tx.amount).toFixed(2)} €</span>
                  <button onClick={() => onDelete(tx.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {donativos.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Sem donativos registados.</p>}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Sócios</h3>
          <div className="space-y-3">
            {socios.map((tx: Transaction) => {
              const player = players.find((p: Player) => p.id === tx.documentId);
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{player?.name || 'Desconhecido'}</span>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-md">{tx.referenceMonth}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{format(parseISO(tx.date), 'dd/MM/yyyy')} • {tx.paymentMethod}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-emerald-600">+{parseFloat(tx.amount).toFixed(2)} €</span>
                    <button onClick={() => onDelete(tx.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {socios.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Sem anuidades registadas.</p>}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Patrocínios</h3>
          <div className="space-y-3">
            {patrocinios.map((tx: Transaction) => (
              <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{tx.description}</span>
                    <span className="text-xs text-slate-400">{format(parseISO(tx.date), 'dd/MM/yyyy')}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{tx.paymentMethod}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-emerald-600">+{parseFloat(tx.amount).toFixed(2)} €</span>
                  <button onClick={() => onDelete(tx.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {patrocinios.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Sem patrocínios registados.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
