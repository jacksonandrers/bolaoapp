
import React, { useState, useMemo } from 'react';
import { db } from '../db';
import { 
  Transaction, 
  TransactionStatus, 
  Pool, 
  User, 
  UserRole, 
  TransactionType, 
  PoolStatus,
  Bet
} from '../types';
import { 
  Shield, 
  Users, 
  Trophy, 
  Wallet, 
  ArrowDownCircle, 
  AlertTriangle,
  Check,
  X,
  Edit,
  Save,
  Search,
  QrCode,
  Key,
  Eye,
  Download,
  Trash2,
  Cpu,
  ArrowRight,
  UserCheck,
  History,
  Info,
  ExternalLink,
  Upload,
  DollarSign,
  PieChart,
  Target,
  FileText,
  Send
} from 'lucide-react';
import { format } from 'date-fns';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('deposits');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editBalance, setEditBalance] = useState('');
  const [editWithdrawable, setEditWithdrawable] = useState('');
  const [selectedPoolDetail, setSelectedPoolDetail] = useState<Pool | null>(null);
  const [refresh, setRefresh] = useState(0);
  
  // Mensagens em massa
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    variant: 'danger' | 'success' | 'warning';
    action: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    variant: 'warning',
    action: () => {}
  });
  
  const [pixKey, setPixKey] = useState(db.getConfig().pixKey);
  const [qrCodeUrl, setQrCodeUrl] = useState(db.getConfig().qrCodeUrl);

  const users = useMemo(() => db.getUsers(), [refresh]);
  const pools = useMemo(() => db.getPools(), [refresh]);
  const transactions = useMemo(() => db.getTransactions(), [refresh]);
  const bets = useMemo(() => db.getBets(), [refresh]);
  const alerts = useMemo(() => db.getAlerts(), [refresh]);

  const metrics = useMemo(() => {
    const activePoolsCount = pools.filter(p => p.status === PoolStatus.OPEN).length;
    const totalInGame = bets.reduce((acc, b) => acc + b.amount, 0);
    const pendingWithdrawals = transactions.filter(t => t.status === TransactionStatus.PENDING && t.type === TransactionType.WITHDRAWAL).length;
    
    return [
      { label: 'Usuários', value: users.length, icon: Users, color: 'text-white' },
      { label: 'Bolões Ativos', value: activePoolsCount, icon: Trophy, color: 'text-white' },
      { label: 'Total em Jogo', value: `R$ ${totalInGame.toFixed(2)}`, icon: Wallet, color: 'text-[#10B981]' },
      { label: 'Saques Pendentes', value: pendingWithdrawals, icon: ArrowDownCircle, color: 'text-orange-400' },
      { label: 'Alertas', value: alerts.length, icon: AlertTriangle, color: alerts.some(a => a.type === 'CRITICAL') ? 'text-red-500' : 'text-[#FAFAFA]/20' },
    ];
  }, [users, pools, transactions, bets, alerts]);

  const handleActionConfirm = (txId: string, type: TransactionType, approve: boolean) => {
    setConfirmModal({
      open: true,
      title: approve ? 'APROVAR TRANSAÇÃO' : 'REJEITAR TRANSAÇÃO',
      message: `Deseja realmente ${approve ? 'aprovar' : 'rejeitar'} esta solicitação de ${type === TransactionType.DEPOSIT ? 'depósito' : 'saque'}?`,
      confirmText: approve ? 'SIM, APROVAR' : 'SIM, REJEITAR',
      cancelText: 'VOLTAR',
      variant: approve ? 'success' : 'danger',
      action: async () => {
        if (approve) await db.approveTransaction(txId);
        else await db.rejectTransaction(txId);
        setRefresh(prev => prev + 1);
        window.dispatchEvent(new Event('storage'));
        setConfirmModal(prev => ({ ...prev, open: false }));
      }
    });
  };

  const handleSaveConfig = () => {
    db.saveConfig({ pixKey, qrCodeUrl });
    window.dispatchEvent(new Event('storage'));
    setRefresh(prev => prev + 1);
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setQrCodeUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const startEditUser = (user: User) => {
    setEditingUser(user);
    setEditBalance(user.balance.toString());
    setEditWithdrawable(user.withdrawableBalance.toString());
  };

  const handleUpdateBalances = () => {
    if (!editingUser) return;
    db.updateUserAdmin(editingUser.id, {
      balance: parseFloat(editBalance) || 0,
      withdrawableBalance: parseFloat(editWithdrawable) || 0
    });
    setEditingUser(null);
    setRefresh(prev => prev + 1);
    window.dispatchEvent(new Event('storage'));
  };

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastText.trim()) return;
    
    db.broadcastMessage(broadcastText);
    setBroadcastText('');
    setBroadcastSuccess(true);
    setTimeout(() => setBroadcastSuccess(false), 5000);
  };

  const openDeleteConfirm = (id: string) => {
    setConfirmModal({
      open: true,
      title: 'EXCLUIR BOLÃO PERMANENTEMENTE',
      message: 'ATENÇÃO: Isso excluirá o bolão do banco de dados global. Esta ação NÃO devolve valores e não altera saldos. Tem certeza?',
      confirmText: 'EXCLUIR AGORA',
      cancelText: 'CANCELAR',
      variant: 'danger',
      action: () => {
        db.deletePoolPermanently(id);
        setSelectedPoolDetail(null);
        setRefresh(prev => prev + 1);
        window.dispatchEvent(new Event('storage'));
        setConfirmModal(prev => ({ ...prev, open: false }));
      }
    });
  };

  const getPoolAudit = (poolId: string) => {
    const poolBets = bets.filter(b => b.poolId === poolId);
    const pool = pools.find(p => p.id === poolId);
    const totalArrecadado = poolBets.reduce((acc, b) => acc + b.amount, 0);
    const taxaAdmin = totalArrecadado * 0.10;
    const totalDistribuido = totalArrecadado * 0.90;
    const winners = poolBets.filter(b => b.optionSelected === pool?.winnerOption);
    const winnersCount = winners.length;
    const premioIndividual = winnersCount > 0 ? totalDistribuido / winnersCount : 0;
    
    const isRefund = winnersCount === 0 || (winnersCount === poolBets.length && poolBets.length > 0) || (poolBets.length < 2 && poolBets.length > 0);

    return { totalArrecadado, taxaAdmin, totalDistribuido, winners, winnersCount, premioIndividual, isRefund };
  };

  const handleExportToWord = (pool: Pool) => {
    const audit = getPoolAudit(pool.id);
    const statusText = audit.isRefund 
      ? "STATUS: BOLÃO FINALIZADO, POR FALTA DE GANHADOR TODOS OS VALORES FORAM EXTORNADOS PARA SEUS USUARIOS DE DESTINO!"
      : "STATUS: FINALIZADO COM SUCESSO, TODOS OS GANHADORES PAGOS COM SUCESSO!";

    const participantsList = bets.filter(b => b.poolId === pool.id).map(b => {
      const u = users.find(user => user.id === b.userId);
      const isWinner = b.optionSelected === pool.winnerOption;
      let label = audit.isRefund ? "EXTORNADO" : (isWinner ? "GANHADOR" : "PERDEDOR");
      let val = audit.isRefund ? b.amount : (isWinner ? audit.premioIndividual : 0);
      return `<li>${u?.name} (${u?.whatsapp}) - ${label} - Valor: R$ ${val.toFixed(2)}</li>`;
    }).join('');

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'></head>
      <body style="font-family: Arial, sans-serif; padding: 20px;">
        <h1 style="color: #10B981;">Relatório de Encerramento: ${pool.name}</h1>
        <p style="font-weight: bold; font-size: 14px; background: #f3f4f6; padding: 15px; border-left: 6px solid #10B981; margin: 20px 0;">${statusText}</p>
        <p><b>Modalidade:</b> ${pool.modality}</p>
        <p><b>Opção Vencedora:</b> ${pool.winnerOption || 'N/A'}</p>
        <p><b>Total Arrecadado:</b> R$ ${audit.totalArrecadado.toFixed(2)}</p>
        <hr/>
        <h2>Lista de Participantes</h2>
        <ul>${participantsList}</ul>
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Relatorio_${pool.name.replace(/\s+/g, '_')}.doc`;
    link.click();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-3">
          <Shield className="w-8 h-8 text-white" />
          <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">Administração Master</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {metrics.map((m, i) => (
          <div key={i} className="bg-[#141417] border border-[#27272A] p-6 rounded-xl flex flex-col justify-between">
            <m.icon className={`w-4 h-4 ${m.color}`} />
            <p className="text-[10px] font-black text-[#FAFAFA]/40 uppercase mt-2">{m.label}</p>
            <p className={`text-xl font-black ${m.color}`}>{m.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 bg-[#141417] p-1 border border-[#27272A] rounded-xl w-fit">
        {[
          { id: 'deposits', label: 'Depósitos' },
          { id: 'withdrawals', label: 'Saques' },
          { id: 'users', label: 'Usuários' },
          { id: 'history', label: 'Histórico' },
          { id: 'config', label: 'Config. PIX' },
          { id: 'messages', label: 'Mensagens' }
        ].map(tab => (
          <button 
            key={tab.id} 
            onClick={() => setActiveTab(tab.id)} 
            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-[#10B981] text-black' : 'text-[#FAFAFA]/40 hover:text-white'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-[#141417] border border-[#27272A] rounded-2xl overflow-hidden min-h-[400px]">
        {activeTab === 'deposits' && (
          <div className="p-8">
            <h3 className="text-lg font-black text-white italic uppercase mb-6">Depósitos Pendentes</h3>
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-[#FAFAFA]/20 uppercase border-b border-[#27272A]">
                  <th className="pb-4">Usuário</th>
                  <th className="pb-4">Valor</th>
                  <th className="pb-4 text-center">Recibo</th>
                  <th className="pb-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]/30">
                {transactions.filter(t => t.type === TransactionType.DEPOSIT && t.status === TransactionStatus.PENDING).map(tx => {
                  const u = users.find(user => user.id === tx.userId);
                  return (
                    <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 font-black text-white text-xs">{u?.name} <br/><span className="text-[9px] text-emerald-500">{u?.whatsapp}</span></td>
                      <td className="py-4 font-black text-[#10B981]">R$ {tx.amount.toFixed(2)}</td>
                      <td className="py-4 text-center"><button onClick={() => setPreviewImage(tx.receiptUrl!)} className="text-[#10B981] text-[10px] font-black uppercase italic hover:underline">Ver Imagem</button></td>
                      <td className="py-4 text-right flex justify-end space-x-2">
                        <button onClick={() => handleActionConfirm(tx.id, TransactionType.DEPOSIT, true)} className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><Check className="w-4 h-4" /></button>
                        <button onClick={() => handleActionConfirm(tx.id, TransactionType.DEPOSIT, false)} className="p-2 bg-red-500/10 text-red-500 rounded-lg"><X className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'withdrawals' && (
          <div className="p-8 text-center animate-in fade-in">
             <h3 className="text-lg font-black text-white italic uppercase mb-6 text-left">Saques Pendentes</h3>
             <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-[#FAFAFA]/20 uppercase border-b border-[#27272A]">
                  <th className="pb-4">Usuário</th>
                  <th className="pb-4">Valor</th>
                  <th className="pb-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]/30">
                {transactions.filter(t => t.type === TransactionType.WITHDRAWAL && t.status === TransactionStatus.PENDING).map(tx => {
                  const u = users.find(user => user.id === tx.userId);
                  return (
                    <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 font-black text-white text-xs">{u?.name} <br/><span className="text-[9px] text-orange-400">{u?.whatsapp}</span></td>
                      <td className="py-4 font-black text-red-500">R$ {tx.amount.toFixed(2)}</td>
                      <td className="py-4 text-right flex justify-end space-x-2">
                        <button onClick={() => handleActionConfirm(tx.id, TransactionType.WITHDRAWAL, true)} className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><Check className="w-4 h-4" /></button>
                        <button onClick={() => handleActionConfirm(tx.id, TransactionType.WITHDRAWAL, false)} className="p-2 bg-red-500/10 text-red-500 rounded-lg"><X className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="p-8">
            <h3 className="text-lg font-black text-white italic uppercase mb-8">Histórico de Bolões Finalizados</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pools.filter(p => p.status === PoolStatus.FINISHED).map(pool => {
                const audit = getPoolAudit(pool.id);
                return (
                  <div key={pool.id} className="p-6 bg-[#0A0A0B] border border-[#27272A] rounded-2xl relative group">
                    <h4 className="font-black text-white uppercase italic text-sm mb-2">{pool.name}</h4>
                    <p className={`text-[9px] font-black uppercase mb-4 ${audit.isRefund ? 'text-orange-400' : 'text-[#10B981]'}`}>
                      {audit.isRefund ? '● EXTORNADO' : '● PAGO'}
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => setSelectedPoolDetail(pool)} className="flex-1 py-2 bg-white/5 text-white rounded-xl text-[10px] font-black uppercase italic">Ver Detalhes</button>
                      <button onClick={() => handleExportToWord(pool)} className="p-2 bg-[#10B981]/10 text-[#10B981] rounded-xl"><FileText className="w-4 h-4" /></button>
                    </div>
                    <button onClick={() => openDeleteConfirm(pool.id)} className="absolute -top-2 -right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-xl z-30">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="p-8">
             <h3 className="text-lg font-black text-white italic uppercase mb-6">Membros Registrados</h3>
             <div className="overflow-x-auto">
               <table className="w-full text-left">
                 <thead>
                   <tr className="text-[10px] font-black text-[#FAFAFA]/20 uppercase border-b border-white/5">
                     <th className="pb-4">Nome</th>
                     <th className="pb-4">S. Jogo</th>
                     <th className="pb-4">S. Saque</th>
                     <th className="pb-4 text-right">Ação</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-white/5">
                   {users.map(u => (
                     <tr key={u.id} className="hover:bg-white/5 transition-colors">
                       <td className="py-4 font-black text-white text-xs">{u.name} <br/><span className="text-[9px] text-white/40">{u.whatsapp}</span></td>
                       <td className="py-4 text-emerald-500 font-bold text-xs">R$ {u.balance.toFixed(2)}</td>
                       <td className="py-4 text-orange-400 font-bold text-xs">R$ {u.withdrawableBalance.toFixed(2)}</td>
                       <td className="py-4 text-right">
                         <button 
                           onClick={() => startEditUser(u)} 
                           className="p-3 bg-white/5 text-white rounded-xl hover:bg-[#10B981] hover:text-black transition-all shadow-lg active:scale-90"
                         >
                           <Edit className="w-4 h-4" />
                         </button>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
          </div>
        )}

        {activeTab === 'config' && (
          <div className="p-10 max-w-2xl mx-auto space-y-10 animate-in fade-in">
             <div className="text-center">
                <h3 className="text-xl font-black text-white uppercase italic">Configuração Financeira PIX</h3>
                <p className="text-[10px] text-white/40 font-bold uppercase mt-1">Configure os dados para recebimento de depósitos</p>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                <div className="space-y-6">
                   <div className="space-y-2">
                     <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">Chave PIX Oficial</label>
                     <input 
                       type="text" 
                       value={pixKey} 
                       onChange={(e) => setPixKey(e.target.value)} 
                       className="w-full bg-[#0A0A0B] border border-[#27272A] rounded-xl px-5 py-3.5 text-[#10B981] font-bold outline-none focus:border-[#10B981]"
                     />
                   </div>
                   <div className="space-y-2">
                     <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">Upload QR Code</label>
                     <div className="relative group">
                        <input type="file" accept="image/*" onChange={handleQrUpload} className="absolute inset-0 opacity-0 cursor-pointer z-20" />
                        <div className="w-full py-6 rounded-xl border-2 border-dashed border-[#27272A] bg-[#0A0A0B] flex flex-col items-center justify-center group-hover:border-[#10B981]/40 transition-all">
                           <Upload className="w-5 h-5 text-white/20 mb-2" />
                           <span className="text-[9px] font-black uppercase text-white/40">Selecionar Imagem</span>
                        </div>
                     </div>
                   </div>
                </div>

                <div className="flex flex-col items-center p-6 bg-[#0A0A0B] border border-[#27272A] rounded-[2.5rem]">
                   {qrCodeUrl ? (
                     <img src={qrCodeUrl} className="w-36 h-36 bg-white p-2 rounded-2xl mb-4 shadow-xl" alt="QR Code" />
                   ) : (
                     <div className="w-36 h-36 bg-[#141417] rounded-2xl mb-4 flex items-center justify-center text-white/5"><QrCode className="w-16 h-16" /></div>
                   )}
                   <p className="text-[10px] text-white/30 font-bold uppercase truncate max-w-full italic">{pixKey}</p>
                </div>
             </div>

             <button 
               onClick={handleSaveConfig}
               className="w-full bg-[#10B981] text-black font-black py-5 rounded-2xl uppercase italic tracking-tighter hover:bg-[#0ea372] transition-all shadow-xl shadow-[#10B981]/10"
             >
               SALVAR ALTERAÇÕES PIX
             </button>
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="p-10 max-w-2xl mx-auto space-y-8 animate-in fade-in">
             <div className="text-center">
                <h3 className="text-xl font-black text-white uppercase italic">Mensagem em Massa</h3>
                <p className="text-[10px] text-white/40 font-bold uppercase mt-1">Disparar notificação para todos os usuários do Bolão App</p>
             </div>

             <form onSubmit={handleBroadcast} className="space-y-6">
                <div className="space-y-2">
                   <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">Conteúdo da Mensagem</label>
                   <textarea 
                     value={broadcastText}
                     onChange={(e) => setBroadcastText(e.target.value)}
                     className="w-full bg-[#0A0A0B] border border-[#27272A] rounded-2xl p-6 text-white font-bold outline-none focus:border-[#10B981] h-40 resize-none italic"
                     placeholder="Escreva aqui a mensagem oficial..."
                     required
                   ></textarea>
                </div>

                {broadcastSuccess && (
                  <div className="p-4 bg-[#10B981]/10 border border-[#10B981]/20 rounded-2xl flex items-center space-x-3 text-[#10B981] animate-in zoom-in duration-300">
                    <Check className="w-5 h-5" />
                    <span className="text-[10px] font-black uppercase">Mensagem disparada com sucesso para todos os perfis!</span>
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full bg-[#10B981] text-black font-black py-5 rounded-2xl uppercase italic tracking-tighter hover:bg-[#0ea372] transition-all flex items-center justify-center space-x-3 shadow-xl shadow-[#10B981]/10"
                >
                  <Send className="w-5 h-5" />
                  <span>DISPARAR MENSAGEM AGORA</span>
                </button>
             </form>
          </div>
        )}
      </div>

      {selectedPoolDetail && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md">
           <div className="bg-[#141417] border border-[#27272A] rounded-[2.5rem] p-10 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-8">
              <div className="flex justify-between items-start">
                 <div>
                    <h4 className="text-3xl font-black italic uppercase text-white tracking-tighter">{selectedPoolDetail.name}</h4>
                    <p className="text-[10px] text-white/30 font-black uppercase mt-1">ID: {selectedPoolDetail.id}</p>
                 </div>
                 <button onClick={() => setSelectedPoolDetail(null)} className="p-2 bg-white/10 rounded-full"><X className="w-6 h-6 text-white" /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="p-4 bg-[#0A0A0B] border border-[#27272A] rounded-2xl">
                    <p className="text-[9px] font-black text-white/30 uppercase mb-1">Total Arrecadado</p>
                    <p className="text-xl font-black text-[#10B981]">R$ {getPoolAudit(selectedPoolDetail.id).totalArrecadado.toFixed(2)}</p>
                 </div>
                 <div className="p-4 bg-[#0A0A0B] border border-[#27272A] rounded-2xl">
                    <p className="text-[9px] font-black text-white/30 uppercase mb-1">Resultado Final</p>
                    <p className="text-xl font-black text-white uppercase italic">{selectedPoolDetail.winnerOption || 'N/A'}</p>
                 </div>
                 <div className="p-4 bg-[#0A0A0B] border border-[#27272A] rounded-2xl">
                    <p className="text-[9px] font-black text-white/30 uppercase mb-1">Status Auditoria</p>
                    <p className={`text-[10px] font-black uppercase ${getPoolAudit(selectedPoolDetail.id).isRefund ? 'text-orange-400' : 'text-[#10B981]'}`}>
                        {getPoolAudit(selectedPoolDetail.id).isRefund ? "EXTORNADO INTEGRAL" : "PAGO AOS GANHADORES"}
                    </p>
                 </div>
              </div>
              <div className="p-6 bg-[#0A0A0B] border border-[#27272A] rounded-2xl">
                 <h5 className="text-[10px] font-black uppercase text-white/40 mb-4 tracking-widest">Apostas Registradas</h5>
                 <div className="space-y-3">
                    {bets.filter(b => b.poolId === selectedPoolDetail.id).map(b => {
                       const u = users.find(user => user.id === b.userId);
                       const isWin = b.optionSelected === selectedPoolDetail.winnerOption;
                       return (
                         <div key={b.id} className="flex justify-between items-center text-xs py-2 border-b border-white/5">
                            <span className="text-white font-bold uppercase">{u?.name}</span>
                            <span className="text-white/30">{b.optionSelected}</span>
                            <span className={isWin ? 'text-[#10B981] font-black' : 'text-red-500 font-bold'}>{isWin ? 'GANHOU' : 'PERDEU'}</span>
                         </div>
                       )
                    })}
                 </div>
              </div>
              <div className="flex gap-4">
                <button onClick={() => handleExportToWord(selectedPoolDetail)} className="flex-1 bg-[#10B981] text-black font-black py-4 rounded-2xl uppercase italic flex items-center justify-center gap-2 hover:bg-[#0ea372]">
                   <FileText className="w-5 h-5" /> BAIXAR RELATÓRIO WORD
                </button>
                <button onClick={() => openDeleteConfirm(selectedPoolDetail.id)} className="flex-1 bg-red-500/10 text-red-500 font-black py-4 rounded-2xl uppercase text-[10px] border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
                   EXCLUIR DEFINITIVAMENTE
                </button>
              </div>
           </div>
        </div>
      )}

      {/* Modal Confirmação Customizada */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-[1000] bg-black/95 flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-[#141417] border border-[#27272A] p-10 rounded-[2.5rem] max-w-md w-full shadow-2xl space-y-6 text-center">
            {confirmModal.variant === 'danger' ? <AlertTriangle className="w-14 h-14 text-red-500 mx-auto" /> : <Info className="w-14 h-14 text-orange-400 mx-auto" />}
            <h4 className="text-xl font-black text-white uppercase italic">{confirmModal.title}</h4>
            <p className="text-sm text-[#FAFAFA]/40 font-bold uppercase leading-relaxed">{confirmModal.message}</p>
            <div className="flex gap-4 pt-4">
              <button onClick={() => setConfirmModal(prev => ({ ...prev, open: false }))} className="flex-1 py-4 bg-[#27272A] text-white font-black rounded-2xl text-xs uppercase italic">{confirmModal.cancelText}</button>
              <button onClick={confirmModal.action} className={`flex-1 py-4 font-black rounded-2xl text-xs uppercase italic ${confirmModal.variant === 'danger' ? 'bg-red-500 text-white' : 'bg-[#10B981] text-black'}`}>{confirmModal.confirmText}</button>
            </div>
          </div>
        </div>
      )}

      {/* Edição de Saldo Usuário - GARANTIA DE Z-INDEX E ACESSIBILIDADE */}
      {editingUser && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/98 animate-in fade-in">
           <div className="bg-[#141417] border border-[#27272A] p-10 rounded-[2.5rem] w-full max-w-md space-y-8 relative shadow-2xl shadow-[#10B981]/10">
              <button onClick={() => setEditingUser(null)} className="absolute top-6 right-6 text-white/20 hover:text-white"><X className="w-6 h-6" /></button>
              <div className="text-center space-y-2">
                <Edit className="w-10 h-10 text-[#10B981] mx-auto mb-2" />
                <h4 className="text-xl font-black uppercase text-white italic">Ajustar Saldo</h4>
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{editingUser.name}</p>
              </div>
              <div className="space-y-5">
                <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase text-emerald-500 ml-1 tracking-widest">Saldo para Jogo (R$)</label>
                    <input type="number" step="0.01" value={editBalance} onChange={(e) => setEditBalance(e.target.value)} className="w-full bg-[#0A0A0B] border border-[#27272A] p-4 rounded-2xl text-white font-bold outline-none focus:border-[#10B981] text-lg" />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase text-orange-400 ml-1 tracking-widest">Saldo para Saque (R$)</label>
                    <input type="number" step="0.01" value={editWithdrawable} onChange={(e) => setEditWithdrawable(e.target.value)} className="w-full bg-[#0A0A0B] border border-[#27272A] p-4 rounded-2xl text-white font-bold outline-none focus:border-orange-500 text-lg" />
                </div>
              </div>
              <div className="flex gap-4 pt-2">
                <button onClick={() => setEditingUser(null)} className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl font-black uppercase text-[10px] italic hover:bg-white/10 text-white">CANCELAR</button>
                <button onClick={handleUpdateBalances} className="flex-1 py-4 bg-[#10B981] text-black rounded-2xl font-black uppercase text-[10px] italic shadow-lg shadow-[#10B981]/20">SALVAR DADOS</button>
              </div>
           </div>
        </div>
      )}

      {/* Preview de Imagem (Comprovantes) */}
      {previewImage && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/98" onClick={() => setPreviewImage(null)}>
           <img src={previewImage} className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border border-white/10" alt="Comprovante" />
           <p className="absolute bottom-10 text-white/30 uppercase font-black text-[10px] tracking-widest">Clique em qualquer lugar para fechar</p>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
