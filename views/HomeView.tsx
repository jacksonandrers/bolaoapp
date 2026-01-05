
import React, { useState, useMemo } from 'react';
import { db } from '../db';
import { Pool, PoolStatus, UserMessage } from '../types';
import PoolCard from '../components/PoolCard';
import { PlusCircle, TrendingUp, Trophy, ArrowUpRight, Wallet, Landmark, AlertCircle, Phone, Bell, X, MailOpen, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';

interface HomeViewProps {
  onPoolClick: (pool: Pool) => void;
  onNavigate: (tab: string) => void;
}

const HomeView: React.FC<HomeViewProps> = ({ onPoolClick, onNavigate }) => {
  const [activeFilter, setActiveFilter] = useState<PoolStatus>(PoolStatus.OPEN);
  const [showNotifications, setShowNotifications] = useState(false);
  const user = db.getCurrentUser();
  
  const isProfileIncomplete = !user?.whatsapp || user?.whatsapp === '(00) 00000-0000';

  const pools = useMemo(() => db.getPools(), [activeFilter]);
  const messages = user?.messages || [];
  const unreadCount = messages.filter(m => !m.read).length;

  const openPools = pools.filter(p => p.status === PoolStatus.OPEN);
  const awaitingPools = pools.filter(p => p.status === PoolStatus.AWAITING_RESULT);
  
  const filteredPools = activeFilter === PoolStatus.OPEN ? openPools : awaitingPools;

  const handleReadMessage = (messageId: string) => {
    if (user) {
      db.markMessageAsRead(user.id, messageId);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header Minimalista - Apenas Sininho */}
      <div className="flex items-center justify-end">
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-3 bg-[#141417] border border-[#27272A] rounded-2xl text-[#FAFAFA]/40 hover:text-[#10B981] transition-all relative shadow-lg"
          >
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-6 h-6 bg-[#10B981] text-black text-[11px] font-black rounded-full flex items-center justify-center border-2 border-[#0A0A0B] animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-4 w-[450px] max-w-[90vw] bg-[#141417] border border-[#27272A] rounded-[2.5rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.6)] z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="p-7 border-b border-[#27272A] flex items-center justify-between bg-[#1A1A1E]">
                <div className="flex items-center space-x-3">
                  <MessageSquare className="w-5 h-5 text-[#10B981]" />
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white">Mensagens da Empresa</h4>
                </div>
                <button onClick={() => setShowNotifications(false)} className="text-white/20 hover:text-white transition-colors p-2"><X className="w-5 h-5" /></button>
              </div>
              <div className="max-h-[500px] overflow-y-auto p-6 space-y-4 custom-scrollbar bg-[#0D0D0F]">
                {messages.length > 0 ? messages.map(msg => (
                  <div 
                    key={msg.id} 
                    onClick={() => handleReadMessage(msg.id)}
                    className="p-6 bg-[#141417] border border-[#27272A] rounded-[2rem] cursor-pointer hover:border-[#10B981]/60 transition-all group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#10B981]"></div>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-black text-[#10B981] uppercase tracking-widest">{format(msg.timestamp, "dd 'de' MMMM • HH:mm")}</span>
                      {!msg.read && <span className="w-3 h-3 bg-[#10B981] rounded-full animate-pulse shadow-[0_0_10px_#10B981]"></span>}
                    </div>
                    <p className="text-sm text-white/90 font-bold leading-relaxed italic">"{msg.text}"</p>
                    <div className="mt-5 flex justify-end items-center space-x-2 text-[10px] font-black uppercase text-[#10B981]/50 group-hover:text-[#10B981] transition-all">
                      <MailOpen className="w-4 h-4" />
                      <span>Toque para marcar como lida e remover</span>
                    </div>
                  </div>
                )) : (
                  <div className="py-20 text-center opacity-10">
                    <Bell className="w-16 h-16 mx-auto mb-4" />
                    <p className="text-xs font-black uppercase tracking-[0.3em] italic">Caixa de entrada vazia</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Banner Trava de Perfil */}
      {isProfileIncomplete && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-[2rem] p-6 flex flex-col md:flex-row items-center justify-between gap-6 animate-pulse">
           <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center text-orange-500">
                <Phone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase italic">FUNÇÕES BLOQUEADAS</h3>
                <p className="text-[10px] text-orange-500 font-bold uppercase tracking-widest">Complete seu perfil com WhatsApp para começar a apostar.</p>
              </div>
           </div>
           <button 
             onClick={() => onNavigate('profile')}
             className="bg-orange-500 text-black font-black px-6 py-2.5 rounded-xl text-[10px] uppercase italic tracking-widest hover:bg-orange-600 transition-all"
           >
             COMPLETAR AGORA
           </button>
        </div>
      )}

      {/* Hero Banner Minimalista */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#10B981]/15 via-[#141417] to-[#0A0A0B] border border-[#27272A] rounded-[3rem] p-8 md:p-14 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-tight italic uppercase">
              Seja bem <span className="text-[#10B981]">vindo</span>
            </h1>
            <p className="text-[#FAFAFA]/40 text-sm font-medium mb-10 max-w-sm mx-auto md:mx-0 uppercase tracking-widest">
              A maior plataforma de bolões do Brasil. Aqui sua diversão é levada a sério.
            </p>
            <div className="flex flex-wrap gap-4 justify-center md:justify-start">
              <button 
                onClick={() => !isProfileIncomplete && onNavigate('create-pool')}
                className={`font-black px-8 py-4 rounded-2xl text-xs transition-all uppercase italic tracking-widest shadow-lg ${isProfileIncomplete ? 'bg-white/5 text-white/20 cursor-not-allowed border border-white/5' : 'bg-[#10B981] hover:bg-[#0ea372] text-black shadow-[#10B981]/10'}`}
                disabled={isProfileIncomplete}
              >
                Criar Bolão
              </button>
              <button 
                onClick={() => onNavigate('balance')}
                className="bg-white/5 hover:bg-white/10 text-white font-black px-8 py-4 rounded-2xl text-xs transition-all border border-white/10 uppercase italic tracking-widest"
              >
                Gerenciar Saldo
              </button>
            </div>
          </div>
          
          <div className="relative group shrink-0">
             <div className="absolute inset-0 bg-[#10B981]/20 blur-[60px] rounded-full group-hover:bg-[#10B981]/30 transition-all duration-700 animate-pulse"></div>
             <img 
               src="https://raw.githubusercontent.com/stackblitz/stackblitz-images/main/bolao-app-logo.png" 
               alt="Bolão App Hero" 
               className="w-40 h-40 md:w-56 md:h-56 object-cover rounded-[3rem] shadow-2xl relative z-10 transition-transform duration-500 group-hover:scale-105"
               onError={(e) => {
                 e.currentTarget.src = "https://cdn-icons-png.flaticon.com/512/53/53283.png";
               }}
             />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#141417] border border-[#27272A] p-6 rounded-2xl group hover:border-[#10B981]/30 transition-all">
          <div className="flex items-center space-x-2 mb-2">
            <Wallet className="w-4 h-4 text-[#10B981]" />
            <p className="text-[9px] font-black text-[#FAFAFA]/30 uppercase tracking-[0.2em]">Saldo para Jogo</p>
          </div>
          <p className="text-2xl font-black text-white tracking-tighter">R$ {user?.balance.toFixed(2)}</p>
        </div>

        <div className="bg-[#141417] border border-[#27272A] p-6 rounded-2xl group hover:border-orange-500/30 transition-all">
          <div className="flex items-center space-x-2 mb-2">
            <Landmark className="w-4 h-4 text-orange-400" />
            <p className="text-[9px] font-black text-[#FAFAFA]/30 uppercase tracking-[0.2em]">Saldo para Saque</p>
          </div>
          <p className="text-2xl font-black text-white tracking-tighter">R$ {user?.withdrawableBalance.toFixed(2)}</p>
        </div>

        <div className="bg-[#141417] border border-[#27272A] p-6 rounded-2xl flex flex-col justify-center">
          <p className="text-[9px] font-black text-[#FAFAFA]/30 uppercase tracking-[0.2em] mb-1">Bolões Abertos</p>
          <p className="text-xl font-black text-[#10B981] tracking-tighter">{openPools.length}</p>
        </div>

        <div className="bg-[#141417] border border-[#27272A] p-6 rounded-2xl flex flex-col justify-center">
          <p className="text-[9px] font-black text-[#FAFAFA]/30 uppercase tracking-[0.2em] mb-1">Aguardando Resultado</p>
          <p className="text-xl font-black text-orange-400 tracking-tighter">{awaitingPools.length}</p>
        </div>
      </div>

      {/* Content Header */}
      <div className="flex items-center justify-between pt-4 border-t border-[#27272A]">
        <h2 className="text-xl font-black italic tracking-tighter text-white uppercase">Lista de Eventos</h2>
        <div className="flex gap-1 p-1 bg-[#141417] border border-[#27272A] rounded-xl">
          <button onClick={() => setActiveFilter(PoolStatus.OPEN)} className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${activeFilter === PoolStatus.OPEN ? 'bg-[#10B981] text-black' : 'text-[#FAFAFA]/40'}`}>ABERTOS</button>
          <button onClick={() => setActiveFilter(PoolStatus.AWAITING_RESULT)} className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${activeFilter === PoolStatus.AWAITING_RESULT ? 'bg-[#10B981] text-black' : 'text-[#FAFAFA]/40'}`}>AGUARDANDO</button>
        </div>
      </div>

      {filteredPools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPools.map(pool => (
            <PoolCard key={pool.id} pool={pool} onClick={onPoolClick} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-[#141417]/30 border-2 border-dashed border-[#27272A] rounded-3xl">
          <p className="text-[#FAFAFA]/10 font-black italic uppercase tracking-widest">Nenhum evento ativo no momento</p>
        </div>
      )}
    </div>
  );
};

export default HomeView;
