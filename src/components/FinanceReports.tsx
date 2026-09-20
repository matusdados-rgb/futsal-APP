import React, { useState, useMemo } from 'react';
import { Transaction } from '../types';
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, subMonths } from 'date-fns';
import { Download, FileText } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface FinanceReportsProps {
  transactions: Transaction[];
}

export function FinanceReports({ transactions }: FinanceReportsProps) {
  const [reportType, setReportType] = useState<'expenses' | 'incomes' | 'results'>('expenses');
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year' | 'custom'>('month');
  const [customStart, setCustomStart] = useState<string>(format(subMonths(new Date(), 1), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const filteredTransactions = useMemo(() => {
    let startDate = new Date();
    let endDate = new Date();

    const today = new Date();
    if (period === 'month') {
      startDate = startOfMonth(today);
      endDate = endOfMonth(today);
    } else if (period === 'quarter') {
      startDate = startOfQuarter(today);
      endDate = endOfQuarter(today);
    } else if (period === 'year') {
      startDate = startOfYear(today);
      endDate = endOfYear(today);
    } else if (period === 'custom') {
      startDate = parseISO(customStart);
      endDate = parseISO(customEnd);
    }

    return transactions.filter(t => {
      const tDate = parseISO(t.date);
      return isWithinInterval(tDate, { start: startDate, end: endDate });
    });
  }, [transactions, period, customStart, customEnd]);

  const expenses = filteredTransactions.filter(t => t.type === 'Despesa');
  const incomes = filteredTransactions.filter(t => t.type === 'Receita');

  const expensesByCategory = useMemo(() => {
    const acc: Record<string, number> = {};
    expenses.forEach(t => {
      const cat = t.category || 'Outro';
      acc[cat] = (acc[cat] || 0) + parseFloat(t.amount);
    });
    return Object.entries(acc).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [expenses]);

  const incomesByCategory = useMemo(() => {
    const acc: Record<string, number> = {};
    incomes.forEach(t => {
      const cat = t.category || 'Outro';
      acc[cat] = (acc[cat] || 0) + parseFloat(t.amount);
    });
    return Object.entries(acc).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [incomes]);

  const totalExpenses = expenses.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const totalIncomes = incomes.reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#14b8a6', '#84cc16'];

  const exportPDF = () => {
    const doc = new jsPDF();
    const title = reportType === 'expenses' ? 'Relatório de Despesas' : reportType === 'incomes' ? 'Relatório de Receitas' : 'Demonstração de Resultados';
    doc.text(title, 14, 15);
    
    let yPos = 25;
    
    if (reportType === 'expenses') {
      doc.text(`Total: ${totalExpenses.toFixed(2)} euros`, 14, yPos);
      yPos += 10;
      const tableData = expensesByCategory.map(item => [item.name, item.value.toFixed(2)]);
      (doc as any).autoTable({
        startY: yPos,
        head: [['Categoria/Tag', 'Valor (€)']],
        body: tableData,
      });
    } else if (reportType === 'incomes') {
      doc.text(`Total: ${totalIncomes.toFixed(2)} euros`, 14, yPos);
      yPos += 10;
      const tableData = incomesByCategory.map(item => [item.name, item.value.toFixed(2)]);
      (doc as any).autoTable({
        startY: yPos,
        head: [['Categoria', 'Valor (€)']],
        body: tableData,
      });
    } else {
      doc.text(`Total Receitas: ${totalIncomes.toFixed(2)} euros`, 14, yPos);
      doc.text(`Total Despesas: ${totalExpenses.toFixed(2)} euros`, 14, yPos + 10);
      doc.text(`Saldo: ${(totalIncomes - totalExpenses).toFixed(2)} euros`, 14, yPos + 20);
    }

    doc.save(`relatorio_${reportType}.pdf`);
  };

  const exportXLS = () => {
    let data: any[] = [];
    if (reportType === 'expenses') {
      data = expensesByCategory.map(item => ({ Categoria: item.name, Valor: item.value }));
      data.push({ Categoria: 'TOTAL', Valor: totalExpenses });
    } else if (reportType === 'incomes') {
      data = incomesByCategory.map(item => ({ Categoria: item.name, Valor: item.value }));
      data.push({ Categoria: 'TOTAL', Valor: totalIncomes });
    } else {
      data = [
        { Rubrica: 'Receitas', Valor: totalIncomes },
        { Rubrica: 'Despesas', Valor: totalExpenses },
        { Rubrica: 'Saldo', Valor: totalIncomes - totalExpenses }
      ];
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Relatorio');
    XLSX.writeFile(wb, `relatorio_${reportType}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex gap-2">
          <button onClick={() => setReportType('expenses')} className={`px-4 py-2 rounded-xl text-sm font-medium ${reportType === 'expenses' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Despesas</button>
          <button onClick={() => setReportType('incomes')} className={`px-4 py-2 rounded-xl text-sm font-medium ${reportType === 'incomes' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Receitas</button>
          <button onClick={() => setReportType('results')} className={`px-4 py-2 rounded-xl text-sm font-medium ${reportType === 'results' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Resultados</button>
        </div>

        <div className="flex items-center gap-2">
          <select value={period} onChange={(e) => setPeriod(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="month">Mensal</option>
            <option value="quarter">Trimestral</option>
            <option value="year">Anual</option>
            <option value="custom">Personalizado</option>
          </select>

          {period === 'custom' && (
            <div className="flex gap-2">
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="px-2 py-1 border border-slate-200 rounded-lg text-sm" />
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="px-2 py-1 border border-slate-200 rounded-lg text-sm" />
            </div>
          )}

          <div className="flex gap-2 ml-4">
            <button onClick={exportPDF} className="flex items-center gap-1 px-3 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 text-sm font-medium">
              <FileText className="w-4 h-4" /> PDF
            </button>
            <button onClick={exportXLS} className="flex items-center gap-1 px-3 py-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 text-sm font-medium">
              <Download className="w-4 h-4" /> Excel
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        {reportType === 'expenses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Despesas por Categoria (Total: {totalExpenses.toFixed(2)} €)</h3>
              <div className="space-y-3">
                {expensesByCategory.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="font-medium text-slate-700">{item.name}</span>
                    <span className="font-bold text-slate-900">{item.value.toFixed(2)} €</span>
                  </div>
                ))}
                {expensesByCategory.length === 0 && <p className="text-sm text-slate-500">Sem dados para este período.</p>}
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={expensesByCategory} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value" label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {expensesByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value.toFixed(2)} €`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {reportType === 'incomes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Receitas por Categoria (Total: {totalIncomes.toFixed(2)} €)</h3>
              <div className="space-y-3">
                {incomesByCategory.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="font-medium text-slate-700">{item.name}</span>
                    <span className="font-bold text-slate-900">{item.value.toFixed(2)} €</span>
                  </div>
                ))}
                {incomesByCategory.length === 0 && <p className="text-sm text-slate-500">Sem dados para este período.</p>}
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={incomesByCategory} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value" label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {incomesByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value.toFixed(2)} €`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {reportType === 'results' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-sm font-medium text-emerald-600 mb-1">Total Receitas</p>
                <p className="text-2xl font-bold text-emerald-700">{totalIncomes.toFixed(2)} €</p>
              </div>
              <div className="p-4 rounded-xl bg-red-50 border border-red-100">
                <p className="text-sm font-medium text-red-600 mb-1">Total Despesas</p>
                <p className="text-2xl font-bold text-red-700">{totalExpenses.toFixed(2)} €</p>
              </div>
              <div className={`p-4 rounded-xl border ${totalIncomes >= totalExpenses ? 'bg-indigo-50 border-indigo-100' : 'bg-orange-50 border-orange-100'}`}>
                <p className={`text-sm font-medium mb-1 ${totalIncomes >= totalExpenses ? 'text-indigo-600' : 'text-orange-600'}`}>Saldo (Resultado)</p>
                <p className={`text-2xl font-bold ${totalIncomes >= totalExpenses ? 'text-indigo-700' : 'text-orange-700'}`}>{(totalIncomes - totalExpenses).toFixed(2)} €</p>
              </div>
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[{ name: 'Comparativo', Receitas: totalIncomes, Despesas: totalExpenses }]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `${value.toFixed(2)} €`} />
                  <Legend />
                  <Bar dataKey="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-100">
              <div>
                <h4 className="text-sm font-bold text-slate-700 mb-4 text-center">Peso das Despesas</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expensesByCategory} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                        {expensesByCategory.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value.toFixed(2)} €`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-700 mb-4 text-center">Origem das Receitas</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={incomesByCategory} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                        {incomesByCategory.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value.toFixed(2)} €`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
