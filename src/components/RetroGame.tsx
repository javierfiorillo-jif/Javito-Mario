import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Gamepad, HelpCircle, Music, Sliders } from 'lucide-react';
import { PlayerProfile, GameState, PlayerEntity, BlockEntity, EnemyEntity, ItemEntity, ParticleEntity, LevelDefinition, GameStatus, LaserEntity } from '../types';

interface RetroGameProps {
  player: PlayerProfile;
  levelId: number;
  onFinishLevel: (score: number, coins: number, timeRemaining: number, completed: boolean, didDie: boolean) => void;
  onLevelChange: (levelId: number) => void;
}

export const LEVELS: LevelDefinition[] = [
  { id: 1, name: 'Reino de la Herba', theme: 'grassland', difficulty: 'Fácil', color: 'from-emerald-400 to-green-600', bgColor: '#5c94fc', requiredScore: 500, length: 2800 },
  { id: 2, name: 'Caverna Subterránea', theme: 'underworld', difficulty: 'Medio', color: 'from-blue-600 to-indigo-900', bgColor: '#000000', requiredScore: 1000, length: 3200 },
  { id: 3, name: 'Castillo del Dragón', theme: 'castle', difficulty: 'Difícil', color: 'from-orange-600 to-red-800', bgColor: '#180000', requiredScore: 2000, length: 3600 },
];

// Synth Arcade Audio Context class to avoid loading external MP3 files and crashing
class RetroSynth {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public playJump() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(650, this.ctx.currentTime + 0.18);
    
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.18);
  }

  public playGlide() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(420, this.ctx.currentTime + 0.10);
    
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.10);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.10);
  }

  public playCoin() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, this.ctx.currentTime); // B5
    osc.frequency.setValueAtTime(1318.51, this.ctx.currentTime + 0.08); // E6
    
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, this.ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  }

  public playStomp() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  public playPowerup() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const notes = [330, 392, 659, 523, 587, 784]; // Arpeggio E4, G4, E5, C5, D5, G5
    const now = this.ctx.currentTime;
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      
      gain.gain.setValueAtTime(0.1, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.07 + 0.15);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.15);
    });
  }

  public playDeath() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const notes = [523, 494, 440, 349, 330, 196]; // Chime down C5, B4, A4, F4, E4, G3
    const now = this.ctx.currentTime;
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      
      gain.gain.setValueAtTime(0.15, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.12 + 0.22);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.22);
    });
  }

  public playLevelClear() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const notes = [261, 329, 392, 523, 659, 784, 1046]; // Rising Chords C4, E4, G4, C5, E5, G5, C6
    const now = this.ctx.currentTime;
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      
      gain.gain.setValueAtTime(0.12, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.4);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.4);
    });
  }

  public playLaser() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  // --- Background Music Procedural Sequencer ---
  public isMusicEnabled: boolean = true;
  public musicVolume: number = 0.25; // 0 to 1
  public musicTempo: number = 180; // ms per step
  public instrumentType: OscillatorType = 'triangle';
  public currentTrack: number = 1;
  
  private musicIntervalId: any = null;
  private musicStep: number = 0;

  private playMusicStep() {
    if (this.isMuted || !this.isMusicEnabled) return;
    this.init();
    if (!this.ctx) return;

    const track = this.currentTrack;
    let noteFreq = 0;
    let noteVolume = this.musicVolume * 0.45; // scale to a pleasant level
    let duration = this.musicTempo / 1000 - 0.02;

    if (track === 1) {
      // Grassland Melody: C Major upbeat
      const melody = [
        261.63, 329.63, 392.00, 523.25, // C4, E4, G4, C5
        392.00, 329.63, 392.00, 0, // G4, E4, G4, _
        293.66, 349.23, 440.00, 587.33, // D4, F4, A4, D5
        392.00, 349.23, 293.66, 0, // G4, F4, D4, _
        329.63, 392.00, 523.25, 659.25, // E4, G4, C5, E5
        523.25, 392.00, 523.25, 0, // C5, G4, C5, _
        349.23, 440.00, 581.33, 698.46, // F4, A4, C5, F5
        489.99, 392.00, 293.66, 0  // B4, G4, D4, _
      ];
      noteFreq = melody[this.musicStep % melody.length];
    } else if (track === 2) {
      // Underworld Melody: Eerie minor bassline & subtle melody
      const notes = [
        110.00, 110.00, 130.81, 146.83, // A2, A2, C3, D3
        110.00, 164.81, 146.83, 110.00, // A2, E3, D3, A2
        98.00, 98.00, 116.54, 130.81,   // G2, G2, Bb2, C3
        98.00, 146.83, 130.81, 0,       // G2, D3, C3, _
        110.00, 220.00, 196.00, 164.81, // A2, A3, G3, E3
        220.00, 164.81, 146.83, 110.00, // A3, E3, D3, A2
        130.81, 130.81, 155.56, 174.61, // C3, C3, Eb3, F3
        196.00, 146.83, 110.00, 0       // G3, D3, A2, _
      ];
      noteFreq = notes[this.musicStep % notes.length];
      duration = (this.musicTempo / 1000) * 1.5; // Legato feel
    } else if (track === 3) {
      // Castle: Dramatic march
      const melody = [
        146.83, 146.83, 174.61, 220.00, // D3, D3, F3, A3
        196.00, 174.61, 146.83, 220.00, // G3, F3, D3, A3
        293.66, 293.66, 261.63, 220.00, // D4, D4, C4, A3
        196.00, 220.00, 174.61, 0,       // G3, A3, F3, _
        220.00, 220.00, 261.63, 311.13, // A3, A3, C4, Eb4
        293.66, 261.63, 220.00, 277.18, // D4, C4, A3, C#4
        293.66, 220.00, 174.61, 146.83, // D4, A3, F3, D3
        220.00, 164.81, 146.83, 0        // A3, E3, D3, _
      ];
      noteFreq = melody[this.musicStep % melody.length];
    }

    this.musicStep++;

    if (noteFreq <= 0) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = this.instrumentType;
      osc.frequency.setValueAtTime(noteFreq, this.ctx.currentTime);
      
      gain.gain.setValueAtTime(noteVolume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (err) {
      console.warn("Retrosynth music playback error:", err);
    }
  }

  public startMusic(trackId: number) {
    this.stopMusic();
    this.currentTrack = trackId;
    this.musicStep = 0;
    this.init();
    
    this.musicIntervalId = setInterval(() => {
      this.playMusicStep();
    }, this.musicTempo);
  }

  public stopMusic() {
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  public setVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
  }

  public setTempo(t: number) {
    this.musicTempo = Math.max(80, Math.min(400, t));
    if (this.musicIntervalId) {
      this.startMusic(this.currentTrack);
    }
  }

  public setInstrument(type: OscillatorType) {
    this.instrumentType = type;
  }

  public setMusicEnabled(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (!enabled) {
      // Just silent, or stop
    }
  }
}

const synth = new RetroSynth();

export default function RetroGame({ player, levelId, onFinishLevel, onLevelChange }: RetroGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  // Game state held in React to drive headers and overlay panels
  const [gameState, setGameState] = useState<GameState>({
    currentLevelId: levelId,
    lives: 3,
    score: 0,
    coins: 0,
    timeRemaining: 300,
    status: 'welcome',
    powerup: 'small',
    rayGunShots: 10
  });

  // Reference to avoid stale closures in recursive requestAnimationFrame
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const [muted, setMuted] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(60); // 0 to 100
  const [musicTempo, setMusicTempo] = useState(180); // 80 to 400
  const [instrument, setInstrument] = useState<OscillatorType>('triangle');
  const [showMusicConfig, setShowMusicConfig] = useState(false);

  // References for the active game loop
  const requestRef = useRef<number | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const lastJumpKeyPressedRef = useRef<boolean>(false);
  const lastAKeyPressedRef = useRef<boolean>(false);
  const aPressedCountInAirRef = useRef<number>(0);
  const isGlidingRef = useRef<boolean>(false);
  
  // Game Worlds States saved inside refs for fast mutating during loop
  const cameraXRef = useRef<number>(0);
  const playerRef = useRef<PlayerEntity>({
    x: 100,
    y: 350,
    vx: 0,
    vy: 0,
    width: 32,
    height: 32,
    isGrounded: false,
    facing: 'right',
    animationFrame: 0,
    invulnFrames: 0,
    isJumping: false,
    isCrouching: false,
    doubleJumpsLeft: 1
  });

  const blocksRef = useRef<BlockEntity[]>([]);
  const enemiesRef = useRef<EnemyEntity[]>([]);
  const itemsRef = useRef<ItemEntity[]>([]);
  const particlesRef = useRef<ParticleEntity[]>([]);
  const lasersRef = useRef<LaserEntity[]>([]);
  const timeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const activeLevel = LEVELS.find(l => l.id === gameState.currentLevelId) || LEVELS[0];

  useEffect(() => {
    // Synchronize global synth mute
    synth.isMuted = muted;
  }, [muted]);

  useEffect(() => {
    synth.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    synth.setVolume(musicVolume / 100);
  }, [musicVolume]);

  useEffect(() => {
    synth.setTempo(musicTempo);
  }, [musicTempo]);

  useEffect(() => {
    synth.setInstrument(instrument);
  }, [instrument]);

  // Handle music start/stop dynamically on play and level changes
  useEffect(() => {
    if (gameState.status === 'playing') {
      synth.startMusic(gameState.currentLevelId);
    } else {
      synth.stopMusic();
    }
    return () => {
      synth.stopMusic();
    };
  }, [gameState.status, gameState.currentLevelId]);

  // Handle Level loading/generating
  useEffect(() => {
    generateLevel(gameState.currentLevelId);
    
    // Reset status to welcome
    setGameState(prev => ({
      ...prev,
      currentLevelId: levelId,
      lives: prev.lives <= 0 ? 3 : prev.lives,
      score: 0,
      coins: 0,
      timeRemaining: 300,
      status: 'welcome',
      powerup: 'small',
      rayGunShots: 10
    }));

    return () => {
      stopTimer();
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [levelId, gameState.currentLevelId]);

  // Clock Countdown logic
  const startTimer = () => {
    stopTimer();
    timeTimerRef.current = setInterval(() => {
      setGameState(prev => {
        if (prev.status !== 'playing') return prev;
        if (prev.timeRemaining <= 1) {
          handlePlayerDeath(true); // timed out
          return { ...prev, timeRemaining: 0 };
        }
        return { ...prev, timeRemaining: prev.timeRemaining - 1 };
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timeTimerRef.current) {
      clearInterval(timeTimerRef.current);
      timeTimerRef.current = null;
    }
  };

  // Build the Mario-like level structures procedurally based on Level index
  const generateLevel = (id: number) => {
    const lvl = LEVELS.find(l => l.id === id) || LEVELS[0];
    const totalLength = lvl.length;
    
    cameraXRef.current = 0;
    playerRef.current = {
      x: 100,
      y: 300,
      vx: 0,
      vy: 0,
      width: 32,
      height: 32,
      isGrounded: false,
      facing: 'right',
      animationFrame: 0,
      invulnFrames: 0,
      isJumping: false,
      isCrouching: false,
      doubleJumpsLeft: 1
    };

    // 1. Generate Ground Plates
    const blocks: BlockEntity[] = [];
    const blockWidth = 40;
    const blockHeight = 40;

    // Standard floor base levels
    for (let x = 0; x < totalLength; x += blockWidth) {
      // Create holes in the ground for challenges in Level 2 & 3
      if (id === 1) {
        // Safe level 1 - no holes
        blocks.push({ id: `floor-${x}`, x, y: 440, width: blockWidth, height: 60, type: 'ground', bounceY: 0 });
      } else if (id === 2) {
        // Cavern - some holes in floor, pipe obstacles
        if (x < 600 || (x > 800 && x < 1500) || (x > 1700 && x < 2500) || x > 2800) {
          blocks.push({ id: `floor-${x}`, x, y: 440, width: blockWidth, height: 60, type: 'ground', bounceY: 0 });
        }
      } else if (id === 3) {
        // Lava Castle - small safe zones, mostly lava!
        const isLavaHole = (x > 400 && x < 560) || (x > 900 && x < 1200) || (x > 1600 && x < 2000) || (x > 2400 && x < 2800);
        if (!isLavaHole) {
          blocks.push({ id: `floor-${x}`, x, y: 440, width: blockWidth, height: 60, type: 'ground', bounceY: 0 });
        } else {
          // lava block at bottom
          blocks.push({ id: `lava-${x}`, x, y: 480, width: blockWidth, height: 20, type: 'lava', bounceY: 0 });
        }
      }
    }

    // 2. Add Pipes (Large Green Portals / barriers)
    if (id === 1) {
      blocks.push({ id: 'pipe-1', x: 500, y: 360, width: 60, height: 80, type: 'pipe', bounceY: 0 });
      blocks.push({ id: 'pipe-2', x: 1000, y: 320, width: 60, height: 120, type: 'pipe', bounceY: 0 });
      blocks.push({ id: 'pipe-3', x: 1800, y: 360, width: 60, height: 80, type: 'pipe', bounceY: 0 });
    } else if (id === 2) {
      blocks.push({ id: 'pipe-1', x: 400, y: 340, width: 60, height: 100, type: 'pipe', bounceY: 0 });
      blocks.push({ id: 'pipe-2', x: 1100, y: 340, width: 60, height: 100, type: 'pipe', bounceY: 0 });
      blocks.push({ id: 'pipe-3', x: 2100, y: 320, width: 60, height: 120, type: 'pipe', bounceY: 0 });
    } else if (id === 3) {
      blocks.push({ id: 'pipe-1', x: 300, y: 340, width: 60, height: 100, type: 'pipe', bounceY: 0 });
      blocks.push({ id: 'pipe-2', x: 1300, y: 340, width: 60, height: 100, type: 'pipe', bounceY: 0 });
    }

    // 3. Add Custom bricks & Question boxes
    const addBrickRow = (startX: number, count: number, y: number, layoutPattern: ('brick' | 'question' | 'mushroom')[]) => {
      for (let idx = 0; idx < count; idx++) {
        const bx = startX + idx * blockWidth;
        const pattern = layoutPattern[idx % layoutPattern.length];
        
        let blockType: any = 'brick';
        let bContent: any = 'coin';

        if (pattern === 'question') {
          blockType = 'question';
          bContent = 'coin';
        } else if (pattern === 'mushroom') {
          blockType = 'question';
          bContent = 'mushroom';
        }

        blocks.push({
          id: `brick-${bx}-${y}`,
          x: bx,
          y,
          width: blockWidth,
          height: blockHeight,
          type: blockType,
          content: bContent,
          bounceY: 0
        });
      }
    };

    if (id === 1) {
      addBrickRow(300, 3, 280, ['brick', 'question', 'brick']);
      addBrickRow(700, 5, 280, ['brick', 'question', 'brick', 'mushroom', 'brick']);
      addBrickRow(1200, 4, 240, ['question', 'brick', 'question', 'brick']);
      // stairs structure
      for (let r = 0; r < 4; r++) {
        for (let c = r; c < 4; c++) {
          blocks.push({ id: `stair-1-${r}-${c}`, x: 1500 + c * blockWidth, y: 440 - (4 - r) * blockHeight, width: blockWidth, height: blockHeight, type: 'brick', bounceY: 0 });
        }
      }
      addBrickRow(2000, 4, 280, ['question', 'brick', 'brick', 'question']);
    } else if (id === 2) {
      addBrickRow(250, 4, 300, ['brick', 'mushroom', 'brick', 'question']);
      addBrickRow(600, 3, 260, ['question', 'question', 'question']);
      addBrickRow(950, 4, 280, ['brick', 'question', 'brick', 'brick']);
      // floating underworld platforms
      addBrickRow(1350, 3, 220, ['brick', 'question', 'brick']);
      addBrickRow(1800, 5, 260, ['brick', 'brick', 'mushroom', 'brick', 'brick']);
      addBrickRow(2250, 4, 300, ['question', 'brick', 'brick', 'question']);
    } else if (id === 3) {
      // Castles have floating brick pathways over lava
      addBrickRow(350, 2, 280, ['question', 'brick']);
      addBrickRow(500, 3, 240, ['brick', 'mushroom', 'brick']);
      addBrickRow(750, 4, 280, ['brick', 'question', 'brick', 'question']);
      addBrickRow(1000, 4, 220, ['brick', 'brick', 'brick', 'brick']);
      addBrickRow(1400, 5, 260, ['question', 'brick', 'question', 'brick', 'question']);
      addBrickRow(1800, 3, 220, ['brick', 'mushroom', 'brick']);
      addBrickRow(2200, 4, 280, ['brick', 'question', 'question', 'brick']);
    }

    // 4. Pole flag & Castle ending (Flagpole placed at length - 250px)
    blocks.push({ id: 'flagpole', x: totalLength - 280, y: 160, width: 8, height: 280, type: 'flagpole', bounceY: 0 });
    // Castle steps / portal
    for (let h = 0; h < 3; h++) {
      for (let col = h; col < 3; col++) {
        blocks.push({ id: `stair-end-${h}-${col}`, x: (totalLength - 200) + col * blockWidth, y: 440 - (3 - h) * blockHeight, width: blockWidth, height: blockHeight, type: 'brick', bounceY: 0 });
      }
    }
    blocks.push({ id: 'finish-castle', x: totalLength - 100, y: 320, width: 100, height: 120, type: 'castle', bounceY: 0 });

    // 5. Populate Enemies based on level difficulty
    const enemies: EnemyEntity[] = [];
    const addEnemy = (ex: number, ey: number, etype: 'goomba' | 'koopa' = 'goomba') => {
      enemies.push({
        id: `enemy-${ex}-${etype}`,
        x: ex,
        y: ey,
        vx: etype === 'goomba' ? -1.2 : -1.5,
        vy: 0,
        width: 32,
        height: etype === 'goomba' ? 32 : 44,
        type: etype,
        state: 'walk',
        facing: 'left',
        animationFrame: 0,
        deathTimer: 0
      });
    };

    if (id === 1) {
      addEnemy(450, 390, 'goomba');
      addEnemy(750, 390, 'goomba');
      addEnemy(1150, 390, 'goomba');
      addEnemy(1400, 390, 'goomba');
      addEnemy(1950, 390, 'goomba');
      addEnemy(2200, 390, 'goomba');
    } else if (id === 2) {
      addEnemy(350, 390, 'goomba');
      addEnemy(550, 390, 'goomba');
      addEnemy(880, 200, 'koopa'); // On dynamic bricks
      addEnemy(1150, 390, 'goomba');
      addEnemy(1500, 390, 'goomba');
      addEnemy(2000, 390, 'koopa');
      addEnemy(2300, 390, 'goomba');
    } else if (id === 3) {
      addEnemy(420, 220, 'goomba');
      addEnemy(650, 390, 'koopa');
      addEnemy(800, 220, 'goomba');
      addEnemy(1250, 390, 'goomba');
      addEnemy(1500, 200, 'koopa');
      addEnemy(1750, 390, 'goomba');
      addEnemy(2100, 390, 'koopa');
      addEnemy(2500, 390, 'goomba');
    }

    // Assign refs
    blocksRef.current = blocks;
    enemiesRef.current = enemies;
    itemsRef.current = [];
    particlesRef.current = [];
    lasersRef.current = [];
  };

  const startGame = () => {
    // Resume audio synth if requested
    synth.playCoin();
    setGameState(prev => ({ ...prev, status: 'playing' }));
    startTimer();
    
    // Boot gameloop if not active
    if (!requestRef.current) {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  };

  const pauseGame = () => {
    stopTimer();
    setGameState(prev => ({ ...prev, status: 'paused' }));
  };

  const resumeGame = () => {
    setGameState(prev => ({ ...prev, status: 'playing' }));
    startTimer();
  };

  const restartGame = () => {
    generateLevel(gameState.currentLevelId);
    setGameState(prev => ({
      ...prev,
      lives: prev.lives <= 0 ? 3 : prev.lives,
      score: 0,
      coins: 0,
      timeRemaining: 300,
      status: 'playing',
      powerup: 'small',
      rayGunShots: 10
    }));
    startTimer();
    // Boot gameloop if not active
    if (!requestRef.current) {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  };

  const shootLaser = () => {
    if (gameStateRef.current.status !== 'playing') return;
    if (gameStateRef.current.rayGunShots <= 0) return;

    // Decrement ammunition
    setGameState(prev => ({
      ...prev,
      rayGunShots: Math.max(0, prev.rayGunShots - 1)
    }));

    const p = playerRef.current;
    // Sound effect
    synth.playLaser();

    // Spawn a laser beam projectile
    // Face direction
    const lvx = p.facing === 'left' ? -10 : 10;
    // Position it nicely in front of Mario
    const lx = p.facing === 'left' ? p.x - 16 : p.x + p.width;
    const ly = p.y + p.height / 2 - 4; // Vertically centered

    lasersRef.current.push({
      id: `laser-${Date.now()}-${Math.random()}`,
      x: lx,
      y: ly,
      vx: lvx,
      vy: 0,
      width: 16,
      height: 8,
      color: '#06b6d4' // beautiful cyan ray color
    });

    // Also spawn a tiny flash particle effect at Mario's hand
    for (let i = 0; i < 4; i++) {
      particlesRef.current.push({
        x: lx,
        y: ly + 4,
        vx: lvx * 0.2 + (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 3,
        size: Math.random() * 3 + 2,
        color: '#22d3ee',
        life: 0,
        maxLife: 15
      });
    }
  };

  // Keyboard controls effect to handle single listener binding and cleanup cleanly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysRef.current[key] = true;

      // Prevent scrolling keys in iframe
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }

      if (gameStateRef.current.status === 'playing') {
        if (key === 'f' || key === 'x' || key === 'shift') {
          shootLaser();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Virtual buttons event triggers for mobile layout
  const handleVirtualPress = (action: string) => {
    if (action === 'left') {
      keysRef.current['a'] = true;
      keysRef.current['arrowleft'] = true;
    } else if (action === 'right') {
      keysRef.current['d'] = true;
      keysRef.current['arrowright'] = true;
    } else if (action === 'jump') {
      keysRef.current['w'] = true;
      keysRef.current['arrowup'] = true;
      keysRef.current[' '] = true;
    } else if (action === 'crouch') {
      keysRef.current['s'] = true;
      keysRef.current['arrowdown'] = true;
    }
  };

  const handleVirtualRelease = (action: string) => {
    if (action === 'left') {
      keysRef.current['a'] = false;
      keysRef.current['arrowleft'] = false;
    } else if (action === 'right') {
      keysRef.current['d'] = false;
      keysRef.current['arrowright'] = false;
    } else if (action === 'jump') {
      keysRef.current['w'] = false;
      keysRef.current['arrowup'] = false;
      keysRef.current[' '] = false;
    } else if (action === 'crouch') {
      keysRef.current['s'] = false;
      keysRef.current['arrowdown'] = false;
    }
  };

  // Particle creator for fun visuals (breaking blocks, stomping Goombas, rising Castle lava bubbles)
  const spawnBreakParticles = (x: number, y: number, color: string = '#d97706') => {
    for (let i = 0; i < 6; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 6,
        vy: -Math.random() * 5 - 2,
        size: Math.random() * 5 + 3,
        color,
        life: 0,
        maxLife: 30 + Math.random() * 20
      });
    }
  };

  // Handles Mario taking damage or hitting boundaries
  const handlePlayerDeath = (instant: boolean = false) => {
    if (gameStateRef.current.status !== 'playing') return;

    stopTimer();
    synth.playDeath();

    // Trigger visual particles
    spawnBreakParticles(playerRef.current.x + 16, playerRef.current.y + 16, '#ef4444');

    const nextLives = gameStateRef.current.lives - 1;
    const gameStatus: GameStatus = nextLives <= 0 ? 'gameover' : 'playing';

    // Call onFinishLevel outside of setGameState callback to prevent scheduling cycles
    onFinishLevel(gameStateRef.current.score, gameStateRef.current.coins, gameStateRef.current.timeRemaining, false, true);

    // Reset level elements
    setTimeout(() => {
      if (nextLives > 0) {
        generateLevel(gameStateRef.current.currentLevelId);
        startTimer();
      }
    }, 1500);

    setGameState(prev => {
      return {
        ...prev,
        lives: nextLives,
        powerup: 'small',
        status: gameStatus
      };
    });
  };

  const handleScoreReward = (amount: number) => {
    setGameState(prev => ({ ...prev, score: prev.score + amount }));
  };

  const handleCoinCollect = () => {
    synth.playCoin();
    setGameState(prev => {
      const nextCoins = prev.coins + 1;
      const scoreBonus = 100;
      return {
        ...prev,
        coins: nextCoins,
        score: prev.score + scoreBonus,
        rayGunShots: prev.rayGunShots + 10
      };
    });
  };

  const handlePowerupCollect = (itemType: 'mushroom') => {
    synth.playPowerup();
    setGameState(prev => {
      const scoreBonus = 500;
      if (itemType === 'mushroom' && prev.powerup === 'small') {
        const p = playerRef.current;
        p.height = 48;
        p.y -= 16; // Lift player so they don't clip floor
        return {
          ...prev,
          powerup: 'super',
          score: prev.score + scoreBonus
        };
      }
      return {
        ...prev,
        score: prev.score + scoreBonus
      };
    });
  };

  // Check simple bounding-box colliders with optional axis-specific insets/padding
  const checkCollision = (
    r1: { x: number, y: number, width: number, height: number },
    r2: { x: number, y: number, width: number, height: number },
    insetX = 0,
    insetY = 0
  ) => {
    return (r1.x + insetX) < (r2.x + r2.width) &&
           (r1.x + r1.width - insetX) > r2.x &&
           (r1.y + insetY) < (r2.y + r2.height) &&
           (r1.y + r1.height - insetY) > r2.y;
  };

  // The central update-and-render recursion loop
  const gameLoop = () => {
    // Only run if playing inside the view
    const canvas = canvasRef.current;
    if (!canvas) {
      requestRef.current = requestAnimationFrame(gameLoop);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (gameStateRef.current.status === 'playing') {
      updateGamePhysics();
    }

    drawGameScene(ctx);

    requestRef.current = requestAnimationFrame(gameLoop);
  };

  const updateGamePhysics = () => {
    const p = playerRef.current;
    
    // Keyboard controller inputs mapping
    const keyLeft = keysRef.current['a'] || keysRef.current['arrowleft'];
    const keyRight = keysRef.current['d'] || keysRef.current['arrowright'];
    const keyJump = keysRef.current['w'] || keysRef.current['arrowup'] || keysRef.current[' '];
    const keyCrouch = keysRef.current['s'] || keysRef.current['arrowdown'];

    // 1. Invulnerability frames countdown
    if (p.invulnFrames > 0) p.invulnFrames--;

    // 2. Jumping inertia and Double Jump logic
    const jumpPressedThisFrame = keyJump && !lastJumpKeyPressedRef.current;

    if (keyJump) {
      if (p.isGrounded && !p.isJumping) {
        synth.playJump();
        p.vy = -11.5; // Jump strength
        p.isGrounded = false;
        p.isJumping = true;
        p.doubleJumpsLeft = 1;
      } else if (jumpPressedThisFrame && !p.isGrounded && p.doubleJumpsLeft > 0) {
        synth.playJump();
        p.vy = -10.5; // Double jump strength
        p.doubleJumpsLeft = 0;
        p.isJumping = true;

        // Cyber cyan particle splash at feet
        for (let i = 0; i < 8; i++) {
          particlesRef.current.push({
            x: p.x + p.width / 2,
            y: p.y + p.height,
            vx: (Math.random() - 0.5) * 6,
            vy: Math.random() * 2 + 1,
            size: Math.random() * 4 + 3,
            color: '#22d3ee', // Cyan flash energy
            life: 0,
            maxLife: 20
          });
        }
      }
    } else {
      p.isJumping = false;
    }

    lastJumpKeyPressedRef.current = !!keyJump;

    // Crouching logic with vertical height adjustment to keep the player's bottom aligned perfectly with the ground
    const targetHeight = keyCrouch && p.isGrounded
      ? (gameStateRef.current.powerup === 'super' ? 32 : 24)
      : (gameStateRef.current.powerup === 'super' ? 48 : 32);

    if (p.height !== targetHeight) {
      const heightDiff = p.height - targetHeight;
      p.y += heightDiff; // Offset feet upwards or downwards to align with the solid floor
      p.height = targetHeight;
    }
    p.isCrouching = keyCrouch && p.isGrounded;

    // Gliding tracking & action triggers in the air
    const aPressedThisFrame = (keysRef.current['a'] || keysRef.current['arrowleft']) && !lastAKeyPressedRef.current;
    
    if (p.isGrounded) {
      aPressedCountInAirRef.current = 0;
      isGlidingRef.current = false;
    } else {
      if (aPressedThisFrame) {
        aPressedCountInAirRef.current++;
        isGlidingRef.current = true;
        synth.playGlide();

        // Small RACCOON FLUTTER altitude helper lift when tapping
        if (p.vy > -1.0) {
          p.vy = -1.5;
        }

        // Feather wing sparks at Mario's shoulders/sides
        for (let i = 0; i < 4; i++) {
          particlesRef.current.push({
            x: p.x + (p.facing === 'right' ? 0 : p.width),
            y: p.y + p.height / 2 + (Math.random() - 0.5) * 8,
            vx: (p.facing === 'right' ? -2.5 : 2.5) + (Math.random() - 0.5) * 1.5,
            vy: -0.5 - Math.random() * 2,
            size: Math.random() * 4 + 2,
            color: '#fbbf24', // cute golden spark
            life: 0,
            maxLife: 20
          });
        }
      }
    }
    lastAKeyPressedRef.current = !!(keysRef.current['a'] || keysRef.current['arrowleft']);

    // 3. Left/Right speed modifiers
    const speedLimit = p.isCrouching ? 1.5 : 4.0;
    const accel = 0.35;
    const friction = 0.85;

    if (keyLeft && !keyRight) {
      p.vx -= accel;
      if (p.vx < -speedLimit) p.vx = -speedLimit;
      p.facing = 'left';
    } else if (keyRight && !keyLeft) {
      p.vx += accel;
      if (p.vx > speedLimit) p.vx = speedLimit;
      p.facing = 'right';
    } else {
      p.vx *= friction;
    }

    // Apply gravity (reduced or capped if gliding)
    if (isGlidingRef.current && !p.isGrounded) {
      p.vy += 0.12; // gentle float gravity
      if (p.vy > 1.2) {
        p.vy = 1.2; // limited terminal descent speed for gliding
      }

      // Air flow cloud trail below feet
      if (Math.random() < 0.2) {
        particlesRef.current.push({
          x: p.x + p.width / 2 + (Math.random() - 0.5) * 12,
          y: p.y + p.height - 4,
          vx: (Math.random() - 0.5) * 1.5,
          vy: Math.random() * 0.5 + 0.5,
          size: Math.random() * 3 + 2,
          color: '#bae6fd', // light blue cloud drift
          life: 0,
          maxLife: 15
        });
      }
    } else {
      p.vy += 0.52; // standard gravity weight
    }
    if (p.vy > 12) p.vy = 12; // Terminal fall velocity

    // Update block bounce offset animations
    blocksRef.current.forEach((block) => {
      if (block.bounceY !== 0) {
        block.bounceY += 1.5;
        if (block.bounceY >= 0) block.bounceY = 0;
      }
    });

    // Horizontal Movement & Collisions
    p.x += p.vx;

    // Constrain to left side boundary
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    }

    blocksRef.current.forEach((block) => {
      if (['flagpole', 'castle', 'lava'].includes(block.type)) return;

      // Use a vertical inset of 4px to avoid horizontal collision checks on floor/ceilings
      if (checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, block, 0, 4)) {
        if (p.vx > 0) {
          p.x = block.x - p.width;
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = block.x + block.width;
          p.vx = 0;
        }
      }
    });

    // Vertical Movement & Collisions
    p.y += p.vy;

    // Falling lower than the map height equals death
    if (p.y > 500) {
      handlePlayerDeath(true);
      return;
    }

    p.isGrounded = false;

    blocksRef.current.forEach((block) => {
      if (['flagpole', 'castle', 'lava'].includes(block.type)) return;

      // Use a horizontal inset of 2px to avoid getting stuck on corners or block edges
      if (checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, block, 2, 0)) {
        if (p.vy > 0) { // Land on top of block
          p.y = block.y - p.height;
          p.vy = 0;
          p.isGrounded = true;
          p.doubleJumpsLeft = 1; // reset double jumps
        } else if (p.vy < 0) { // Hit from below
          p.y = block.y + block.height;
          p.vy = 0.5; // bounce down
          handleBlockHit(block);
        }
      }
    });

    // 5. Sensor/Goal markers checker
    blocksRef.current.forEach((block) => {
      // Lava checks
      if (block.type === 'lava' && checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, block)) {
        handlePlayerDeath(true);
        return;
      }

      // Flagpole Goal reached
      if (block.type === 'flagpole' && checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, block)) {
        handleLevelVictory();
      }
    });

    // 6. Spawn Item entities movement & collision loops
    const activeItems = [...itemsRef.current];
    activeItems.forEach((item) => {
      if (item.isCollected) return;

      if (item.type === 'mushroom') {
        // Mushrooms slide on floors
        item.vy += 0.45;
        item.x += item.vx;
        item.y += item.vy;

        // Block bounces
        blocksRef.current.forEach((block) => {
          if (['flagpole', 'castle', 'lava'].includes(block.type)) return;
          if (checkCollision({ x: item.x, y: item.y, width: item.width, height: item.height }, block)) {
            const overlapX = Math.min(item.x + item.width, block.x + block.width) - Math.max(item.x, block.x);
            const overlapY = Math.min(item.y + item.height, block.y + block.height) - Math.max(item.y, block.y);

            if (overlapX > overlapY) {
              if (item.vy > 0) {
                item.y = block.y - item.height;
                item.vy = 0;
              }
            } else {
              item.vx *= -1; // Change movement direction
              item.x += item.vx;
            }
          }
        });
      }

      // Check player capture
      if (checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, item)) {
        item.isCollected = true;
        if (item.type === 'coin') {
          handleCoinCollect();
        } else if (item.type === 'mushroom') {
          handlePowerupCollect('mushroom');
        }
      }
    });
    itemsRef.current = activeItems.filter(i => !i.isCollected);

    // 7. Enemy loop (Pathes, block bounds, player collisions stomp vs damage)
    const activeEnemies = [...enemiesRef.current];
    activeEnemies.forEach((enemy) => {
      if (enemy.state === 'dead' || enemy.state === 'flat') {
        if (enemy.state === 'flat') {
          enemy.deathTimer--;
          if (enemy.deathTimer <= 0) enemy.state = 'dead';
        }
        return;
      }

      // Gravitate
      enemy.vy += 0.45;
      enemy.x += enemy.vx;
      enemy.y += enemy.vy;

      // Enemy vs Blocks collisions
      blocksRef.current.forEach((block) => {
        if (['flagpole', 'castle', 'lava'].includes(block.type)) return;
        if (checkCollision({ x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height }, block)) {
          const overlapX = Math.min(enemy.x + enemy.width, block.x + block.width) - Math.max(enemy.x, block.x);
          const overlapY = Math.min(enemy.y + enemy.height, block.y + block.height) - Math.max(enemy.y, block.y);

          if (overlapX > overlapY) {
            if (enemy.vy > 0) {
              enemy.y = block.y - enemy.height;
              enemy.vy = 0;
            }
          } else {
            enemy.vx *= -1; // bounce back
            enemy.facing = enemy.vx > 0 ? 'right' : 'left';
            enemy.x += enemy.vx;
          }
        }
      });

      // Enemy vs Player interactions
      if (checkCollision({ x: p.x, y: p.y, width: p.width, height: p.height }, enemy)) {
        if (p.vy > 0.1 && p.y + p.height - p.vy <= enemy.y + 12) {
          // Stomped on the head!
          synth.playStomp();
          p.vy = -7.5; // bounce Mario high
          enemy.state = 'flat';
          enemy.deathTimer = 30; // 30 frames animation
          enemy.vx = 0;
          handleScoreReward(200);
          spawnBreakParticles(enemy.x + 16, enemy.y + 16, '#c2410c');
        } else {
          // Hit Player
          if (p.invulnFrames <= 0) {
            if (gameStateRef.current.powerup === 'super') {
              synth.playStomp(); // trigger a bump synth
              setGameState(prev => ({ ...prev, powerup: 'small' }));
              p.height = 32;
              p.invulnFrames = 90; // 1.5 seconds invuln
              // Spawn shield-broke particles
              spawnBreakParticles(p.x + 16, p.y + 16, '#fddf47');
            } else {
              handlePlayerDeath(false);
            }
          }
        }
      }
    });
    enemiesRef.current = activeEnemies.filter(e => e.state !== 'dead');

    // 8. Visual Particles decay
    const activeParticles = [...particlesRef.current];
    activeParticles.forEach((part) => {
      part.x += part.vx;
      part.y += part.vy;
      part.vy += 0.18; // particle gravity
      part.life++;
    });
    particlesRef.current = activeParticles.filter(p => p.life < p.maxLife);

    // 9. Keep camera aligned over player (center screen, scrolling scrollable layout)
    const targetCamX = p.x - 240;
    const maxCamX = activeLevel.length - 640;
    cameraXRef.current += (targetCamX - cameraXRef.current) * 0.1;
    if (cameraXRef.current < 0) cameraXRef.current = 0;
    if (cameraXRef.current > maxCamX) cameraXRef.current = maxCamX;

    // 10. Lasers movement and collision update
    const activeLasers = [...lasersRef.current];
    const remainingLasers: LaserEntity[] = [];

    activeLasers.forEach((laser) => {
      laser.x += laser.vx;
      laser.y += laser.vy;

      let collided = false;

      // Check collision with blocks
      for (let i = 0; i < blocksRef.current.length; i++) {
        const block = blocksRef.current[i];
        if (['flagpole', 'castle', 'lava'].includes(block.type)) continue;

        if (checkCollision({ x: laser.x, y: laser.y, width: laser.width, height: laser.height }, block)) {
          collided = true;
          // Destructible bricks
          if (block.type === 'brick') {
            blocksRef.current = blocksRef.current.filter(b => b.id !== block.id);
            spawnBreakParticles(block.x + 20, block.y + 20, '#b45309');
            synth.playStomp();
            handleScoreReward(50);
          } else if (block.type === 'question') {
            block.bounceY = -5;
          }
          
          // Spawn laser sparks
          for (let k = 0; k < 6; k++) {
            particlesRef.current.push({
              x: laser.x + (laser.vx > 0 ? laser.width : 0),
              y: laser.y + 4,
              vx: (Math.random() - 0.5) * 4 - laser.vx * 0.1,
              vy: (Math.random() - 0.5) * 4,
              size: Math.random() * 3 + 1,
              color: '#22d3ee',
              life: 0,
              maxLife: 20
            });
          }
          break;
        }
      }

      // If no block collision, check with enemies
      if (!collided) {
        for (let i = 0; i < enemiesRef.current.length; i++) {
          const enemy = enemiesRef.current[i];
          if (enemy.state === 'dead' || enemy.state === 'flat') continue;

          if (checkCollision({ x: laser.x, y: laser.y, width: laser.width, height: laser.height }, enemy)) {
            collided = true;
            
            synth.playStomp();
            enemy.state = 'flat';
            enemy.deathTimer = 25;
            enemy.vx = 0;
            handleScoreReward(250); // rewarding laser power points!
            
            // Spawn electric cyan splat particles
            for (let k = 0; k < 8; k++) {
              particlesRef.current.push({
                x: enemy.x + 16,
                y: enemy.y + 16,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5 - 2,
                size: Math.random() * 4 + 2,
                color: '#22d3ee',
                life: 0,
                maxLife: 25
              });
            }
            break;
          }
        }
      }

      // Keep laser if inside world boundaries and not collided
      if (!collided && laser.x >= cameraXRef.current - 100 && laser.x <= cameraXRef.current + 740) {
        remainingLasers.push(laser);
      }
    });

    lasersRef.current = remainingLasers;
  };

  // Triggers when landing bottom on blocks
  const handleBlockHit = (block: BlockEntity) => {
    if (block.type === 'question') {
      block.type = 'empty-question';
      block.bounceY = -8; // punch animation
      
      const px = block.x;
      const py = block.y - 28;

      if (block.content === 'coin') {
        // Spawn bounce Coin item
        itemsRef.current.push({
          id: `item-coin-${Date.now()}`,
          x: px + 10,
          y: py,
          vx: 0,
          vy: -6,
          width: 20,
          height: 20,
          type: 'coin',
          bounceY: 0,
          isCollected: false
        });
        synth.playCoin();
      } else if (block.content === 'mushroom') {
        // Spawn actual slides Mushroom
        itemsRef.current.push({
          id: `item-shroom-${Date.now()}`,
          x: px + 4,
          y: py,
          vx: 1.2,
          vy: -3.5,
          width: 32,
          height: 32,
          type: 'mushroom',
          bounceY: 0,
          isCollected: false
        });
        synth.playPowerup();
      }
      handleScoreReward(150);
    } else if (block.type === 'brick') {
      block.bounceY = -5;
      synth.playStomp(); // high knock sound
      if (gameStateRef.current.powerup === 'super') {
        // Break brick completely!
        blocksRef.current = blocksRef.current.filter(b => b.id !== block.id);
        spawnBreakParticles(block.x + 20, block.y + 20, '#b45309');
        handleScoreReward(50);
      }
    }
  };

  // Goal level completed triggers
  const handleLevelVictory = () => {
    if (gameStateRef.current.status !== 'playing') return;

    stopTimer();
    synth.playLevelClear();
    
    // Animate fireworks particles
    for (let f = 0; f < 3; f++) {
      setTimeout(() => {
        const randX = playerRef.current.x + (Math.random() - 0.5) * 300;
        spawnBreakParticles(randX, 100 + Math.random() * 100, '#eab308');
        spawnBreakParticles(randX + 40, 150 + Math.random() * 50, '#3b82f6');
      }, f * 300);
    }

    const timeRemaining = gameStateRef.current.timeRemaining;
    const currentScore = gameStateRef.current.score;
    const coins = gameStateRef.current.coins;
    const timeBonus = timeRemaining * 10;
    const finalScore = currentScore + timeBonus + 1000; // completion bonus

    // Call onFinishLevel outside of setGameState callback to prevent scheduling cycles
    onFinishLevel(finalScore, coins, timeRemaining, true, false);

    setGameState(prev => {
      return {
        ...prev,
        score: prev.score + timeBonus + 1000,
        timeRemaining: prev.timeRemaining,
        status: 'levelcomplete'
      };
    });
  };

  // Core Canvas Render loop helpers
  const drawGameScene = (ctx: CanvasRenderingContext2D) => {
    const camX = cameraXRef.current;

    // 1. Clear background
    ctx.fillStyle = activeLevel.bgColor;
    ctx.fillRect(0, 0, 640, 480);

    // Decorative layered background parallax clouds and stars depending on themes
    if (activeLevel.theme === 'grassland') {
      // drawing green decorative mountains
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(100 - camX * 0.2, 440);
      ctx.lineTo(250 - camX * 0.2, 280);
      ctx.lineTo(400 - camX * 0.2, 440);
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(300 - camX * 0.25, 440);
      ctx.lineTo(500 - camX * 0.25, 230);
      ctx.lineTo(700 - camX * 0.25, 440);
      ctx.fill();

      // Clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(150 - camX * 0.4, 100, 30, 0, Math.PI * 2);
      ctx.arc(180 - camX * 0.4, 90, 40, 0, Math.PI * 2);
      ctx.arc(210 - camX * 0.4, 100, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(500 - camX * 0.4, 140, 25, 0, Math.PI * 2);
      ctx.arc(530 - camX * 0.4, 130, 35, 0, Math.PI * 2);
      ctx.arc(560 - camX * 0.4, 140, 25, 0, Math.PI * 2);
      ctx.fill();
    } else if (activeLevel.theme === 'underworld') {
      // Cave stone background layout
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 640, 480);
      
      // Draw arches
      ctx.fillStyle = '#1f2937';
      for (let arch = 0; arch < 5; arch++) {
        ctx.beginPath();
        ctx.arc((arch * 300) - camX * 0.15, 260, 100, Math.PI, 0);
        ctx.stroke();
      }
    } else if (activeLevel.theme === 'castle') {
      // Lava sparks / bubbles background
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, 640, 480);

      // Random sparks decoration
      ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
      for (let sp = 0; sp < 15; sp++) {
        const sx = (sp * 85 + Date.now() * 0.03) % 700 - camX;
        const sy = 400 - (sp * 25 + Date.now() * 0.02) % 350;
        ctx.fillRect(sx, sy, 4 + (sp % 4), 4 + (sp % 4));
      }
    }

    // 2. Draw blocks
    blocksRef.current.forEach((block) => {
      // Only draw what's block inside the screen window
      if (block.x + block.width < camX || block.x > camX + 640) return;

      const bx = block.x - camX;
      const by = block.y + block.bounceY;

      if (block.type === 'ground') {
        // Draw solid floor tiles
        ctx.fillStyle = activeLevel.theme === 'grassland' ? '#78350f' : activeLevel.theme === 'underworld' ? '#1f2937' : '#292524';
        ctx.fillRect(bx, by, block.width, block.height);
        // Grass top overlay
        ctx.fillStyle = activeLevel.theme === 'grassland' ? '#22c55e' : activeLevel.theme === 'underworld' ? '#3b82f6' : '#991b1b';
        ctx.fillRect(bx, by, block.width, 10);
        // Grid pattern
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.strokeRect(bx, by, block.width, block.height);
      } else if (block.type === 'brick') {
        // Brick tile pattern color
        ctx.fillStyle = activeLevel.theme === 'grassland' ? '#b45309' : activeLevel.theme === 'underworld' ? '#374151' : '#78716c';
        ctx.fillRect(bx, by, block.width, block.height);
        // Brick rows details
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, block.width, block.height);
        ctx.beginPath();
        ctx.moveTo(bx, by + 13); ctx.lineTo(bx + block.width, by + 13);
        ctx.moveTo(bx, by + 27); ctx.lineTo(bx + block.width, by + 27);
        // Columns
        ctx.moveTo(bx + 10, by); ctx.lineTo(bx + 10, by + 13);
        ctx.moveTo(bx + 30, by); ctx.lineTo(bx + 30, by + 13);
        ctx.moveTo(bx + 20, by + 13); ctx.lineTo(bx + 20, by + 27);
        ctx.moveTo(bx + 15, by + 27); ctx.lineTo(bx + 15, by + 40);
        ctx.stroke();
      } else if (block.type === 'question') {
        // Bouncing shining orange Question block
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx, by, block.width, block.height);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, block.width, block.height);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('?', bx + 20, by + 28);
      } else if (block.type === 'empty-question') {
        // Used and emptied block
        ctx.fillStyle = '#78350f';
        ctx.fillRect(bx, by, block.width, block.height);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, block.width, block.height);
      } else if (block.type === 'pipe') {
        // Safe green vertical structural pipe body
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(bx, by, block.width, block.height);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, block.width, block.height);
        // Highlight shine
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(bx + 8, by, 12, block.height);
      } else if (block.type === 'flagpole') {
        // Ending Level Flag line
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx, by, block.width, block.height);
        // Ball tip
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx + 4, by, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // Flag drawing sliding
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx - 32, by + 40, 32, 24);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - 16, by + 52, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (block.type === 'castle') {
        // Elegant finish castle silhouette
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(bx, by, block.width, block.height);
        // Brick peaks
        ctx.fillStyle = '#27272a';
        ctx.fillRect(bx, by - 15, 25, 15);
        ctx.fillRect(bx + 38, by - 15, 24, 15);
        ctx.fillRect(bx + 75, by - 15, 25, 15);
        // Doorway
        ctx.fillStyle = '#18181b';
        ctx.fillRect(bx + 30, by + 60, 40, 60);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(bx, by, block.width, block.height);
      } else if (block.type === 'lava') {
        // Active boiling hot magma
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx, by, block.width, block.height);
        // Wave pattern
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(bx + 10, by, 6, 0, Math.PI, true);
        ctx.arc(bx + 30, by, 6, 0, Math.PI, true);
        ctx.fill();
      }
    });

    // 3. Draw Items (Coins & Mushrooms bounce)
    itemsRef.current.forEach((item) => {
      const ix = item.x - camX;
      const iy = item.y;
      if (ix + item.width < 0 || ix > 640) return;

      if (item.type === 'coin') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(ix + 10, iy + 10, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (item.type === 'mushroom') {
        // Red and White shiny Super Mushroom power-up
        ctx.fillStyle = '#ef4444'; // Cap background
        ctx.beginPath();
        ctx.arc(ix + 16, iy + 14, 16, Math.PI, 0); // half circle cap
        ctx.fill();
        // Dots
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ix + 16, iy + 6, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ix + 7, iy + 11, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ix + 25, iy + 11, 3.5, 0, Math.PI * 2); ctx.fill();

        // Mushroom base stem
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(ix + 8, iy + 14, 16, 18);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(ix + 8, iy + 14, 16, 18);
      }
    });

    // 4. Draw Active Enemy Entities
    enemiesRef.current.forEach((enemy) => {
      const ex = enemy.x - camX;
      const ey = enemy.y;
      if (ex + enemy.width < 0 || ex > 640) return;

      if (enemy.type === 'goomba') {
        if (enemy.state === 'flat') {
          // Flattened squish goomba
          ctx.fillStyle = '#9a3412';
          ctx.fillRect(ex, ey + 24, 32, 8);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.strokeRect(ex, ey + 24, 32, 8);
        } else {
          // Standing Goomba
          ctx.fillStyle = '#c2410c'; // Mushroom umbrella
          ctx.beginPath();
          ctx.arc(ex + 16, ey + 14, 16, Math.PI, 0);
          ctx.fill();
          ctx.lineTo(ex + 32, ey + 26);
          ctx.lineTo(ex, ey + 26);
          ctx.fill();

          // Under-body face stem
          ctx.fillStyle = '#fed7aa';
          ctx.fillRect(ex + 6, ey + 20, 20, 12);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2;
          ctx.strokeRect(ex + 6, ey + 20, 20, 12);

          // Eyes
          ctx.fillStyle = '#000000';
          ctx.fillRect(ex + 10, ey + 15, 3, 5);
          ctx.fillRect(ex + 19, ey + 15, 3, 5);
        }
      } else if (enemy.type === 'koopa') {
        // Red or green turtle layout
        ctx.fillStyle = '#eab308'; // Turtle body skin
        ctx.fillRect(ex + 6, ey + 18, 20, 26);
        
        ctx.fillStyle = '#16a34a'; // Shell
        ctx.beginPath();
        ctx.ellipse(ex + 16, ey + 25, 12, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#14532d';
        ctx.stroke();

        if (enemy.state === 'walk') {
          // Cute dynamic head neck
          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.arc(ex + 16, ey + 10, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000000';
          ctx.fillRect(ex + 16, ey + 6, 2, 4);
        }
      }
    });

    // 5. Draw Particles
    particlesRef.current.forEach((part) => {
      ctx.fillStyle = part.color;
      ctx.globalAlpha = 1.0 - (part.life / part.maxLife);
      ctx.fillRect(part.x - camX, part.y, part.size, part.size);
    });
    ctx.globalAlpha = 1.0; // restore

    // 5.5 Draw Lasers
    lasersRef.current.forEach((laser) => {
      const lx = laser.x - camX;
      const ly = laser.y;
      if (lx + laser.width < 0 || lx > 640) return;

      // Outer cyan shell
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(lx, ly, laser.width, laser.height);

      // Inner glowing core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx + 2, ly + 2, laser.width - 4, laser.height - 4);
    });

    // 6. Draw Player (MARIO HERO sprites)
    const p = playerRef.current;
    
    // Flickers player during brief invulnerability damage frames
    if (p.invulnFrames === 0 || Math.floor(p.invulnFrames / 4) % 2 === 0) {
      const px = p.x - camX;
      const py = p.y;

      const skinColor = '#fdba74'; // Soft Peach
      const suitColor = player.avatar_url === 'luigi' ? '#10b981' : player.avatar_url === 'peach' ? '#f472b6' : player.avatar_url === 'bowser' ? '#eab308' : player.avatar_url === 'toad' ? '#3b82f6' : '#ef4444'; // Red suit
      const secondaryColor = player.avatar_url === 'luigi' ? '#064e3b' : player.avatar_url === 'peach' ? '#ffffff' : player.avatar_url === 'bowser' ? '#c2410c' : player.avatar_url === 'toad' ? '#ef4444' : '#7f1d1d'; // Overalls

      ctx.save();
      
      // Face direction flip simulation
      if (p.facing === 'left') {
        ctx.translate(px + p.width, py);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(px, py);
      }

      // Draw Cap / Crown
      ctx.fillStyle = suitColor;
      ctx.fillRect(4, 0, 24, 7);
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(10, 0, 12, 4); // Peak

      // Head / Face
      ctx.fillStyle = skinColor;
      ctx.fillRect(6, 6, 20, 14);

      // Mustache / Eye
      ctx.fillStyle = '#111827';
      ctx.fillRect(16, 12, 8, 3); // mustache
      ctx.fillRect(18, 8, 3, 4); // eye

      // Suit body
      ctx.fillStyle = suitColor;
      ctx.fillRect(4, 20, 24, p.height - 20);

      // Suspenders / Overalls
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(8, 20, 6, p.height - 20);
      ctx.fillRect(18, 20, 6, p.height - 20);

      // Crouch body deformation layout
      if (p.isCrouching) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(6, p.height - 4, 20, 4);
      }

      // Draw Sci-Fi Ray Gun (arma de rayos) in Mario's hand extending forward
      ctx.fillStyle = '#1e293b'; // gun body slate
      ctx.fillRect(18, 18, 10, 6); // handle/back
      ctx.fillStyle = '#22d3ee'; // cyber-cyan glowing barrel
      ctx.fillRect(24, 16, 12, 4); // energy barrel extension
      ctx.fillStyle = '#fbbf24'; // yellow battery cell
      ctx.fillRect(20, 22, 5, 4); // small energy chamber

      ctx.restore();
    }
  };

  const currentStatusPanel = () => {
    switch (gameState.status) {
      case 'welcome':
        return (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center text-center p-6 rounded-2xl border-4 border-yellow-500 z-40" id="welcome-panel">
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mb-4 border-4 border-white animate-pulse">
              <Gamepad className="w-8 h-8 text-white" />
            </div>

            <h3 className="text-2xl font-black text-yellow-400 tracking-wider uppercase font-mono mb-2">
              NIVEL {gameState.currentLevelId}: {activeLevel.name}
            </h3>
            
            <p className="text-zinc-300 text-xs md:text-sm max-w-sm mb-6 uppercase tracking-wider font-mono">
              Objetivo: Alcanza la bandera del castillo.<br />
              Dificultad: <span className="font-bold text-red-500">{activeLevel.difficulty}</span> • Marcador objetivo: {activeLevel.requiredScore} PTS
            </p>

            <button
              onClick={startGame}
              className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-black rounded-xl font-mono shadow-[0_6px_0_#991b1b] hover:shadow-[0_2px_0_#991b1b] translate-y-0 active:translate-y-1 transition-all text-sm uppercase tracking-widest leading-none shrink-0"
              type="button"
            >
              ¡INICIAR PARTIDA! 🎮
            </button>
          </div>
        );
      case 'paused':
        return (
          <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-center p-6 rounded-2xl z-40" id="paused-panel">
            <h3 className="text-3xl font-black text-yellow-400 tracking-widest font-mono uppercase mb-6 animate-pulse">
              JUEGO PAUSADO
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={resumeGame}
                className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white font-mono rounded-lg shadow-md transition-all text-xs uppercase font-bold tracking-wider"
                type="button"
              >
                Continuar
              </button>
              <button
                onClick={restartGame}
                className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono rounded-lg shadow-md transition-all text-xs uppercase font-bold tracking-wider border border-zinc-700"
                type="button"
              >
                Reiniciar Nivel
              </button>
            </div>
          </div>
        );
      case 'gameover':
        return (
          <div className="absolute inset-0 bg-red-950/95 flex flex-col items-center justify-center text-center p-6 rounded-2xl border-4 border-red-600 z-40 animate-fade-in" id="gameover-panel">
            <h3 className="text-4xl font-extrabold text-red-500 tracking-wider font-mono uppercase mb-2 animate-bounce">
              GAME OVER
            </h3>
            <p className="text-red-200 text-xs md:text-sm uppercase font-mono tracking-widest mb-6">
              Te has quedado sin vidas en el {activeLevel.name}
            </p>
            <button
              onClick={restartGame}
              className="px-8 py-3 bg-yellow-500 hover:bg-yellow-400 text-zinc-950 font-black rounded-xl font-mono shadow-[0_6px_0_#b45309] hover:shadow-[0_2px_0_#b45309] translate-y-0 active:translate-y-1 transition-all text-sm uppercase tracking-widest shrink-0"
              type="button"
            >
              Volver a Intentar 🔁
            </button>
          </div>
        );
      case 'levelcomplete':
        return (
          <div className="absolute inset-0 bg-zinc-950/95 flex flex-col items-center justify-center text-center p-6 rounded-2xl border-4 border-green-500 z-40 animate-fade-in" id="levelcomplete-panel">
            <h3 className="text-3xl font-black text-green-400 tracking-wider font-mono uppercase mb-2">
              ¡NIVEL COMPLETADO!
            </h3>
            <p className="text-zinc-300 text-sm font-mono mb-6 uppercase tracking-wide">
              ¡Increíble hazaña, {player.username}!<br/>
              Puntuación Final: <span className="text-yellow-400 font-extrabold text-lg">{gameState.score} PTS</span><br/>
              Monedas Colectadas: <span className="text-yellow-400 font-extrabold text-lg">🪙 {gameState.coins}</span>
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3">
              {gameState.currentLevelId < 3 ? (
                <button
                  onClick={() => {
                    const nextId = gameState.currentLevelId + 1;
                    onLevelChange(nextId);
                    setGameState(prev => ({ ...prev, currentLevelId: nextId, status: 'welcome' }));
                  }}
                  className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-mono font-bold rounded-xl shadow-[0_4px_0_#15803d] hover:shadow-[0_2px_0_#15803d] translate-y-0 active:translate-y-1 text-sm uppercase shrink-0"
                  type="button"
                >
                  Siguiente Nivel 🚀
                </button>
              ) : (
                <p className="text-yellow-400 font-bold uppercase font-mono animate-pulse border-2 border-yellow-500 p-3 rounded-lg text-xs leading-none">
                  👑 ¡Has dominado todos los mundos! 👑
                </p>
              )}
              
              <button
                onClick={() => {
                  setGameState(prev => ({ ...prev, status: 'welcome' }));
                }}
                className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono font-bold rounded-xl border border-zinc-700 transition-all text-sm uppercase shrink-0"
                type="button"
              >
                Cerrar marcador
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center bg-white p-5 border-8 border-slate-900 rounded-3xl w-full max-w-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative text-slate-900" id="game-dashboard">
      {/* HUD Bar */}
      <div className="w-full grid grid-cols-5 gap-1 border-4 border-slate-900 bg-yellow-300 p-2 rounded-2xl mb-4 text-center shrink-0 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" id="game-hud">
        <div className="space-y-0.5">
          <p className="text-[9px] md:text-[10px] text-slate-800 uppercase tracking-widest font-black leading-none">JUGADOR</p>
          <p className="font-black text-[10px] md:text-sm text-slate-950 tracking-wide truncate max-w-[80px] md:max-w-[120px] mx-auto uppercase font-mono">{player.username}</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] md:text-[10px] text-slate-800 uppercase tracking-widest font-black leading-none">PUNTOS</p>
          <p className="font-extrabold text-[10px] md:text-sm text-slate-950 tracking-widest font-mono">{String(gameState.score).padStart(6, '0')}</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] md:text-[10px] text-slate-800 uppercase tracking-widest font-black leading-none">MONEDAS</p>
          <p className="font-extrabold text-[10px] md:text-sm text-slate-950 tracking-wider flex items-center justify-center gap-0.5 font-mono">🪙{gameState.coins}</p>
        </div>
        <div className="space-y-0.5 bg-cyan-150/40 border border-slate-900 rounded-lg py-0.5 animate-pulse">
          <p className="text-[9px] md:text-[10px] text-cyan-900 uppercase tracking-widest font-black leading-none">⚡ RAYOS</p>
          <p className="font-black text-[10px] md:text-sm text-cyan-955 tracking-wider font-mono">⚡{gameState.rayGunShots}</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] md:text-[10px] text-slate-800 uppercase tracking-widest font-black leading-none">ESTADO</p>
          <p className="font-extrabold text-[10px] md:text-sm text-red-650 tracking-wider font-mono">❤️{gameState.lives} • ⏱️{gameState.timeRemaining}</p>
        </div>
      </div>

      {/* Actual Game Screen Layout with canvas */}
      <div className="w-full relative bg-slate-950 aspect-[4/3] max-h-[480px] rounded-2xl overflow-hidden border-8 border-slate-900 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" ref={containerRef} id="canvas-game-viewport">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="w-full h-full object-contain absolute inset-0"
        />

        {/* Panel State overlays */}
        {currentStatusPanel()}
      </div>

      {/* In-Game Sound Actions and controls panel */}
      <div className="w-full flex items-center justify-between mt-4 gap-4" id="game-controls-actions">
        <div className="flex gap-2">
          {gameState.status === 'playing' ? (
            <button
              onClick={pauseGame}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-4 border-slate-900 font-black text-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] text-xs cursor-pointer transition-all uppercase"
              type="button"
            >
              <Pause className="w-3.5 h-3.5" /> PAUSAR
            </button>
          ) : gameState.status === 'paused' ? (
            <button
              onClick={resumeGame}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-400 hover:bg-green-300 border-4 border-slate-900 font-black text-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] text-xs cursor-pointer transition-all uppercase"
              type="button"
            >
              <Play className="w-3.5 h-3.5" /> REANUDAR
            </button>
          ) : null}

          <button
            onClick={restartGame}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-400 hover:bg-red-300 border-4 border-slate-900 font-black text-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] text-xs cursor-pointer transition-all uppercase animate-pulse-subtle"
            type="button"
          >
            <RotateCcw className="w-3.5 h-3.5" /> REINICIAR
          </button>
        </div>

        <div className="flex gap-2 items-center">
          <button
            onClick={() => setShowMusicConfig(!showMusicConfig)}
            className={`p-2 rounded-xl border-4 border-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] cursor-pointer transition-all ${showMusicConfig ? 'bg-amber-400 text-slate-950 animate-pulse-subtle' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}
            title="Configurar Música"
            type="button"
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            onClick={() => setMuted(!muted)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-4 border-slate-900 text-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] cursor-pointer transition-all"
            type="button"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          <button
            onClick={() => setShowTutorial(!showTutorial)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border-4 border-slate-900 text-slate-900 shadow-[2px_2px_0px_rgba(0,0,0,1)] cursor-pointer transition-all"
            type="button"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showMusicConfig && (
        <div className="w-full bg-amber-50 p-4 rounded-2xl border-4 border-slate-900 mt-3 text-slate-800 text-xs font-mono shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] space-y-3" id="music-settings-panel">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5 pb-2">
            <p className="font-extrabold text-amber-950 uppercase tracking-wide flex items-center gap-1.5 text-[11px] md:text-xs">
              <Music className="w-4 h-4 text-amber-600 animate-bounce" /> CONFIGURACIÓN DE MÚSICA RETRO
            </p>
            <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded font-black uppercase">
              {gameState.currentLevelId === 1 ? "Tema: Pradera 🌾" : gameState.currentLevelId === 2 ? "Tema: Caverna 🌌" : "Tema: Castillo 🔥"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column: Toggles and Selectors */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-950">MÚSICA EN CADA NIVEL:</span>
                <button
                  type="button"
                  onClick={() => setMusicEnabled(!musicEnabled)}
                  className={`px-3 py-1.5 border-2 border-slate-900 rounded-lg text-[10px] font-black uppercase shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_rgba(0,0,0,1)] transition-all ${
                    musicEnabled ? 'bg-green-400 text-slate-950' : 'bg-red-400 text-slate-950'
                  }`}
                >
                  {musicEnabled ? '🔊 EN CADA NIVEL' : '🔇 APAGADA'}
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-950">ESTILO DE SINTETIZADOR:</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['triangle', 'sine', 'square', 'sawtooth'] as OscillatorType[]).map((t) => {
                    const active = instrument === t;
                    const styleLabel = t === 'triangle' ? 'Chiptune' : t === 'sine' ? 'Suave' : t === 'square' ? 'Beeps' : 'Láser';
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setInstrument(t)}
                        className={`py-1 border-2 border-slate-900 rounded text-[9px] font-black uppercase text-center block transition-all shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] active:translate-y-0.5 ${
                          active ? 'bg-purple-300 text-slate-950 ring-2 ring-slate-905' : 'bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {styleLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Sliders */}
            <div className="space-y-3 col-span-1">
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-950">
                  <span>VOLUMEN GLOBAL:</span>
                  <span className="text-amber-700">{musicVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(Number(e.target.value))}
                  className="w-full h-2.5 bg-white border-2 border-slate-900 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-bold text-slate-950">
                  <span>TIEMPO DEL RITMO / TEMPO:</span>
                  <span className="text-amber-700">{musicTempo}ms</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="350"
                  step="10"
                  value={musicTempo}
                  onChange={(e) => setMusicTempo(Number(e.target.value))}
                  className="w-full h-2.5 bg-white border-2 border-slate-900 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
                <div className="flex justify-between text-[8px] text-slate-600 font-extrabold mt-0.5 uppercase">
                  <span>RÁPIDO</span>
                  <span>NORMAL (180ms)</span>
                  <span>LENTO</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTutorial && (
        <div className="w-full bg-orange-100 p-4 rounded-2xl border-4 border-slate-900 mt-3 text-slate-800 text-xs space-y-1 font-mono shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
          <p className="font-extrabold text-red-700 uppercase tracking-wide">⌨️ TECLAS DE JUEGO (PC):</p>
          <div className="grid grid-cols-2 gap-2 mt-1 text-[11px] font-bold">
            <p>• Izquierda: <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">A</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">◄</span></p>
            <p>• Derecha: <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">D</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">►</span></p>
            <p>• Saltar: <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">W</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">ESPACIO</span></p>
            <p>• Agacharse: <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">S</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">▼</span></p>
            <p className="col-span-2 text-cyan-800 font-extrabold">🚀 Arma de Rayos: <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">F</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">X</span> o <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900 font-mono text-[9px]">SHIFT</span></p>
            <p className="col-span-2 text-amber-700 font-extrabold">🪂 Planear / Volar: Pulsa <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">A</span> varias veces en el aire o alterna SALTAR y <span className="bg-white px-1.5 py-0.5 rounded border-2 border-slate-900">A</span></p>
          </div>
        </div>
      )}

      {/* Responsive mobile touch control D-PAD overlay */}
      <div className="w-full grid grid-cols-2 gap-4 mt-4 pt-3 border-t-4 border-slate-900 lg:hidden justify-between" id="mobile-joystick">
        {/* D-PAD Left Right crouch */}
        <div className="flex gap-2 items-center justify-start">
          <button
            onTouchStart={(e) => { e.preventDefault(); handleVirtualPress('left'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleVirtualRelease('left'); }}
            onMouseDown={() => handleVirtualPress('left')}
            onMouseUp={() => handleVirtualRelease('left')}
            className="w-14 h-14 select-none flex items-center justify-center bg-yellow-300 hover:bg-yellow-250 border-4 border-slate-900 text-slate-950 rounded-2xl text-xl font-bold font-mono shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_rgba(0,0,0,1)]"
            type="button"
          >
            ◄
          </button>
          <div className="flex flex-col gap-1.5">
            <button
              onTouchStart={(e) => { e.preventDefault(); handleVirtualPress('crouch'); }}
              onTouchEnd={(e) => { e.preventDefault(); handleVirtualRelease('crouch'); }}
              onMouseDown={() => handleVirtualPress('crouch')}
              onMouseUp={() => handleVirtualRelease('crouch')}
              className="w-14 h-14 select-none flex items-center justify-center bg-yellow-300 hover:bg-yellow-250 border-4 border-slate-900 text-slate-950 rounded-2xl text-xl font-bold font-mono shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_rgba(0,0,0,1)]"
              type="button"
            >
              ▼
            </button>
          </div>
          <button
            onTouchStart={(e) => { e.preventDefault(); handleVirtualPress('right'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleVirtualRelease('right'); }}
            onMouseDown={() => handleVirtualPress('right')}
            onMouseUp={() => handleVirtualRelease('right')}
            className="w-14 h-14 select-none flex items-center justify-center bg-yellow-300 hover:bg-yellow-250 border-4 border-slate-900 text-slate-950 rounded-2xl text-xl font-bold font-mono shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-[1px_1px_0px_rgba(0,0,0,1)]"
            type="button"
          >
            ►
          </button>
        </div>

        {/* Action Buttons JUMP and SHOOT */}
        <div className="flex items-center justify-end font-mono gap-3">
          <button
            onMouseDown={() => shootLaser()}
            onTouchStart={(e) => { e.preventDefault(); shootLaser(); }}
            className="w-[70px] h-[70px] select-none flex flex-col items-center justify-center bg-cyan-400 hover:bg-cyan-300 border-4 border-slate-900 text-slate-950 rounded-full font-black text-[9px] tracking-wide uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:scale-95 active:shadow-[1px_1px_0px_rgba(0,0,0,1)] transition-all cursor-pointer leading-tight font-mono"
            type="button"
          >
            <span>⚡ RAYO</span>
            <span className="text-[10px] mt-0.5">({gameState.rayGunShots})</span>
          </button>

          <button
            onTouchStart={(e) => { e.preventDefault(); handleVirtualPress('jump'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleVirtualRelease('jump'); }}
            onMouseDown={() => handleVirtualPress('jump')}
            onMouseUp={() => handleVirtualRelease('jump')}
            className="w-[75px] h-[75px] select-none flex items-center justify-center bg-red-500 hover:bg-red-400 border-4 border-slate-900 text-white rounded-full font-black text-xs tracking-wider uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:scale-95 active:shadow-[1px_1px_0px_rgba(0,0,0,1)] transition-all cursor-pointer"
            type="button"
          >
            SALTAR
          </button>
        </div>
      </div>
    </div>
  );
}
