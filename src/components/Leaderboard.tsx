import React, { useEffect, useState } from 'react';
import { Trophy, Star, Shield, RefreshCw, Flame, User, Sparkles } from 'lucide-react';
import { getLeaderboard, isSupabaseConfigured, supabase } from '../lib/supabase';
import { LeaderboardEntry } from '../types';

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [liveLog, setLiveLog] = useState<string | null>(null);

  // Core Load logic
  const loadRatings = async () => {
    setLoading(true);
    try {
      const list = await getLeaderboard();
      setEntries(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRatings();

    // 1. If Supabase is connected, listen to live modifications in the Database
    let activeChannel: any = null;
    if (isSupabaseConfigured && supabase) {
      try {
        activeChannel = supabase
          .channel('schema-db-changes')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'retro_players' },
            (payload) => {
              // Reload scoring entries
              loadRatings();
              
              // Broadcast custom neat notification
              if (payload.eventType === 'INSERT') {
                triggerLiveAlert(`🆕 ¡Nuevo jugador "${payload.new.username}" entró al servidor!`);
              } else if (payload.eventType === 'UPDATE') {
                const oldVal = payload.old as any;
                const newVal = payload.new as any;
                if (newVal && newVal.total_score > (oldVal?.total_score || 0)) {
                  triggerLiveAlert(`⚡ ¡"${newVal.username}" subió a ${newVal.total_score} PTS!`);
                }
              }
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              setRealtimeConnected(true);
            }
          });
      } catch (err) {
        console.error('Error al suscribir canal en tiempo real:', err);
      }
    } else {
      // 2. Local fallback - Simulate real-time server announcements to feel interactive
      const interval = setInterval(() => {
        const bots = ['LuigiRetro', 'PeachGamer', 'Bowser64', 'ToadStool'];
        const randomBot = bots[Math.floor(Math.random() * bots.length)];
        const bonusScore = Math.floor(Math.random() * 400) + 100;
        
        setEntries(prev => {
          const updated = prev.map(item => {
            if (item.username === randomBot) {
              const nextScore = item.total_score + bonusScore;
              triggerLiveAlert(`⚡ [LÍNEA] ¡${randomBot} completó una pantalla y sumó +${bonusScore} PTS!`);
              return { ...item, total_score: nextScore, total_coins: item.total_coins + Math.floor(bonusScore / 10) };
            }
            return item;
          });
          return updated.sort((a, b) => b.total_score - a.total_score);
        });

      }, 25000); // announcements every 25s

      return () => clearInterval(interval);
    }

    return () => {
      if (activeChannel && supabase) {
        supabase.removeChannel(activeChannel);
      }
    };
  }, []);

  const triggerLiveAlert = (message: string) => {
    setLiveLog(message);
    setTimeout(() => {
      setLiveLog(null);
    }, 4500);
  };

  const getRankBadgeProps = (index: number) => {
    switch (index) {
      case 0:
        return { style: 'bg-yellow-400 border-slate-900 text-slate-950 text-base shadow-[2px_2px_0px_rgba(0,0,0,1)] font-black', icon: <Trophy className="w-4 h-4 text-slate-950 font-black" /> };
      case 1:
        return { style: 'bg-slate-200 border-slate-900 text-slate-950 text-sm shadow-[2px_2px_0px_rgba(0,0,0,1)] font-black', icon: <Star className="w-3.5 h-3.5 text-slate-900" /> };
      case 2:
        return { style: 'bg-orange-300 border-slate-900 text-slate-950 text-sm shadow-[2px_2px_0px_rgba(0,0,0,1)] font-bold', icon: <Shield className="w-3.5 h-3.5 text-slate-900" /> };
      default:
        return { style: 'bg-slate-100 border-slate-900 text-slate-800 text-xs shadow-[1px_1px_0px_rgba(0,0,0,1)] font-semibold', icon: null };
    }
  };

  const getAvatarSymbol = (url: string) => {
    switch (url) {
      case 'mario': return '🔴';
      case 'luigi': return '🟢';
      case 'peach': return '🌸';
      case 'bowser': return '🐢';
      case 'toad': return '🍄';
      default: return '👾';
    }
  };

  return (
    <div className="w-full bg-white border-8 border-slate-900 p-6 rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative font-sans text-slate-900" id="leaderboard-card-wrapper">
      {/* Realtime flashing alerts banner */}
      {liveLog && (
        <div className="absolute top-4 left-4 right-4 bg-yellow-400 border-4 border-slate-900 text-slate-950 py-2 px-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-2 text-xs font-black font-mono tracking-wide animate-bounce z-30" id="live-alert-toast">
          <Sparkles className="w-4 h-4 shrink-0 text-slate-950" />
          <span>{liveLog}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 border-b-4 border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-yellow-400 border-4 border-slate-900 shadow-[3px_3px_0px_rgba(0,0,0,1)] flex items-center justify-center rounded-2xl shrink-0">
            <Trophy className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-wider text-slate-900 leading-none uppercase">CUADRO DE HONOR</h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold mt-1">Sincronización global en vivo</p>
          </div>
        </div>

        <div className="flex gap-2 items-center">
          <div className="inline-flex items-center gap-2 bg-slate-100 border-2 border-slate-900 py-1.5 px-3 rounded-xl">
            <span className={`h-3 w-3 rounded-full border border-slate-900 ${isSupabaseConfigured ? 'bg-green-400' : 'bg-yellow-400'} animate-pulse`} />
            <span className="text-[10px] text-slate-800 tracking-wide font-mono font-black uppercase">
              {isSupabaseConfigured ? 'WS CANAL ACTIVO' : 'LOCAL CACHÉ'}
            </span>
          </div>
          <button
            onClick={loadRatings}
            className="p-2 bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 text-slate-950 hover:text-red-500 rounded-xl transition-all cursor-pointer shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[0px_0px_5px_rgba(0,0,0,1)] font-bold mb-0.5"
            title="Recargar Marcador"
            type="button"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-2 text-slate-400" id="leaderboard-loading">
          <RefreshCw className="w-8 h-8 animate-spin text-slate-900" />
          <p className="text-xs tracking-widest font-mono font-black uppercase text-slate-950">Descargando puntuaciones...</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-12 text-slate-500 text-xs font-mono font-bold uppercase" id="leaderboard-empty">
          No hay récords registrados todavía para esta temporada.
        </div>
      ) : (
        <div className="space-y-4" id="leaderboard-tbody">
          {entries.map((entry, idx) => {
            const badge = getRankBadgeProps(idx);
            
            return (
              <div
                key={`${entry.username}-${idx}`}
                className={`flex items-center justify-between p-3.5 rounded-2xl border-4 border-slate-900 transition-all hover:translate-y-[-2px] ${entry.is_online ? 'bg-amber-100 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]' : 'bg-slate-50 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]'}`}
                id={`leaderboard-row-${idx}`}
              >
                {/* Placement Rank and User info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`h-8 w-8 rounded-lg border-2 flex items-center justify-center font-bold font-mono ${badge.style}`}>
                    {badge.icon ? badge.icon : idx + 1}
                  </div>

                  <span className="text-xl leading-none select-none">{getAvatarSymbol(entry.avatar_url)}</span>
                  
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <p className="font-black text-sm text-slate-950 tracking-wide font-mono truncate uppercase">{entry.username}</p>
                      {entry.is_online && (
                        <span className="text-[9px] bg-red-500 text-white font-black px-1.5 py-0.5 rounded border-2 border-slate-900 uppercase tracking-wider font-mono">TÚ</span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 tracking-widest font-black uppercase">
                      🏅 {entry.levels_completed} {entry.levels_completed === 1 ? 'NIVEL' : 'NIVELES'} SUPERADOS
                    </p>
                  </div>
                </div>

                {/* Score stats */}
                <div className="text-right shrink-0">
                  <p className="text-sm font-black text-slate-950 tracking-wider font-mono">
                    {entry.total_score.toLocaleString()} <span className="text-[10px] font-black text-slate-700">PTS</span>
                  </p>
                  <p className="text-[10px] text-slate-650 font-mono font-bold tracking-wide">
                    🪙 {entry.total_coins} monedas
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decorative prompt */}
      <p className="text-[10px] text-slate-500 text-center font-mono font-bold mt-6 uppercase tracking-wider">
        Supera los objetivos de nivel para posicionar tu nombre en la cima
      </p>
    </div>
  );
}
