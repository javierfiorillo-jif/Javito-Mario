import React, { useState } from 'react';
import { Gamepad2, User, Lock, Mail, ChevronRight, Sliders, Database, AlertCircle, Copy, Check } from 'lucide-react';
import { loginPlayer, signUpPlayer, loginAsGuest, isSupabaseConfigured, SUPABASE_SQL_SETUP } from '../lib/supabase';
import { PlayerProfile } from '../types';

interface AuthProps {
  onAuthSuccess: (player: PlayerProfile) => void;
}

const AVATARS = [
  { id: 'mario', name: 'Mario', color: 'bg-red-600 border-red-800 text-white' },
  { id: 'luigi', name: 'Luigi', color: 'bg-emerald-600 border-emerald-800 text-white' },
  { id: 'peach', name: 'Princess Peach', color: 'bg-pink-400 border-pink-600 text-white' },
  { id: 'bowser', name: 'Bowser', color: 'bg-amber-600 border-amber-800 text-white' },
  { id: 'toad', name: 'Toad', color: 'bg-blue-600 border-blue-800 text-white' },
];

export default function Auth({ onAuthSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('mario');
  
  const [guestName, setGuestName] = useState('');
  const [guestAvatar, setGuestAvatar] = useState('mario');
  const [isGuestMode, setIsGuestMode] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSql, setShowSql] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        // Log In
        const { data, error: loginErr } = await loginPlayer(email, password);
        if (loginErr) {
          setError(loginErr);
        } else if (data) {
          onAuthSuccess(data);
        }
      } else {
        // Sign Up
        if (!username || username.trim().length < 3) {
          setError('El nombre de usuario debe tener mínimo 3 personajes.');
          setLoading(false);
          return;
        }
        const { data, error: signupErr } = await signUpPlayer(username.trim(), email, password, selectedAvatar);
        if (signupErr) {
          setError(signupErr);
        } else if (data) {
          onAuthSuccess(data);
        }
      }
    } catch (err) {
      setError('Ocurrió un error inesperado al procesar la solicitud.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestPlay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await loginAsGuest(guestName, guestAvatar);
      onAuthSuccess(data);
    } catch (err) {
      setError('No se pudo iniciar sesión de invitado.');
    } finally {
      setLoading(false);
    }
  };

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SETUP);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col lg:flex-row items-stretch justify-center gap-8 w-full max-w-5xl px-4 py-8 mx-auto font-sans" id="auth-container">
      {/* Arcade cabinet side decorations or explanation */}
      <div className="flex-1 w-full text-slate-900 space-y-6 text-center lg:text-left bg-sky-300 border-8 border-slate-900 p-6 rounded-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <div className="w-10 h-10 bg-yellow-400 border-4 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center rounded-lg animate-bounce">
              <Gamepad2 className="w-5 h-5 text-slate-900" />
            </div>
            <h1 className="text-3xl font-black tracking-wider text-slate-900 uppercase drop-shadow-[2px_2px_0px_rgba(255,255,255,1)]">
              SUPER SUPA DASH
            </h1>
          </div>

          <p className="text-slate-900 font-bold text-sm md:text-base leading-relaxed">
            ¡Bienvenido al videojuego retro definitivo con sincronización en tiempo real! Corre, salta campos de plataformas, junta monedas de oro y compite dinámicamente con jugadores de todo el mundo en nuestro marcador.
          </p>

          {/* Dynamic Database Status badge */}
          <div className="p-4 rounded-2xl bg-white border-4 border-slate-900 space-y-3 text-left shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center gap-3">
              <span className={`h-4.5 w-4.5 rounded-full border-2 border-slate-900 ${isSupabaseConfigured ? 'bg-green-400' : 'bg-yellow-400'} animate-pulse`} />
              <span className="text-xs font-black tracking-wider uppercase">
                {isSupabaseConfigured ? 'CONEXIÓN: SUPABASE CLOUD (ACTIVO)' : 'CONEXIÓN: SESIÓN LOCAL (MÓVIL)'}
              </span>
            </div>

            <p className="text-xs text-slate-600 font-bold">
              {isSupabaseConfigured 
                ? 'Tus récords, monedas y estadísticas de nivel se guardarán directamente en tu base de datos de Supabase en tiempo real.' 
                : 'Jugando offline en modo simulado. Los datos se guardan de forma persistente en tu navegador usando LocalStorage.'
              }
            </p>

            {!isSupabaseConfigured && (
              <div className="pt-2 border-t-2 border-slate-900">
                <button 
                  onClick={() => setShowSql(!showSql)}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-900 hover:text-red-500 font-black transition-all uppercase tracking-wide"
                  type="button"
                >
                  <Database className="w-3.5 h-3.5" />
                  {showSql ? 'Ocultar instrucciones SQL de Supabase' : '¿Cómo conectar tu propia cuenta de Supabase?'}
                </button>

                {showSql && (
                  <div className="mt-3 space-y-2 text-xs text-slate-850 bg-yellow-50 border-4 border-slate-900 p-3 rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <p className="font-bold">
                      1. Abre tu panel de Supabase y crea un nuevo proyecto.
                    </p>
                    <p className="font-bold">
                      2. Configura las siguientes variables en la pestaña de claves del proyecto o en un archivo <code>.env</code>:
                    </p>
                    <div className="bg-slate-905 text-white p-2.5 rounded-xl border-2 border-slate-950 font-mono text-[10px] select-all">
                      VITE_SUPABASE_URL=tu-url-de-supabase<br/>
                      VITE_SUPABASE_ANON_KEY=tu-anon-key-de-supabase
                    </div>
                    <p className="pt-1 font-bold">
                      3. Ejecuta el código siguiente en tu SQL Editor de Supabase:
                    </p>
                    
                    <div className="relative mt-1">
                      <pre className="bg-slate-950 p-2.5 rounded-xl max-h-36 overflow-y-auto text-[10px] font-mono whitespace-pre-wrap leading-tight text-emerald-400 border-2 border-slate-900">
                        {SUPABASE_SQL_SETUP}
                      </pre>
                      <button
                        onClick={copySqlToClipboard}
                        className="absolute top-1.5 right-1.5 bg-white hover:bg-yellow-300 border-2 border-slate-900 text-slate-900 rounded p-1 transition-all cursor-pointer shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                        title="Copiar SQL"
                        type="button"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5 text-slate-900" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-700 font-bold border-t border-slate-900/10 pt-4 mt-4 hidden lg:block">
          Desarrollado con React 18, Canvas, Supabase DB & Tailwind CSS
        </div>
      </div>

      {/* Auth Entry Card styled like a classic game screen */}
      <div className="w-full max-w-sm bg-white border-8 border-slate-900 rounded-3xl overflow-hidden shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] relative" id="auth-panel-card">
        {/* Strip highlight */}
        <div className="bg-red-500 text-center py-3 px-4 flex items-center justify-between border-b-4 border-slate-900">
          <span className="text-xs font-mono font-black tracking-widest text-white drop-shadow-[1px_1px_0px_rgba(0,0,0,0.5)]">INSERT COIN TO START</span>
          <span className="text-[10px] bg-slate-900 text-yellow-350 border-2 border-slate-900 px-2.5 py-0.5 rounded-lg font-bold font-mono">1P VS CPU</span>
        </div>

        <div className="p-5">
          {/* Tabs for Login / Register / Guest */}
          <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl mb-6 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <button
              onClick={() => { setIsLogin(true); setIsGuestMode(false); setError(null); }}
              className={`py-2 text-xs font-black tracking-wide text-center rounded-lg transition-all cursor-pointer ${isLogin && !isGuestMode ? 'bg-red-500 text-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 hover:text-white border-2 border-transparent'}`}
              type="button"
            >
              Ingresar
            </button>
            <button
              onClick={() => { setIsLogin(false); setIsGuestMode(false); setError(null); }}
              className={`py-2 text-xs font-black tracking-wide text-center rounded-lg transition-all cursor-pointer ${!isLogin && !isGuestMode ? 'bg-red-500 text-white border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 hover:text-white border-2 border-transparent'}`}
              type="button"
            >
              Registrar
            </button>
            <button
              onClick={() => { setIsGuestMode(true); setError(null); }}
              className={`py-2 text-xs font-black tracking-wide text-center rounded-lg transition-all cursor-pointer ${isGuestMode ? 'bg-yellow-400 text-slate-950 border-2 border-slate-900 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]' : 'text-slate-400 hover:text-white border-2 border-transparent'}`}
              type="button"
            >
              Invitado
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border-4 border-slate-900 text-red-700 text-xs font-bold rounded-2xl flex gap-2 items-start animate-fade-in shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" id="auth-error-msg">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {isGuestMode ? (
            /* GUEST MODE FORM */
            <form onSubmit={handleGuestPlay} className="space-y-4" id="guest-form">
              <div className="space-y-1.5">
                <label className="text-slate-900 text-xs uppercase font-black tracking-wider">Identificador de Jugador</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-900" />
                  <input
                    type="text"
                    required
                    maxLength={15}
                    placeholder="MarioRetro (Máx 15 chars)"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full bg-slate-50 border-4 border-slate-900 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 font-bold focus:outline-none focus:bg-yellow-50 focus:border-red-500 transition-colors font-mono"
                  />
                </div>
              </div>

              {/* Avatar Selector */}
              <div className="space-y-2">
                <label className="text-slate-900 text-xs uppercase font-black tracking-wider block">Avatar de Personaje</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setGuestAvatar(av.id)}
                      className={`px-2.5 py-1.5 text-xs font-mono font-black rounded-xl border-2 transition-all cursor-pointer ${guestAvatar === av.id ? 'bg-yellow-400 text-slate-950 border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-102' : 'bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-950 hover:bg-slate-100'}`}
                    >
                      {av.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-400 hover:bg-yellow-300 font-mono text-slate-950 border-4 border-slate-900 font-black py-2.5 px-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_5px_rgba(0,0,0,1)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 text-xs shrink-0 uppercase tracking-widest mt-4"
              >
                {loading ? 'Inicializando...' : '¡A Jugar Offline! 🍄'}
              </button>
            </form>
          ) : (
            /* STANDARD REGISTER / LOGIN MODE */
            <form onSubmit={handleAuth} className="space-y-4" id="standard-auth-form">
              {!isLogin && (
                <div className="space-y-1.5 animate-fade-in animate-duration-150">
                  <label className="text-slate-900 text-xs uppercase font-black tracking-wider">Nombre de Jugador (Alias)</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-900" />
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={15}
                      placeholder="Ej. Mario123"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-50 border-4 border-slate-900 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 font-bold focus:outline-none focus:bg-yellow-50 focus:border-red-500 transition-colors font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-slate-900 text-xs uppercase font-black tracking-wider">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-900" />
                  <input
                    type="email"
                    required
                    placeholder="jugador@mario.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border-4 border-slate-900 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 font-bold focus:outline-none focus:bg-yellow-50 focus:border-red-500 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-900 text-xs uppercase font-black tracking-wider">Contraseña</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-900" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border-4 border-slate-900 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 font-bold focus:outline-none focus:bg-yellow-50 focus:border-red-500 transition-colors font-mono"
                  />
                </div>
              </div>

              {/* Avatar Selector for SignUp */}
              {!isLogin && (
                <div className="space-y-2 animate-fade-in">
                  <label className="text-slate-900 text-xs uppercase font-black tracking-wider block">Avatar de Personaje</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av.id)}
                        className={`px-2.5 py-1.5 text-xs font-mono font-black rounded-xl border-2 transition-all cursor-pointer ${selectedAvatar === av.id ? 'bg-red-500 text-white border-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-102' : 'bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-950 hover:bg-slate-100'}`}
                      >
                        {av.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-red-500 hover:bg-red-400 font-mono text-white border-4 border-slate-900 font-black py-2.5 px-4 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_5px_rgba(0,0,0,1)] transition-all cursor-pointer inline-flex items-center justify-center gap-2 text-xs shrink-0 uppercase tracking-widest mt-4"
              >
                {loading ? 'Procesando...' : isLogin ? 'INGRESAR JUEGO 🎮' : 'REGISTRAR JUGADOR 📝'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t-2 border-slate-100 text-center space-y-2">
            <p className="text-[10px] text-slate-400 font-black tracking-widest uppercase">
              SESIÓN DE JUEGO RETRO PROTEGIDA
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
