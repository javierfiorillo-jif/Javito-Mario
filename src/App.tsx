import React, { useEffect, useState } from 'react';
import { Gamepad2, Trophy, Sliders, LogOut, Code, AppWindow, Play, UserCircle } from 'lucide-react';
import Auth from './components/Auth';
import RetroGame, { LEVELS } from './components/RetroGame';
import Leaderboard from './components/Leaderboard';
import StatsDashboard from './components/StatsDashboard';
import { getCurrentPlayer, logoutPlayer, saveGameProgress, isSupabaseConfigured } from './lib/supabase';
import { PlayerProfile } from './types';

export default function App() {
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Navigation tabs: 'game' | 'leaderboard' | 'stats'
  const [activeTab, setActiveTab] = useState<'game' | 'leaderboard' | 'stats'>('game');
  
  // Currently playing level state
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Load user session on boot
  useEffect(() => {
    async function bootSession() {
      try {
        const currentUser = await getCurrentPlayer();
        if (currentUser) {
          setPlayer(currentUser);
        }
      } catch (err) {
        console.error('Error al inicializar sesión:', err);
      } finally {
        setLoading(false);
      }
    }
    bootSession();
  }, []);

  const handleAuthSuccess = (newPlayer: PlayerProfile) => {
    setPlayer(newPlayer);
    setActiveTab('game');
    setIsPlaying(false);
  };

  const handleLogout = async () => {
    await logoutPlayer();
    setPlayer(null);
    setIsPlaying(false);
  };

  // Callback when Mario achieves victory or runs out of lives
  const handleGameCompletion = async (
    score: number,
    coins: number,
    timeRemaining: number,
    completed: boolean,
    didDie: boolean = false
  ) => {
    if (!player) return;

    try {
      const { updatedProfile, error } = await saveGameProgress(
        player.id,
        activeLevelId,
        score,
        coins,
        timeRemaining,
        completed,
        didDie
      );

      if (updatedProfile) {
        setPlayer(updatedProfile);
      }
      if (error) {
        console.warn('Advertencia al sincronizar récord en base de datos:', error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Erases metrics
  const handleResetProgress = () => {
    if (!player) return;
    
    // Wipe mock local stores
    const playerProgressKey = 'mario_retro_progress';
    localStorage.removeItem(playerProgressKey);

    const resetPlayer: PlayerProfile = {
      ...player,
      total_score: 0,
      total_coins: 0,
      levels_completed: 0,
      deaths: 0,
    };
    
    // Save to players list local store if mock mode
    if (!isSupabaseConfigured) {
      const pKey = 'mario_retro_players';
      const raw = localStorage.getItem(pKey);
      if (raw) {
        const list: PlayerProfile[] = JSON.parse(raw);
        const idx = list.findIndex(p => p.id === player.id);
        if (idx !== -1) {
          list[idx] = resetPlayer;
          localStorage.setItem(pKey, JSON.stringify(list));
        }
      }
    }

    setPlayer(resetPlayer);
    setIsPlaying(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-white font-mono space-y-3">
        <Gamepad2 className="w-12 h-12 text-red-500 animate-spin" />
        <p className="text-sm uppercase tracking-widest text-zinc-400">Iniciando Consola Retro...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sky-400 text-slate-900 selection:bg-yellow-400 selection:text-slate-950 pb-0 flex flex-col justify-between" id="app-root-frame">
      
      {/* Upper header retro custom banner */}
      <header className="h-20 bg-sky-500 border-b-8 border-slate-900 flex items-center justify-between px-4 sm:px-8 shadow-[0_4px_0_0_rgba(0,0,0,1)] shrink-0 relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-red-500 rounded-xl border-4 border-slate-900 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-wider uppercase drop-shadow-[2px_2px_0px_rgba(0,0,0,1)] leading-none">
              SUPER SUPA BROS
            </h1>
            <p className="text-[9px] text-white/90 uppercase tracking-widest font-black leading-none mt-1 hidden sm:block">Plataforma Cloud en Tiempo Real</p>
          </div>
        </div>

        {player && (
          <div className="flex items-center gap-2 sm:gap-4 font-sans">
            <div className="flex items-center gap-2 bg-slate-900/20 px-3 py-1 rounded-full border-2 border-slate-900 text-[10px] text-white">
              <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse"></div>
              <span className="font-extrabold uppercase tracking-wide hidden md:inline">
                {isSupabaseConfigured ? 'Supabase Sync: Active' : 'Sapa Local Run'}
              </span>
              <span className="font-black text-yellow-300 ml-1">🪙 {player.total_coins}</span>
            </div>

            <div className="flex items-center gap-2 bg-white border-4 border-slate-900 px-3 py-1 rounded-xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] text-slate-900 text-xs font-bold shrink-0">
              <span className="truncate max-w-[80px] uppercase font-black">{player.username}</span>
              <button
                onClick={handleLogout}
                className="ml-1 px-2 py-0.5 bg-red-500 hover:bg-red-400 text-white font-black rounded border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] pointer-events-auto transition-transform active:translate-y-0.5 text-[9px] cursor-pointer"
                title="Cerrar sesión"
                type="button"
              >
                SALIR
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Container screen panel */}
      <main className="max-w-6xl w-full mx-auto px-4 mt-6 flex-grow flex flex-col justify-center">
        {!player ? (
          /* Landing and Authentication component */
          <Auth onAuthSuccess={handleAuthSuccess} />
        ) : (
          /* Logged In Dashboard console */
          <div className="space-y-6">
            
            {/* Nav controls */}
            <div className="flex flex-wrap gap-2 justify-center bg-slate-900 p-2 rounded-2xl border-4 border-slate-900 max-w-md mx-auto shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]" id="app-nav-tabs">
              <button
                onClick={() => { setActiveTab('game'); setIsPlaying(false); }}
                className={`flex-1 py-2 px-3 text-xs font-black tracking-wider text-center rounded-xl uppercase leading-none transition-all inline-flex items-center justify-center gap-1.5 border-2 ${activeTab === 'game' ? 'bg-red-500 text-white border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 border-transparent hover:text-white'}`}
                type="button"
              >
                <Gamepad2 className="w-3.5 h-3.5" /> Jugar
              </button>
              
              <button
                onClick={() => { setActiveTab('leaderboard'); setIsPlaying(false); }}
                className={`flex-1 py-2 px-3 text-xs font-black tracking-wider text-center rounded-xl uppercase leading-none transition-all inline-flex items-center justify-center gap-1.5 border-2 ${activeTab === 'leaderboard' ? 'bg-yellow-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 border-transparent hover:text-white'}`}
                type="button"
              >
                <Trophy className="w-3.5 h-3.5" /> Ranking
              </button>

              <button
                onClick={() => { setActiveTab('stats'); setIsPlaying(false); }}
                className={`flex-1 py-2 px-3 text-xs font-black tracking-wider text-center rounded-xl uppercase leading-none transition-all inline-flex items-center justify-center gap-1.5 border-2 ${activeTab === 'stats' ? 'bg-emerald-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 border-transparent hover:text-white'}`}
                type="button"
              >
                <Sliders className="w-3.5 h-3.5" /> Perfil
              </button>
            </div>

            {/* Tab Views display panels */}
            <div className="flex items-center justify-center w-full min-h-[460px] animate-fade-in" id="active-tab-panel-container">
              {activeTab === 'game' && (
                <div className="w-full flex items-center justify-center">
                  {isPlaying ? (
                    /* The actual browser Platformer Canvas */
                    <RetroGame
                      player={player}
                      levelId={activeLevelId}
                      onFinishLevel={handleGameCompletion}
                      onLevelChange={(id) => setActiveLevelId(id)}
                    />
                  ) : (
                    /* Elegant Mario level selecting board */
                    <div className="w-full max-w-3xl bg-white border-8 border-slate-900 p-6 rounded-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] space-y-6 text-slate-900" id="level-selector-card">
                      <div className="text-center space-y-1">
                        <h2 className="text-2xl font-black tracking-wider uppercase text-slate-900">SELECCIONA TU MUNDO</h2>
                        <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Completa las pantallas para asaltar el castillo del Dragón</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="level-selector-grid">
                        {LEVELS.map((lvl) => {
                          const isUnlocked = lvl.id === 1 || player.levels_completed >= lvl.id - 1;
                          
                          return (
                            <div
                              key={lvl.id}
                              className={`rounded-2xl border-4 p-5 flex flex-col justify-between h-56 transition-all relative overflow-hidden group ${
                                isUnlocked 
                                  ? 'border-slate-900 bg-sky-50 hover:bg-yellow-50 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] cursor-pointer' 
                                  : 'border-slate-300 bg-slate-100 border-dashed cursor-not-allowed opacity-60'
                              }`}
                              onClick={() => isUnlocked && {}} // selection driven via play button below
                              id={`level-card-${lvl.id}`}
                            >
                              <div>
                                <span className="absolute top-2 right-3 text-3xl opacity-20 font-sans font-black select-none text-slate-900">0{lvl.id}</span>
                                <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded font-black block w-fit mb-2 uppercase">Lvl 0{lvl.id}</span>
                                
                                <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase mb-1 leading-tight">{lvl.name}</h3>
                                <p className="text-[11px] text-slate-600 font-bold uppercase">
                                  Dificultad: <span className="font-extrabold text-red-500">{lvl.difficulty}</span>
                                </p>
                              </div>

                              <div className="space-y-3 relative z-10 pt-2">
                                <div className="text-[11px] font-bold text-slate-700 leading-none">
                                  {isUnlocked ? (
                                    <span>Meta: <strong className="text-slate-900 bg-yellow-300 border border-slate-900 px-1.5 py-0.5 rounded">{lvl.requiredScore} PTS</strong></span>
                                  ) : (
                                    <span className="text-red-500 font-extrabold flex items-center gap-1">Bloqueado 🔒</span>
                                  )}
                                </div>

                                {isUnlocked ? (
                                  <button
                                    onClick={() => {
                                      setActiveLevelId(lvl.id);
                                      setIsPlaying(true);
                                    }}
                                    className="w-full py-2 bg-red-500 hover:bg-red-400 text-white text-xs font-black rounded-lg border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 transition-all tracking-widest leading-none shrink-0 uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                                    type="button"
                                  >
                                    <Play className="w-3 h-3 fill-white" /> JUGAR AHORA
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    className="w-full py-2 bg-slate-200 text-slate-400 text-xs font-bold rounded-lg border border-slate-300 tracking-widest leading-none shrink-0 uppercase cursor-not-allowed"
                                    type="button"
                                  >
                                    Bloqueado
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Display helpful key mappings in selector */}
                      <div className="bg-sky-100 border-4 border-slate-900 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 justify-between font-extrabold text-xs text-slate-800 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                        <div className="flex items-center gap-2">
                          <Code className="w-5 h-5 text-slate-900 shrink-0" />
                          <p>Usa las teclas <span className="text-red-600 font-black bg-white px-1.5 py-0.5 border-2 border-slate-900 rounded">◄ ►</span> para moverte, <span className="text-red-600 font-black bg-white px-1.5 py-0.5 border-2 border-slate-900 rounded">▲ o ESPACIO</span> para saltar en PC.</p>
                        </div>
                        <div className="h-4 w-px bg-slate-900 hidden sm:block" />
                        <p className="font-black text-rose-600 uppercase tracking-widest animate-pulse">¡Compatible con controles táctiles!</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'leaderboard' && <Leaderboard />}

              {activeTab === 'stats' && (
                <StatsDashboard
                  player={player}
                  onProfileUpdate={(updated) => setPlayer(updated)}
                  onResetProgress={handleResetProgress}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer Bar */}
      <footer className="bg-slate-950 border-t-8 border-slate-900 flex flex-col md:flex-row items-center justify-between px-6 py-4 shrink-0 text-white text-[10px] font-mono mt-12 gap-2" id="app-footer-brand">
        <div className="flex flex-wrap gap-4 items-center justify-center md:justify-start">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse"></div>
            <span className="uppercase font-bold tracking-widest text-slate-350">PROD DATABASES ACTIVE</span>
          </div>
          <span className="text-slate-650 hidden md:inline">|</span>
          <span className="uppercase font-bold text-yellow-300">Impulsado por Supabase Realtime</span>
        </div>
        <div className="flex gap-4 items-center justify-center">
          <span className="text-slate-400 uppercase font-black">Arcadia Console • Edition v2.4.0</span>
          <span className="text-slate-750 hidden sm:inline">•</span>
          <span className="text-slate-400 hidden sm:inline">Construido con React, Canvas API & Web Sound Synthesizer</span>
        </div>
      </footer>
    </div>
  );
}
