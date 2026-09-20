import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Mail, Send, CheckCircle2, AlertCircle, Users, X } from 'lucide-react';
import { Event, Player, Opponent } from '../types';
import { GmailService, auth, getAccessToken, googleSignIn } from '../lib/firebase';

interface CallUpGmailModalProps {
  event: Event;
  players: Player[];
  opponents: Opponent[];
  onClose: () => void;
  onSuccess?: () => void;
}

export const CallUpGmailModal: React.FC<CallUpGmailModalProps> = ({
  event,
  players,
  opponents,
  onClose,
  onSuccess,
}) => {
  const calledPlayers = players.filter((p) => event.callUpIds?.includes(p.id));
  const opponent = opponents.find((o) => o.id === event.opponentId);

  // Extract recipients that have emails
  const defaultRecipients = calledPlayers
    .map((p) => p.email?.trim())
    .filter((e): e is string => Boolean(e && e.includes('@')));

  const [recipients, setRecipients] = useState<string[]>(defaultRecipients);
  const [newRecipient, setNewRecipient] = useState('');
  const [subject, setSubject] = useState(
    `[Futsal] Convocatória: ${event.type} ${opponent ? `vs ${opponent.name}` : ''} - ${format(
      parseISO(event.date),
      'dd/MM/yyyy'
    )}`
  );
  const [notes, setNotes] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const formattedDate = format(parseISO(event.date), 'dd/MM/yyyy');

  const buildHtmlBody = () => {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #1e293b;">
        <div style="text-align: center; border-bottom: 2px solid #4f46e5; padding-bottom: 16px; margin-bottom: 20px;">
          <h1 style="color: #4338ca; margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 1px;">Convocatória Oficial de Futsal</h1>
          <p style="color: #64748b; font-size: 14px; margin: 6px 0 0 0;">${event.type} ${opponent ? `vs <strong>${opponent.name}</strong>` : ''}</p>
        </div>

        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
          <h3 style="margin: 0 0 12px 0; color: #0f172a; font-size: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">Detalhes do Evento</h3>
          <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
            <tr>
              <td style="padding: 6px 0; color: #64748b; width: 140px;">📅 Data:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${formattedDate} às ${event.time}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #64748b;">📍 Local de Jogo:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${event.venue} (${event.isHome ? 'Casa' : 'Fora'})</td>
            </tr>
            ${event.meetingTime ? `
            <tr>
              <td style="padding: 6px 0; color: #64748b;">🕒 Concentração:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #4338ca;">${event.meetingTime} em ${event.meetingPlace || 'Pavilhão'}</td>
            </tr>` : ''}
            ${event.departureTime ? `
            <tr>
              <td style="padding: 6px 0; color: #64748b;">🚌 Hora de Saída:</td>
              <td style="padding: 6px 0; font-weight: bold; color: #dc2626;">${event.departureTime}</td>
            </tr>` : ''}
          </table>
        </div>

        ${notes ? `
        <div style="background-color: #fefce8; border: 1px solid #fef08a; border-radius: 12px; padding: 14px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 6px 0; color: #854d0e; font-size: 13px; text-transform: uppercase;">Instruções da Equipa Técnica:</h4>
          <p style="margin: 0; color: #713f12; font-size: 14px; line-height: 1.5;">${notes.replace(/\n/g, '<br/>')}</p>
        </div>` : ''}

        <div style="margin-bottom: 24px;">
          <h3 style="margin: 0 0 12px 0; color: #0f172a; font-size: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px;">Atletas Convocados (${calledPlayers.length})</h3>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            ${calledPlayers.map((p, idx) => `
              <div style="background-color: #f1f5f9; padding: 6px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 6px;">
                <strong>${idx + 1}. ${p.name}</strong> <span style="color: #64748b;">(${p.position || 'Jogador'})</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center; font-size: 13px; color: #64748b;">
          <p style="margin: 0 0 4px 0; font-weight: bold; color: #4338ca;">Boa sorte à equipa! Juntos somos mais fortes. ⚽🔥</p>
          <p style="margin: 0; font-size: 11px;">Enviado via Futsal Manager com integração oficial Gmail</p>
        </div>
      </div>
    `;
  };

  const handleAddRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRecipient && newRecipient.includes('@') && !recipients.includes(newRecipient)) {
      setRecipients([...recipients, newRecipient.trim()]);
      setNewRecipient('');
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setRecipients(recipients.filter((r) => r !== email));
  };

  const handleSendEmail = async () => {
    if (recipients.length === 0) {
      alert('Por favor, adicione pelo menos um destinatário válido.');
      return;
    }

    setIsSending(true);
    setStatusMessage(null);

    try {
      let token = await getAccessToken();
      if (!token) {
        // Trigger Google sign in
        const result = await googleSignIn();
        token = result?.accessToken || null;
      }

      if (!token) {
        throw new Error('Não foi possível obter autenticação para o Gmail.');
      }

      await GmailService.sendEmail({
        to: recipients,
        subject,
        bodyText: `Convocatória para ${event.type}: ${formattedDate} às ${event.time} em ${event.venue}.\nAtletas: ${calledPlayers.map(p => p.name).join(', ')}`,
        htmlBody: buildHtmlBody(),
      });

      setStatusMessage({
        type: 'success',
        text: `Convocatória enviada com sucesso para ${recipients.length} destinatário(s) via Gmail!`,
      });
      setShowConfirm(false);

      if (onSuccess) {
        setTimeout(onSuccess, 1500);
      }
    } catch (err: any) {
      console.error('Erro ao enviar convocatória:', err);
      setStatusMessage({
        type: 'error',
        text: err.message || 'Erro ao comunicar com a API do Gmail.',
      });
      setShowConfirm(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-red-600 via-rose-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-lg">Enviar Convocatória via Gmail</h3>
              <p className="text-xs text-white/80">Disparo oficial de email pelo Gmail para os atletas convocados</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {statusMessage && (
            <div
              className={`p-4 rounded-2xl text-xs flex items-center gap-3 border ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span className="font-semibold">{statusMessage.text}</span>
            </div>
          )}

          {/* Destinatários */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                Destinatários ({recipients.length})
              </label>
              <span className="text-[11px] text-slate-500">
                {calledPlayers.length} atletas convocados ({defaultRecipients.length} com email cadastrado)
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 min-h-16 flex flex-wrap gap-1.5 items-center">
              {recipients.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl text-xs font-medium text-slate-700 border border-slate-200 shadow-xs"
                >
                  <Mail className="w-3 h-3 text-red-500" />
                  {email}
                  <button
                    type="button"
                    onClick={() => handleRemoveRecipient(email)}
                    className="text-slate-400 hover:text-rose-600 transition-colors ml-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {recipients.length === 0 && (
                <p className="text-xs text-amber-700 font-medium">
                  Nenhum dos atletas convocados tem email configurado no perfil. Adicione os emails manualmente abaixo.
                </p>
              )}
            </div>

            {/* Adicionar email manual */}
            <form onSubmit={handleAddRecipient} className="flex gap-2 mt-2">
              <input
                type="email"
                placeholder="Adicionar outro email de jogador ou encarregado..."
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
                className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all"
              >
                + Adicionar
              </button>
            </form>
          </div>

          {/* Assunto */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Assunto do Email
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          {/* Notas / Mensagem Técnica */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Notas Adicionais da Equipa Técnica (Opcional)
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Levar equipamento de aquecimento oficial, caneleiras e calçado próprio para piso sintético/madeira..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          {/* Resumo do Evento */}
          <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 text-xs text-indigo-950 space-y-1.5">
            <div className="font-bold flex items-center justify-between">
              <span>{event.type} {opponent ? `vs ${opponent.name}` : ''}</span>
              <span className="text-[11px] px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full font-bold">
                {event.isHome ? 'Casa' : 'Fora'}
              </span>
            </div>
            <p className="text-slate-600">
              📅 {formattedDate} às {event.time} • 📍 {event.venue}
            </p>
            {event.meetingTime && (
              <p className="text-slate-600">
                🕒 Concentração: {event.meetingTime} em {event.meetingPlace || 'Pavilhão'}
              </p>
            )}
            <p className="font-semibold text-indigo-700 pt-1">
              Atletas na Convocatória: {calledPlayers.map((p) => p.name).join(', ')}
            </p>
          </div>
        </div>

        {/* Footer & User Confirmation Dialog (MANDATORY per Workspace guidelines) */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancelar
          </button>

          {!showConfirm ? (
            <button
              type="button"
              onClick={() => {
                if (recipients.length === 0) {
                  alert('Por favor adicione pelo menos um email de destinatário.');
                  return;
                }
                setShowConfirm(true);
              }}
              className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-indigo-600 hover:from-red-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-red-500/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Rever e Confirmar Envio
            </button>
          ) : (
            <div className="flex items-center gap-3 bg-amber-50 p-2.5 rounded-2xl border border-amber-200">
              <span className="text-xs font-bold text-amber-900">
                Confirmar envio para {recipients.length} destinatário(s)?
              </span>
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:text-slate-900"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={handleSendEmail}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
              >
                {isSending ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    A Enviar...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Sim, Enviar Agora
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
