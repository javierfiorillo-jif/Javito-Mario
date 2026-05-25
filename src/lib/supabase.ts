import { createClient } from '@supabase/supabase-js';
import { PlayerProfile, LevelProgress, LeaderboardEntry } from '../types';

// Read configuration from environment variables
const rawSupabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL as string;
const rawSupabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string;

function sanitizeEnvValue(val: any): string {
  if (typeof val !== 'string') return '';
  let cleaned = val.trim();
  // Strip starting and ending quotes of any kind if present (for example, if copy-pasted with quotes)
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function sanitizeSupabaseUrl(val: any): string {
  let cleaned = sanitizeEnvValue(val);
  // Strip trailing /rest/v1/ or /rest/v1
  if (cleaned.endsWith('/rest/v1/')) {
    cleaned = cleaned.substring(0, cleaned.length - 9).trim();
  } else if (cleaned.endsWith('/rest/v1')) {
    cleaned = cleaned.substring(0, cleaned.length - 8).trim();
  }
  // Strip trailing slash if present
  if (cleaned.endsWith('/')) {
    cleaned = cleaned.substring(0, cleaned.length - 1).trim();
  }
  return cleaned;
}

const supabaseUrl = sanitizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = sanitizeEnvValue(rawSupabaseAnonKey);

// It must be a valid absolute HTTP or HTTPS URL to make valid requests
const isValidUrl = /^https?:\/\//i.test(supabaseUrl);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && isValidUrl);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// SQL Helper command to provide in UI for easy setup
export const SUPABASE_SQL_SETUP = `-- Script SQL para inicializar tu base de datos en Supabase
-- Ejecuta esto en el editor SQL de Supabase (SQL Editor -> New Query)

-- 1. Crear tabla de Jugadores
CREATE TABLE IF NOT EXISTS retro_players (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (char_length(username) >= 3),
  avatar_url TEXT DEFAULT 'mario',
  total_score INTEGER DEFAULT 0,
  total_coins INTEGER DEFAULT 0,
  levels_completed INTEGER DEFAULT 0,
  games_played INTEGER DEFAULT 0,
  deaths INTEGER DEFAULT 0,
  last_active TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Crear tabla de Progreso por Nivel
CREATE TABLE IF NOT EXISTS retro_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  player_id UUID REFERENCES retro_players(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  high_score INTEGER DEFAULT 0,
  best_time INTEGER DEFAULT 9999,
  coins_collected INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(player_id, level_id)
);

-- 3. Habilitar Suscripciones en tiempo real
ALTER PUBLICATION supabase_realtime ADD TABLE retro_players;
ALTER PUBLICATION supabase_realtime ADD TABLE retro_progress;

-- 4. Habilitar Row Level Security (RLS) para mayor seguridad (Opcional, o puedes desactivar RLS de momento)
ALTER TABLE retro_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE retro_progress ENABLE ROW LEVEL SECURITY;

-- Políticas libres para simplificar el juego (Cualquier usuario autenticado puede leer/escribir su propio récord)
CREATE POLICY "Permitir lectura pública" ON retro_players FOR SELECT USING (true);
CREATE POLICY "Permitir actualizar perfil propio" ON retro_players FOR ALL USING (auth.uid() = id);

CREATE POLICY "Permitir progreso público" ON retro_progress FOR SELECT USING (true);
CREATE POLICY "Permitir actualizar progreso propio" ON retro_progress FOR ALL USING (auth.uid() = player_id);
`;

// Helper: MOCK / Local Storage Fallback Data to make the app work out of the box beautifully!
const MOCK_PLAYERS_STORAGE_KEY = 'mario_retro_players';
const MOCK_PROGRESS_STORAGE_KEY = 'mario_retro_progress';
const CURRENT_USER_MOCK_KEY = 'mario_retro_current_user_id';

const DEFAULT_MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { username: 'LuigiRetro', avatar_url: 'luigi', total_score: 18500, total_coins: 142, levels_completed: 3, is_online: false },
  { username: 'Bowser64', avatar_url: 'bowser', total_score: 15100, total_coins: 89, levels_completed: 2, is_online: false },
  { username: 'PeachGamer', avatar_url: 'peach', total_score: 12400, total_coins: 104, levels_completed: 2, is_online: false },
  { username: 'ToadStool', avatar_url: 'toad', total_score: 6300, total_coins: 52, levels_completed: 1, is_online: false },
];

function getMockPlayers(): PlayerProfile[] {
  const data = localStorage.getItem(MOCK_PLAYERS_STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function saveMockPlayers(players: PlayerProfile[]) {
  localStorage.setItem(MOCK_PLAYERS_STORAGE_KEY, JSON.stringify(players));
}

function getMockProgress(): LevelProgress[] {
  const data = localStorage.getItem(MOCK_PROGRESS_STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function saveMockProgress(progress: LevelProgress[]) {
  localStorage.setItem(MOCK_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}

// Global state holding current active user when in fallback mode
let fallbackCurrentUserId: string | null = localStorage.getItem(CURRENT_USER_MOCK_KEY);

// API: Authentication and Profile Operations
export async function signUpPlayer(username: string, email: string, password: string, avatar: string): Promise<{ data: PlayerProfile | null; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    try {
      // 1. SignUp in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No se pudo crear el usuario.');

      const userId = authData.user.id;

      // 2. Insert into retro_players
      const { data: profileData, error: profileError } = await supabase
        .from('retro_players')
        .insert({
          id: userId,
          username,
          avatar_url: avatar,
          total_score: 0,
          total_coins: 0,
          levels_completed: 0,
          games_played: 1,
          deaths: 0,
        })
        .select()
        .single();

      if (profileError) throw profileError;

      return { data: profileData as PlayerProfile, error: null };
    } catch (err: any) {
      console.error('Error de registro en Supabase:', err);
      return { data: null, error: err.message || 'Error al conectar con Supabase' };
    }
  } else {
    // Fallback mode
    const players = getMockPlayers();
    const existing = players.find(p => p.username.toLowerCase() === username.toLowerCase());
    if (existing) {
      return { data: null, error: 'El nombre de usuario ya está ocupado (Modo Local).' };
    }

    const newId = 'local-' + Math.random().toString(36).substr(2, 9);
    const newProfile: PlayerProfile = {
      id: newId,
      username,
      avatar_url: avatar,
      total_score: 0,
      total_coins: 0,
      levels_completed: 0,
      games_played: 1,
      deaths: 0,
      last_active: new Date().toISOString(),
      is_guest: false,
    };

    players.push(newProfile);
    saveMockPlayers(players);
    fallbackCurrentUserId = newId;
    localStorage.setItem(CURRENT_USER_MOCK_KEY, newId);

    return { data: newProfile, error: null };
  }
}

export async function loginPlayer(email: string, password: string): Promise<{ data: PlayerProfile | null; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Jugador no encontrado.');

      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('retro_players')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;

      // Update games_played count
      await supabase
        .from('retro_players')
        .update({ games_played: (profileData.games_played || 0) + 1, last_active: new Date().toISOString() })
        .eq('id', authData.user.id);

      profileData.games_played = (profileData.games_played || 0) + 1;

      return { data: profileData as PlayerProfile, error: null };
    } catch (err: any) {
      console.error('Error de login en Supabase:', err);
      return { data: null, error: err.message || 'Credenciales inválidas' };
    }
  } else {
    // Local Fallback login is simulated by finding the first mock player matching email prefix as username, or we can just prompt they register
    const players = getMockPlayers();
    const userPrefix = email.split('@')[0];
    const player = players.find(p => p.username.toLowerCase() === userPrefix.toLowerCase() || p.id === email);

    if (player) {
      player.games_played += 1;
      player.last_active = new Date().toISOString();
      saveMockPlayers(players);
      fallbackCurrentUserId = player.id;
      localStorage.setItem(CURRENT_USER_MOCK_KEY, player.id);
      return { data: player, error: null };
    }

    return { data: null, error: `Jugador "${userPrefix}" no encontrado en la base de datos local. Por favor regístrate.` };
  }
}

export async function loginAsGuest(username: string, avatar: string = 'mario'): Promise<{ data: PlayerProfile, error: string | null }> {
  const cleanUsername = username.trim() || 'Invitado';
  const guestId = 'guest-' + Math.random().toString(36).substr(2, 9);
  
  const guestProfile: PlayerProfile = {
    id: guestId,
    username: `${cleanUsername} 🍄`,
    avatar_url: avatar,
    total_score: 0,
    total_coins: 0,
    levels_completed: 0,
    games_played: 1,
    deaths: 0,
    last_active: new Date().toISOString(),
    is_guest: true,
  };

  // Always register guest locally to ensure their progress can be saved securely regardless of Supabase presence
  const players = getMockPlayers();
  if (!players.some(p => p.id === guestId)) {
    players.push(guestProfile);
    saveMockPlayers(players);
  }
  
  fallbackCurrentUserId = guestId;
  localStorage.setItem(CURRENT_USER_MOCK_KEY, guestId);

  return { data: guestProfile, error: null };
}

export async function getCurrentPlayer(): Promise<PlayerProfile | null> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (session && session.session?.user) {
        const { data: profile } = await supabase
          .from('retro_players')
          .select('*')
          .eq('id', session.session.user.id)
          .single();

        if (profile) return profile as PlayerProfile;
      }
    } catch (err) {
      console.warn('Error fetching Supabase session, checking local fallback:', err);
    }
  }

  // Fallback to local profile check
  if (fallbackCurrentUserId) {
    const players = getMockPlayers();
    return players.find(p => p.id === fallbackCurrentUserId) || null;
  }
  return null;
}

export async function logoutPlayer() {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signout failed:', e);
    }
  }
  fallbackCurrentUserId = null;
  localStorage.removeItem(CURRENT_USER_MOCK_KEY);
}

// API: Leaderboards
export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('retro_players')
        .select('username, avatar_url, total_score, total_coins, levels_completed')
        .order('total_score', { ascending: false })
        .limit(10);

      if (error) throw error;
      return (data || []) as LeaderboardEntry[];
    } catch (err) {
      console.error('Error al descargar ranking de Supabase:', err);
      // Fallback to local
    }
  }

  // Fallback / Local mode
  const players = getMockPlayers();
  const localLeaderboard: LeaderboardEntry[] = players.map(p => ({
    username: p.username,
    avatar_url: p.avatar_url,
    total_score: p.total_score,
    total_coins: p.total_coins,
    levels_completed: p.levels_completed,
    is_online: p.id === fallbackCurrentUserId,
  }));

  // Mix default fun players with local players
  const combined = [...localLeaderboard, ...DEFAULT_MOCK_LEADERBOARD];
  
  // Clean duplicates (e.g. if username matches) and sort
  const seen = new Set<string>();
  const uniqueCombined = combined.filter(el => {
    const key = el.username.toLowerCase();
    return seen.has(key) ? false : seen.add(key);
  });

  return uniqueCombined.sort((a, b) => b.total_score - a.total_score).slice(0, 10);
}

// Helper block to handle local progress saving standalone
export function saveGameProgressLocal(
  playerId: string,
  levelId: number,
  score: number,
  coins: number,
  timeRemaining: number,
  completed: boolean,
  didDie: boolean = false
): PlayerProfile | null {
  const completionTime = Math.max(1, Math.min(300, 300 - timeRemaining));
  const players = getMockPlayers();
  const progress = getMockProgress();

  let playerIndex = players.findIndex(p => p.id === playerId);
  if (playerIndex === -1) {
    // Auto-create local profile backup if missing
    const newGuest: PlayerProfile = {
      id: playerId,
      username: playerId.includes('guest') ? 'Invitado Local 🍄' : 'Jugador Local 🕹️',
      avatar_url: 'mario',
      total_score: 0,
      total_coins: 0,
      levels_completed: 0,
      games_played: 1,
      deaths: 0,
      last_active: new Date().toISOString(),
      is_guest: true
    };
    players.push(newGuest);
    playerIndex = players.length - 1;
  }

  const player = players[playerIndex];

  // Check level progress
  let levelProg = progress.find(p => p.player_id === playerId && p.level_id === levelId);

  if (!levelProg) {
    levelProg = {
      id: 'prog-' + Math.random().toString(),
      player_id: playerId,
      level_id: levelId,
      completed,
      high_score: score,
      best_time: completed ? completionTime : 9999,
      coins_collected: coins,
      updated_at: new Date().toISOString()
    };
    progress.push(levelProg);
  } else {
    if (completed && !levelProg.completed) {
      levelProg.completed = true;
    }
    levelProg.high_score = Math.max(levelProg.high_score, score);
    levelProg.coins_collected = Math.max(levelProg.coins_collected, coins);
    if (completed) {
      levelProg.best_time = Math.min(levelProg.best_time, completionTime);
    }
    levelProg.updated_at = new Date().toISOString();
  }

  if (didDie) {
    player.deaths += 1;
  }

  // Compute player summary
  const playerProgress = progress.filter(p => p.player_id === playerId);
  player.total_score = playerProgress.reduce((sum, p) => sum + p.high_score, 0);
  player.total_coins = playerProgress.reduce((sum, p) => sum + p.coins_collected, 0);
  player.levels_completed = playerProgress.filter(p => p.completed).length;
  player.last_active = new Date().toISOString();

  saveMockPlayers(players);
  saveMockProgress(progress);

  return player;
}

// API: Game Record Syncing
export async function saveGameProgress(
  playerId: string,
  levelId: number,
  score: number,
  coins: number,
  timeRemaining: number,
  completed: boolean,
  didDie: boolean = false
): Promise<{ updatedProfile: PlayerProfile | null; error: string | null }> {
  const completionTime = Math.max(1, Math.min(300, 300 - timeRemaining));

  // Determine if it is a local guest or simulated player bypass
  const isGuestOrLocal = playerId.startsWith('guest-') || playerId.startsWith('local-');

  // Baseline save locally first to ensure user loses zero data
  const localProfile = saveGameProgressLocal(playerId, levelId, score, coins, timeRemaining, completed, didDie);

  if (isSupabaseConfigured && supabase && !isGuestOrLocal) {
    try {
      // 1. Get or Upsert Level progress details with a timeout threshold (3500ms)
      const fetchPromise = supabase
        .from('retro_progress')
        .select('*')
        .eq('player_id', playerId)
        .eq('level_id', levelId)
        .maybeSingle();

      const { data: existingProgress, error: fetchErr } = await Promise.race([
        fetchPromise,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Límite de tiempo excedido leyendo de base de datos')), 3500))
      ]);

      if (fetchErr) throw fetchErr;

      const nextHighScore = Math.max(score, existingProgress?.high_score || 0);
      const nextBestTime = completed 
        ? Math.min(completionTime, existingProgress?.best_time || 9999) 
        : (existingProgress?.best_time || 9999);
      const nextCoins = Math.max(coins, existingProgress?.coins_collected || 0);

      const upsertPromise = supabase
        .from('retro_progress')
        .upsert({
          player_id: playerId,
          level_id: levelId,
          completed: completed || (existingProgress?.completed || false),
          high_score: nextHighScore,
          best_time: nextBestTime,
          coins_collected: nextCoins,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'player_id,level_id' });

      const { error: progressError } = await Promise.race([
        upsertPromise,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Límite de tiempo excedido guardando progreso')), 3500))
      ]);

      if (progressError) throw progressError;

      // 2. Refresh total statistics for player
      const retrieveStatsPromise = supabase
        .from('retro_progress')
        .select('*')
        .eq('player_id', playerId);

      const { data: allProgress, error: statsErr } = await Promise.race([
        retrieveStatsPromise,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Límite de tiempo excedido cargando estadísticas')), 3500))
      ]);

      if (statsErr) throw statsErr;

      const computedStats = (allProgress || []).reduce((acc, curr) => {
        if (curr.completed) acc.levelsCompleted += 1;
        acc.totalScore += curr.high_score;
        acc.totalCoins += curr.coins_collected;
        return acc;
      }, { levelsCompleted: 0, totalScore: 0, totalCoins: 0 });

      // Fetch player profile
      const fetchProfilePromise = supabase
        .from('retro_players')
        .select('*')
        .eq('id', playerId)
        .single();

      const { data: pProfile, error: pProfileErr } = await Promise.race([
        fetchProfilePromise,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Límite de tiempo excedido leyendo cuenta de jugador')), 3500))
      ]);

      if (pProfileErr) throw pProfileErr;

      const nextDeaths = (pProfile?.deaths || 0) + (didDie ? 1 : 0);

      // Update player profile
      const updateProfilePromise = supabase
        .from('retro_players')
        .update({
          total_score: computedStats.totalScore,
          total_coins: computedStats.totalCoins,
          levels_completed: computedStats.levelsCompleted,
          deaths: nextDeaths,
          last_active: new Date().toISOString()
        })
        .eq('id', playerId)
        .select()
        .single();

      const { data: updatedProfile, error: profileErr } = await Promise.race([
        updateProfilePromise,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Límite de tiempo excedido guardando cuenta de jugador')), 3500))
      ]);

      if (profileErr) throw profileErr;

      return { updatedProfile: updatedProfile as PlayerProfile, error: null };
    } catch (err: any) {
      console.warn('Error al sincronizar datos con Supabase, usando respaldo local:', err);
      // Return the local updated profile so game flow proceeds without hanging or blocking!
      return { updatedProfile: localProfile, error: err.message || 'Error de sincronización con base de datos, se guardó localmente' };
    }
  } else {
    return { updatedProfile: localProfile, error: null };
  }
}

export async function getPlayerProgress(playerId: string): Promise<LevelProgress[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('retro_progress')
        .select('*')
        .eq('player_id', playerId);

      if (error) throw error;
      return (data || []) as LevelProgress[];
    } catch (err) {
      console.error('Error al descargar progreso de Supabase:', err);
    }
  }

  // Fallback to mock progress matching playerId
  const progress = getMockProgress();
  return progress.filter(p => p.player_id === playerId);
}
