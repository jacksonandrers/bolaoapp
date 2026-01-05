
import React, { useState, useMemo } from 'react';
import { db } from '../db';
import { Pool, PoolStatus, User } from '../types';
import PoolCard from '../components/PoolCard';
import { Trophy, UserCircle, Trash2, AlertTriangle, Eye, Archive, ArrowLeft } from 'lucide-react';

interface MyBetsProps {
  onPoolClick: (pool: Pool) => void;
}

const MyBets: React.FC<MyBetsProps> = ({ onPoolClick }) => {
  const [activeSubTab, setActiveSubTab] = useState<'bets' | 'created'>('bets');
  const [showArchived, setShowArchived] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const [hideConfirm, setHideConfirm] = useState<{
    open: boolean;
    poolId: string | null;
  }>({
    open: false,
    poolId: null
  });
  
  const user = db.getCurrentUser();
  const pools = useMemo(() => db.getPools(), [refresh]);
  const hiddenPoolIds = user?.hiddenPoolIds || [];

  const userBets = db.getBets().filter(b => b.userId === user?.id);
  const poolsUserBetInIds = Array.from(new Set(userBets.map(b => b.poolId)));
  
  // Lógica de Filtro Principal
  const poolsUserBetIn = pools.filter(p => poolsUserBetInIds.includes(p.id));
  const myCreatedPools = pools.filter(p => p.creatorId === user?.id);

  // Filtragem conforme exibição (Arquivados vs Ativos)
  const currentPools = useMemo(() => {
    const list = activeSubTab === 'bets' ? poolsUserBetIn : myCreatedPools;
    if (showArchived) {
      return list.filter(p => hiddenPoolIds.includes(p.id));
    }
    return list.filter(p => !hiddenPoolIds.includes(p.id));
  }, [activeSubTab, showArchived, poolsUserBetIn, myCreatedPools, hiddenPoolIds]);

  const handleHideAction = (poolId: string) => {
    setHideConfirm({ open: true, poolId });
  };

  const confirmHide = () => {
    if (user && hideConfirm.poolId) {
      db.hidePoolForUser(user.id, hideConfirm.poolId);
      setRefresh(prev => prev + 1);
      window.dispatchEvent(new Event('storage'));
      setHideConfirm({ open: false, poolId: null });
    }
  };

  const handleUnhide = (poolId: string) => {
    if (user) {
      db.unhidePoolForUser(user.id, poolId);
      setRefresh(prev => prev + 1);
      window.dispatchEvent(new Event('storage'));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-black text-white tracking-tighter italic uppercase">Meus Bolões</h2>
        <button 
          onClick={() => setShowArchived(!showArchived)}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all border ${showArchived ? 'bg-orange-500 text-black border-orange-500' : 'bg-white/5 text-white/40 border-white/10 hover:text-white'}`}
        >
          {showArchived ? <ArrowLeft className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
          <span>{showArchived ? 'Voltar para Ativos' : 'Ver Arquivados'}</span>
        </button>
      </div>

      <div className="flex space-x-2">
        <button 
          onClick={() => setActiveSubTab('bets')}
          className={`flex items-center px-5 py-2.5 rounded-xl text-xs font-black transition-all border ${activeSubTab === 'bets' ? 'bg-[#10B981] text-black border-[#10B981] shadow-lg' : 'bg-transparent text-[#FAFAFA]/40 border-[#27272A]'}`}
        >
          <Trophy className="w-4 h-4 mr-2" />
          Minhas Apostas ({poolsUserBetIn.length})
        </button>
        <button 
          onClick={() => setActiveSubTab('created')}
          className={`flex items-center px-5 py-2.5 rounded-xl text-xs font-black transition-all border ${activeSubTab === 'created' ? 'bg-[#10B981] text-black border-[#10B981] shadow-lg' : 'bg-transparent text-[#FAFAFA]/40 border-[#27272A]'}`}
        >
          <UserCircle className="w-4 h-4 mr-2" />
          Criados por Mim ({myCreatedPools.length})
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {currentPools.map(pool => (
          <div key={pool.id} className="relative group">
            {pool.status === PoolStatus.FINISHED && !showArchived && (
              <button 
                onClick={(e) => { e.stopPropagation(); handleHideAction(pool.id); }}
                className="absolute top-4 right-4 z-20 p-2 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-xl"
                title="Ocultar da minha lista"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            {showArchived && (
               <button 
                onClick={(e) => { e.stopPropagation(); handleUnhide(pool.id); }}
                className="absolute top-4 right-4 z-20 p-2 bg-[#10B981] text-black rounded-lg transition-all shadow-xl hover:scale-110"
                title="Restaurar para lista principal"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
            <PoolCard pool={pool} onClick={onPoolClick} />
          </div>
        ))}

        {currentPools.length === 0 && (
          <div className="col-span-full py-24 bg-[#141417]/30 border-2 border-dashed border-white/5 rounded-[3rem] flex flex-col items-center justify-center opacity-20">
            <Archive className="w-16 h-16 mb-4" />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] italic">Nenhum bolão {showArchived ? 'arquivado' : 'ativo'} encontrado</p>
          </div>
        )}
      </div>

      {hideConfirm.open && (
        <div className="fixed inset-0 z-[1000] bg-black/95 flex items-center justify-center p-6">
          <div className="bg-[#141417] border border-[#27272A] p-10 rounded-[2.5rem] max-w-sm w-full shadow-2xl space-y-6 text-center">
            <AlertTriangle className="w-14 h-14 text-orange-400 mx-auto" />
            <h4 className="text-xl font-black text-white uppercase italic">Arquivar Bolão?</h4>
            <p className="text-[10px] text-[#FAFAFA]/40 font-bold uppercase tracking-widest leading-relaxed">Deseja ocultar este bolão finalizado? Você poderá encontrá-lo na seção de "Arquivados" a qualquer momento.</p>
            <div className="flex gap-4">
              <button onClick={() => setHideConfirm({ open: false, poolId: null })} className="flex-1 py-4 bg-[#27272A] text-white font-black rounded-2xl text-xs uppercase italic">Não</button>
              <button onClick={confirmHide} className="flex-1 py-4 bg-[#10B981] text-black font-black rounded-2xl text-xs uppercase italic">Sim, Arquivar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBets;
