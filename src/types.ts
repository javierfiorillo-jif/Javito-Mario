export interface PlayerProfile {
  id: string;
  username: string;
  avatar_url: string;
  total_score: number;
  total_coins: number;
  levels_completed: number;
  games_played: number;
  deaths: number;
  last_active: string;
  is_guest?: boolean;
}

export interface LevelDefinition {
  id: number;
  name: string;
  theme: 'grassland' | 'underworld' | 'castle';
  difficulty: 'Fácil' | 'Medio' | 'Difícil';
  color: string;
  bgColor: string;
  requiredScore: number;
  length: number; // width in pixels
}

export interface LevelProgress {
  id: string; // uuid
  player_id: string;
  level_id: number;
  completed: boolean;
  high_score: number;
  best_time: number; // in seconds
  coins_collected: number;
  updated_at: string;
}

export interface LeaderboardEntry {
  username: string;
  avatar_url: string;
  total_score: number;
  total_coins: number;
  levels_completed: number;
  is_online?: boolean;
}

export type GameStatus = 'welcome' | 'playing' | 'paused' | 'gameover' | 'levelcomplete' | 'victory';

export interface GameState {
  currentLevelId: number;
  lives: number;
  score: number;
  coins: number;
  timeRemaining: number;
  status: GameStatus;
  powerup: 'small' | 'super'; // small Mario, big Mario
  rayGunShots: number;
}

// Retro Game Entities
export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isGrounded: boolean;
  facing: 'left' | 'right';
  animationFrame: number;
  invulnFrames: number;
  isJumping: boolean;
  isCrouching: boolean;
  doubleJumpsLeft: number;
}

export interface BlockEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'ground' | 'brick' | 'question' | 'empty-question' | 'pipe' | 'pipe-top' | 'flagpole' | 'castle' | 'lava';
  content?: 'coin' | 'mushroom' | 'none';
  bounceY: number;
}

export interface EnemyEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  type: 'goomba' | 'koopa' | 'fireball_flower';
  state: 'walk' | 'flat' | 'shell' | 'dead';
  facing: 'left' | 'right';
  animationFrame: number;
  deathTimer: number;
}

export interface ItemEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  type: 'coin' | 'mushroom';
  bounceY: number;
  isCollected: boolean;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LaserEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  color: string;
}

