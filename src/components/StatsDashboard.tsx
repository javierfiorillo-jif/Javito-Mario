import React, { useState, useEffect } from 'react';
import { Sliders, User, Skull, Coins, Flame, RotateCcw, Check, Sparkles, AlertTriangle, Play, LayoutGrid } from 'lucide-react';
import { getPlayerProgress, saveGameProgress, isSupabaseConfigured, supabase } from '../lib/supabase';
import { PlayerProfile, LevelProgress } from '../types';

interface StatsDashboardProps {
  player: PlayerProfile;
  onProfileUpdate: (updated: PlayerProfile) => void;
  onResetProgress: () => void;
}

const AVATARS = [
  { id: 'mario', name: 'Mario', symbol: '🔴', spec: 'Salto Equilibrado' },
  { id: 'luigi', name: 'Luigi', symbol: '🟢', spec: 'Salto Flotante' },
  { id: 'peach', name: 'Peach', symbol: '🌸', spec: 'Planeador Suave' },
  { id: 'bowser', name: 'Bowser', symbol: '🐢', spec: 'Fuerza Bruta' },
  { id: 'toad', name: 'Toad', symbol: '🍄', spec: 'Velocidad Extra' },
];

export default function StatsDashboard({ player, onProfileUpdate, onResetProgress }: StatsDashboardProps) {
  const [levelStates, setLevelStates] = useState<LevelProgress[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(player.username.replace(' 🍄', ''));
  const [selectedAvatar, setSelectedAvatar] = useState(player.avatar_url);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  useEffect(() => {
    loadLevelProgress();
  }, [player]);

  const loadLevelProgress = async () => {
    try {
      const stats = await getPlayerProgress(player.id);
      setLevelStates(stats);
    } catch (err) {
      console.error('Error al bajar estadísticas:', err);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    const cleanName = newName.trim();
    if (cleanName.length < 3) {
      setMessage({ text: 'El nombre debe tener al menos 3 caracteres.', type: 'error' });
      setSaving(false);
      return;
    }

    const finalName = player.is_guest ? `${cleanName} 🍄` : cleanName;

    if (isSupabaseConfigured && supabase && !player.is_guest) {
      try {
        const { data, error } = await supabase
          .from('retro_players')
          .update({
            username: finalName,
            avatar_url: selectedAvatar,
            last_active: new Date().toISOString()
          })
          .eq('id', player.id)
          .select()
          .single();

        if (error) throw error;
        onProfileUpdate(data as PlayerProfile);
        setEditingName(false);
        setMessage({ text: '¡Perfil de juego sincronizado en Supabase! ✨', type: 'success' });
      } catch (err: any) {
        setMessage({ text: err.message || 'No se pudo actualizar en Supabase', type: 'error' });
      } finally {
        setSaving(false);
      }
    } else {
      // Local or Guest Fallback
      const localPlayersStr = localStorage.getItem('mario_retro_players');
      if (localPlayersStr) {
        const localPlayers: PlayerProfile[] = JSON.parse(localPlayersStr);
        const index = localPlayers.findIndex(p => p.id === player.id);
        
        if (index !== -1) {
          localPlayers[index].username = finalName;
          localPlayers[index].avatar_url = selectedAvatar;
          localPlayers[index].last_active = new Date().toISOString();
          localStorage.setItem('mario_retro_players', JSON.stringify(localPlayers));
        }
      }

      onProfileUpdate({
        ...player,
        username: finalName,
        avatar_url: selectedAvatar,
        last_active: new Date().toISOString()
      });
      setEditingName(false);
      setMessage({ text: '¡Perfil actualizado localmente! ✨', type: 'success' });
      setSaving(false);
    }
  };

  const handleLevelScoresReset = async () => {
    setShowConfirmReset(false);
    setMessage(null);
    onResetProgress();
    setMessage({ text: '¡Estadísticas reiniciadas con éxito! Comienza tu aventura de nuevo.', type: 'success' });
    setLevelStates([]);
  };

  // Compute calculated ratios
  const clearPercent = player.games_played > 0 
    ? Math.round((player.levels_completed / player.games_played) * 100) 
    : 0;

  // Custom retro SVG score columns
  const getChartScoreValue = (lvlId: number) => {
    const lProg = levelStates.find(p => p.level_id === lvlId);
    return lProg ? lProg.high_score : 0;
  };

  const scoreL1 = getChartScoreValue(1);
  const scoreL2 = getChartScoreValue(2);
  const scoreL3 = getChartScoreValue(3);
  const maxScorePossible = Math.max(scoreL1, scoreL2, scoreL3, 2000);

  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 font-sans text-slate-950" id="stats-dashboard-card">
      
      {/* Left Column: Profile settings panel */}
      <div className="bg-white border-8 border-slate-900 rounded-3xl p-5 flex flex-col justify-between shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <div>
          <div className="flex items-center gap-2 mb-5 pb-3 border-b-4 border-slate-900">
            <Sliders className="w-5 h-5 text-slate-900" />
            <h3 className="text-sm font-black tracking-wider uppercase">GESTIÓN DE JUGADOR</h3>
          </div>

          {message && (
            <div className={`p-3 rounded-xl text-xs leading-relaxed mb-4 font-mono font-black border-4 border-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            
            {/* Username rename field */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-800 tracking-widest font-black uppercase block font-mono">ALIAS DE COMBATE</label>
              {editingName ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={15}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 bg-slate-50 border-4 border-slate-900 rounded-xl px-2.5 py-1 text-sm font-bold font-mono focus:border-red-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="p-1 px-2.5 bg-green-400 border-4 border-slate-900 text-slate-950 rounded-xl text-xs font-black shadow-[2px_2px_0px_rgba(0,0,0,1)] cursor-pointer"
                    title="Guardar nombre"
                    onClick={handleUpdateProfile}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border-4 border-slate-900">
                  <span className="font-extrabold text-sm text-slate-950 font-mono tracking-wider truncate uppercase">{player.username}</span>
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="text-xs text-red-650 hover:text-red-500 font-black underline font-mono cursor-pointer"
                  >
                    Cambiar
                  </button>
                </div>
              )}
            </div>

            {/* Avatar character switch */}
            <div className="space-y-2">
              <label className="text-[10px] text-slate-800 tracking-widest font-black uppercase block font-mono">SELECCIÓN DE CAMPEÓN</label>
              <div className="grid grid-cols-2 gap-1.5">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setSelectedAvatar(av.id)}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border-2 transition-all text-xs cursor-pointer ${selectedAvatar === av.id ? 'bg-red-400 border-slate-900 text-slate-950 font-black shadow-[2px_2px_0px_rgba(0,0,0,1)] scale-102' : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-950 hover:bg-slate-100'}`}
                  >
                    <span className="text-base">{av.symbol}</span>
                    <div className="min-w-0 font-mono text-[10px]">
                      <p className="truncate uppercase font-black leading-none">{av.name}</p>
                      <p className="text-[8px] text-slate-500 truncate mt-0.5 font-bold">{av.spec}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || (selectedAvatar === player.avatar_url && newName.trim() === player.username.replace(' 🍄', ''))}
              className="w-full py-2.5 bg-red-500 hover:bg-red-400 text-white border-4 border-slate-900 text-xs font-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_rgba(0,0,0,1)] transition-all cursor-pointer leading-none shrink-0 uppercase tracking-widest"
            >
              {saving ? 'Guardando...' : 'Guardar Cambios 📝'}
            </button>
          </form>
        </div>

        {/* Hazard diagnostics options */}
        <div className="pt-6 border-t border-slate-100 mt-6">
          <p className="text-[10px] text-slate-500 tracking-wider font-mono mb-2 uppercase">HERRAMIENTAS DE DESARROLLO</p>
          
          {showConfirmReset ? (
            <div className="bg-red-50 p-3 rounded-2xl border-4 border-slate-900 space-y-2 animate-fade-in text-[11px] font-mono select-none shadow-[3px_3px_0px_rgba(0,0,0,1)] text-slate-900 font-bold">
              <div className="flex gap-1 text-red-700">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span className="font-extrabold">¿CONFIRMAS REINICIAR?</span>
              </div>
              <p className="text-slate-650 font-semibold">Esta acción borrará todas tus puntuaciones y niveles de forma permanente.</p>
              <div className="flex gap-1.5 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfirmReset(false)}
                  className="bg-white border-2 border-slate-900 hover:bg-slate-100 text-slate-900 px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleLevelScoresReset}
                  className="bg-red-500 border-2 border-slate-900 hover:bg-red-400 text-white px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                >
                  Confirmar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirmReset(true)}
              className="w-full py-2.5 bg-slate-50 border-4 border-slate-900 text-slate-500 hover:text-red-500 rounded-xl text-xs font-mono font-black tracking-wider transition-all uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[3px_3px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_rgba(0,0,0,1)]"
              type="button"
            >
              <RotateCcw className="w-3.5 h-3.5" /> REINICIAR TODAS LAS PROGRESIONES
            </button>
          )}
        </div>
      </div>

      {/* Middle/Right Columns: Statistics Gauges & Custom Levels Charts */}
      <div className="md:col-span-2 bg-white border-8 border-slate-900 rounded-3xl p-6 flex flex-col justify-between shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <div>
          <div className="flex items-center gap-2 mb-6 pb-3 border-b-4 border-slate-900">
            <LayoutGrid className="w-5 h-5 text-slate-900" />
            <h3 className="text-sm font-black tracking-wider uppercase">HISTORIAL DE CAMPAÑA</h3>
          </div>

          {/* Quick grid statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-50 border-4 border-slate-900 p-3.5 rounded-2xl text-center shadow-[3px_3px_0px_rgba(0,0,0,1)] font-black">
              <p className="text-[10px] text-slate-500 tracking-widest uppercase font-mono mb-1">PARTIDAS</p>
              <p className="text-xl font-black font-mono text-slate-900">{player.games_played}</p>
            </div>
            
            <div className="bg-slate-50 border-4 border-slate-900 p-3.5 rounded-2xl text-center shadow-[3px_3px_0px_rgba(0,0,0,1)] font-black">
              <p className="text-[10px] text-slate-500 tracking-widest uppercase font-mono mb-1">MONEDAS</p>
              <p className="text-xl font-black font-mono text-amber-500">🪙 {player.total_coins}</p>
            </div>

            <div className="bg-slate-50 border-4 border-slate-900 p-3.5 rounded-2xl text-center shadow-[3px_3px_0px_rgba(0,0,0,1)] font-black">
              <p className="text-[10px] text-slate-500 tracking-widest uppercase font-mono mb-1">MUERTES</p>
              <p className="text-xl font-black font-mono text-red-500">💀 {player.deaths}</p>
            </div>

            <div className="bg-slate-50 border-4 border-slate-900 p-3.5 rounded-2xl text-center shadow-[3px_3px_0px_rgba(0,0,0,1)] font-black">
              <p className="text-[10px] text-slate-500 tracking-widest uppercase font-mono mb-1">CLEAR RATE</p>
              <p className="text-xl font-black font-mono text-green-600">{clearPercent}%</p>
            </div>
          </div>

          {/* Custom SVG Score progression bar chart (Styled as beautiful glowing retro sliders) */}
          <div className="space-y-3 bg-slate-100 border-4 border-slate-900 p-4 rounded-xl shadow-[4px_4px_0px_rgba(0,0,0,1)]">
            <div className="flex justify-between items-center mb-2">
              <label className="text-[10px] text-slate-800 tracking-widest font-mono uppercase block font-black">PUNTUACIONES RÉCORD POR NIVEL</label>
              <span className="text-[9px] bg-red-550 border-2 border-slate-900 bg-red-500 text-white px-2 py-0.5 rounded font-extrabold">EN VIVO</span>
            </div>

            <div className="space-y-4 pt-2 text-slate-900 font-extrabold">
              {/* LEVEL 1 Bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span>Nivel 1: Reino de la Herba</span>
                  <span className="font-black text-slate-900">{scoreL1} PTS</span>
                </div>
                <div className="h-5 w-full bg-white rounded-lg border-4 border-slate-900 overflow-hidden">
                  <div 
                    style={{ width: `${Math.max(4, Math.min(100, (scoreL1 / maxScorePossible) * 100))}%` }}
                    className="h-full bg-green-400 border-r-4 border-slate-900 transition-all duration-550"
                  />
                </div>
              </div>

              {/* LEVEL 2 Bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span>Nivel 2: Caverna Subterránea</span>
                  <span className="font-black text-slate-900">{scoreL2} PTS</span>
                </div>
                <div className="h-5 w-full bg-white rounded-lg border-4 border-slate-900 overflow-hidden">
                  <div 
                    style={{ width: `${Math.max(4, Math.min(100, (scoreL2 / maxScorePossible) * 100))}%` }}
                    className="h-full bg-sky-400 border-r-4 border-slate-900 transition-all duration-550"
                  />
                </div>
              </div>

              {/* LEVEL 3 Bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span>Nivel 3: Castillo del Dragón</span>
                  <span className="font-black text-slate-900">{scoreL3} PTS</span>
                </div>
                <div className="h-5 w-full bg-white rounded-lg border-4 border-slate-900 overflow-hidden">
                  <div 
                    style={{ width: `${Math.max(4, Math.min(100, (scoreL3 / maxScorePossible) * 100))}%` }}
                    className="h-full bg-red-400 border-r-4 border-slate-900 transition-all duration-550"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sync timestamps footer info */}
        <div className="border-t-4 border-slate-900 pt-4 mt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 font-mono gap-2 uppercase font-black">
          <span>ID de Jugador: <span className="font-mono text-slate-700 select-all">{player.id}</span></span>
          <span>Último acceso: {new Date(player.last_active).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
