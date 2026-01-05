
import React, { useState, useMemo } from 'react';
import { db } from '../db';
import { TransactionType, TransactionStatus } from '../types';
import { Wallet, QrCode, Upload, CheckCircle2, ArrowUpRight, DollarSign, Landmark, Phone, FileText, Calendar, Filter, AlertTriangle } from 'lucide-react';
import { format, getMonth, getYear } from 'date-fns';

interface BalanceProps {
  onNavigate: (tab: string) => void;
}

const Balance: React.FC<BalanceProps> = ({ onNavigate }) => {
  const user = db.getCurrentUser();
  const config = db.getConfig();
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [activeAction, setActiveAction] = useState<'deposit' | 'withdraw'>('deposit');
  
  // Estados de Filtro
  const currentMonth = getMonth(new Date());
  const currentYear = getYear(new Date());
  const [filterMonth, setFilterMonth] = useState(currentMonth.toString());
  const [filterYear, setFilterYear] = useState(currentYear.toString());

  const isProfileIncomplete = !user?.whatsapp || user?.whatsapp === '(00) 00000-0000' || user?.whatsapp === '';

  const allUserTransactions = useMemo(() => {
    return db.getTransactions()
      .filter(t => t.userId === user?.id)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [user]);

  const filteredTransactions = useMemo(() => {
    return allUserTransactions.filter(t => {
      const date = new Date(t.timestamp);
      return getMonth(date).toString() === filterMonth && getYear(date).toString() === filterYear;
    });
  }, [allUserTransactions, filterMonth, filterYear]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setReceipt(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProfileIncomplete) return;
    if (!user || !depositAmount || !receipt) {
      setError('Informe o valor e anexe o comprovante.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await db.deposit(user.id, parseFloat(depositAmount), receipt);
      setSuccess(true);
      setDepositAmount('');
      setReceipt(null);
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProfileIncomplete) return;
    if (!user || !withdrawAmount) {
      setError('Informe o valor para o saque.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await db.withdraw(user.id, parseFloat(withdrawAmount));
      setSuccess(true);
      setWithdrawAmount('');
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportMonthlyReport = () => {
    if (!user) return;
    const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(parseInt(filterYear), parseInt(filterMonth)));
    
    const rows = filteredTransactions.map(t => {
      const isEstorno = t.referenceId?.includes('EXTORNO');
      const label = isEstorno ? 'EXTORNO' : t.type;
      return `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${format(t.timestamp, "dd/MM/yyyy HH:mm")}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${label}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; color: ${t.type === TransactionType.DEPOSIT || t.type === TransactionType.PRIZE ? '#10B981' : '#ef4444'};">R$ ${t.amount.toFixed(2)}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${t.status}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'></head>
      <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h1 style="color: #10B981; text-align: center;">Relatório Mensal de Movimentações</h1>
        <p><b>Usuário:</b> ${user.name}</p>
        <p><b>Período:</b> ${monthName} / ${filterYear}</p>
        <p><b>Saldo Atual (Jogo):</b> R$ ${user.balance.toFixed(2)}</p>
        <p><b>Saldo Atual (Saque):</b> R$ ${user.withdrawableBalance.toFixed(2)}</p>
        <hr/>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead style="background: #f4f4f4;">
            <tr>
              <th style="padding: 10px; text-align: left;">Data</th>
              <th style="padding: 10px; text-align: left;">Tipo</th>
              <th style="padding: 10px; text-align: left;">Valor</th>
              <th style="padding: 10px; text-align: left;">Status</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="4" style="text-align:center; padding: 20px;">Nenhuma movimentação no período.</td></tr>'}</tbody>
        </table>
        <p style="font-size: 10px; color: #666; margin-top: 40px;">Gerado eletronicamente em ${format(new Date(), "dd/MM/yyyy HH:mm")}</p>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Relatorio_Financeiro_${monthName}_${filterYear}.doc`;
    link.click();
  };

  const copyPix = () => {
    navigator.clipboard.writeText(config.pixKey);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-20">
      
      {isProfileIncomplete && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-[2rem] p-8 text-center space-y-4">
           <Phone className="w-12 h-12 text-orange-500 mx-auto" />
           <h3 className="text-xl font-black text-white italic uppercase">PERFIL INCOMPLETO</h3>
           <p className="text-xs text-orange-500/80 font-bold max-w-sm mx-auto uppercase tracking-tight leading-relaxed">
             Para realizar depósitos ou saques, você precisa primeiro cadastrar seu WhatsApp no seu Perfil.
           </p>
           <button onClick={() => onNavigate('profile')} className="bg-orange-500 text-black font-black px-8 py-3 rounded-2xl text-[10px] uppercase italic tracking-widest">IR PARA PERFIL</button>
        </div>
      )}

      <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${isProfileIncomplete ? 'opacity-30 pointer-events-none' : ''}`}>
        <div className="bg-[#141417] border border-[#27272A] rounded-[2rem] p-8 shadow-2xl">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <h2 className="text-[10px] font-black text-[#FAFAFA]/40 uppercase tracking-[0.2em]">Saldo para Jogo</h2>
              <div className="flex items-baseline space-x-2">
                <span className="text-xl font-black text-[#10B981]">R$</span>
                <p className="text-5xl font-black tracking-tighter text-white">{user?.balance.toFixed(2)}</p>
              </div>
            </div>
            <div className="p-3 bg-[#10B981]/10 rounded-2xl"><Wallet className="w-6 h-6 text-[#10B981]" /></div>
          </div>
          <button onClick={() => setActiveAction('deposit')} className="mt-8 w-full py-4 bg-[#10B981] text-black font-black rounded-xl text-xs uppercase tracking-widest hover:bg-[#0ea372] transition-all">Adicionar Saldo</button>
        </div>

        <div className="bg-[#141417] border border-[#27272A] rounded-[2rem] p-8 shadow-2xl">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <h2 className="text-[10px] font-black text-[#FAFAFA]/40 uppercase tracking-[0.2em]">Saldo para Saque</h2>
              <div className="flex items-baseline space-x-2">
                <span className="text-xl font-black text-orange-400">R$</span>
                <p className="text-5xl font-black tracking-tighter text-white">{user?.withdrawableBalance.toFixed(2)}</p>
              </div>
            </div>
            <div className="p-3 bg-orange-500/10 rounded-2xl"><Landmark className="w-6 h-6 text-orange-400" /></div>
          </div>
          <button onClick={() => setActiveAction('withdraw')} className="mt-8 w-full py-4 bg-[#27272A] text-white font-black rounded-xl text-xs uppercase tracking-widest hover:bg-[#3F3F46] border border-[#3F3F46] transition-all">Solicitar Saque</button>
        </div>
      </div>

      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-10 ${isProfileIncomplete ? 'opacity-30 pointer-events-none' : ''}`}>
        <div className="bg-[#141417] border border-[#27272A] rounded-[2rem] p-10 shadow-2xl">
          {activeAction === 'deposit' ? (
            <div className="space-y-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 flex items-center justify-center text-[#10B981]"><QrCode className="w-6 h-6" /></div>
                <h3 className="text-xl font-black italic tracking-tight uppercase">Depósito PIX</h3>
              </div>
              <div className="flex flex-col items-center justify-center p-8 bg-[#0A0A0B] rounded-[2rem] border border-[#27272A] border-dashed">
                {config.qrCodeUrl ? (
                  <img src={config.qrCodeUrl} alt="QR Code" className="w-48 h-48 rounded-2xl mb-6 bg-white p-3" />
                ) : (
                  <div className="w-48 h-48 bg-[#141417] rounded-2xl mb-6 flex items-center justify-center text-white/10"><QrCode className="w-20 h-20" /></div>
                )}
                <button onClick={copyPix} className="flex items-center px-5 py-2.5 bg-[#10B981]/5 border border-[#10B981]/20 rounded-xl hover:bg-[#10B981]/10 transition-all">
                  <span className="font-mono font-bold text-xs text-[#10B981] mr-3">{config.pixKey}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#10B981]" />
                </button>
              </div>
              <form onSubmit={handleDeposit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[#FAFAFA]/40 uppercase tracking-widest">Valor do Depósito (R$)</label>
                  <input type="number" step="0.01" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="w-full bg-[#0A0A0B] border border-[#27272A] rounded-2xl px-6 py-4 focus:border-[#10B981] outline-none font-bold" placeholder="0.00" required />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[#FAFAFA]/40 uppercase tracking-widest">Anexar Comprovante</label>
                  <div className="relative group">
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                    <div className={`w-full py-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${receipt ? 'border-[#10B981] bg-[#10B981]/5' : 'border-[#27272A] bg-[#0A0A0B]'}`}>
                      {receipt ? <CheckCircle2 className="w-8 h-8 text-[#10B981]" /> : <Upload className="w-8 h-8 text-[#FAFAFA]/20" />}
                      <span className="mt-2 text-[10px] font-black uppercase text-[#FAFAFA]/40">{receipt ? 'Imagem Carregada' : 'Selecionar Imagem'}</span>
                    </div>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-[#10B981] text-black font-black py-5 rounded-2xl hover:bg-[#0ea372] shadow-xl shadow-[#10B981]/10 uppercase italic">
                  {loading ? 'ENVIANDO...' : 'CONFIRMAR DEPÓSITO'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-500"><DollarSign className="w-6 h-6" /></div>
                <h3 className="text-xl font-black italic tracking-tight uppercase">Solicitar Saque</h3>
              </div>
              <form onSubmit={handleWithdraw} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[#FAFAFA]/40 uppercase tracking-widest">Valor do Saque (R$)</label>
                  <input type="number" step="0.01" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full bg-[#0A0A0B] border border-[#27272A] rounded-2xl px-6 py-4 focus:border-orange-500 outline-none font-bold" placeholder="0.00" required />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-orange-500 text-black font-black py-5 rounded-2xl hover:bg-orange-600 shadow-xl shadow-orange-500/10 uppercase italic">
                  {loading ? 'SOLICITANDO...' : 'SOLICITAR RETIRADA'}
                </button>
              </form>
            </div>
          )}
          {error && <p className="mt-4 text-center text-red-500 text-[10px] font-black uppercase">{error}</p>}
          {success && <p className="mt-4 text-center text-[#10B981] text-[10px] font-black uppercase italic">Solicitação enviada com sucesso!</p>}
        </div>

        <div className="bg-[#141417] border border-[#27272A] rounded-[2rem] p-10 shadow-2xl h-[700px] flex flex-col">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h3 className="text-xl font-black italic tracking-tight uppercase text-white">Movimentações</h3>
            <button 
              onClick={handleExportMonthlyReport} 
              className="flex items-center space-x-2 bg-[#10B981]/10 text-[#10B981] px-4 py-2 rounded-xl text-[9px] font-black uppercase italic hover:bg-[#10B981] hover:text-black transition-all"
            >
              <FileText className="w-4 h-4" /> <span>Baixar Word</span>
            </button>
          </div>

          <div className="flex gap-2 mb-6 p-1 bg-[#0A0A0B] rounded-xl border border-[#27272A]">
            <select 
              value={filterMonth} 
              onChange={(e) => setFilterMonth(e.target.value)}
              className="flex-1 bg-transparent text-[10px] font-black text-white uppercase py-2 outline-none px-2"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i} className="bg-[#141417]">{new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(2024, i))}</option>
              ))}
            </select>
            <select 
              value={filterYear} 
              onChange={(e) => setFilterYear(e.target.value)}
              className="flex-1 bg-transparent text-[10px] font-black text-white uppercase py-2 outline-none px-2 border-l border-[#27272A]"
            >
              {[2024, 2025].map(y => (
                <option key={y} value={y} className="bg-[#141417]">{y}</option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {filteredTransactions.length > 0 ? filteredTransactions.map(tx => {
              const isEstorno = tx.referenceId?.includes('EXTORNO');
              return (
                <div key={tx.id} className="p-5 rounded-2xl bg-[#0A0A0B] border border-[#27272A] flex justify-between items-center group hover:border-[#10B981]/30 transition-all">
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isEstorno ? 'bg-orange-500/10 text-orange-400' : (tx.type === TransactionType.DEPOSIT || tx.type === TransactionType.PRIZE ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500')}`}>
                       {isEstorno ? <AlertTriangle className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-[#FAFAFA]/30 uppercase">{format(tx.timestamp, "dd MMM • HH:mm")}</p>
                      <p className="font-black text-xs uppercase mt-0.5 text-white italic">{isEstorno ? 'EXTORNO BOLÃO' : tx.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-black text-base ${tx.type === TransactionType.DEPOSIT || tx.type === TransactionType.PRIZE ? 'text-[#10B981]' : 'text-red-500'}`}>
                      {tx.type === TransactionType.DEPOSIT || tx.type === TransactionType.PRIZE ? '+' : '-'} R$ {tx.amount.toFixed(2)}
                    </p>
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border mt-1 inline-block ${tx.status === TransactionStatus.APPROVED ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : tx.status === TransactionStatus.REJECTED ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-white/5 text-white/20 border-white/5'}`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              );
            }) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
                <Filter className="w-12 h-12 mb-4" />
                <p className="text-[10px] font-black uppercase tracking-widest italic">Nenhuma movimentação neste período</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Balance;
