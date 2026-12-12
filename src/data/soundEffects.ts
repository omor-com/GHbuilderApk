type SfxKey = 'jump' | 'coin' | 'merge' | 'gameOver' | 'online';

const SFX_PATHS: Record<SfxKey, string> = {
  jump: '/assets/audio/sfx_jump.wav',
  coin: '/assets/audio/sfx_coin.wav',
  merge: '/assets/audio/sfx_merge.wav',
  gameOver: '/assets/audio/sfx_gameover.wav',
  online: '/assets/audio/sfx_online.wav',
};

const SFX_VOLUMES: Record<SfxKey, number> = {
  jump: 0.7,
  coin: 0.7,
  merge: 0.75,
  gameOver: 0.75,
  online: 0.7,
};

export class SoundEffects {
  public isMuted = false;
  private audioCache: Partial<Record<SfxKey, HTMLAudioElement>> = {};

  constructor() {
    if (typeof Audio !== 'undefined') {
      (Object.keys(SFX_PATHS) as SfxKey[]).forEach((key) => {
        const audio = new Audio(SFX_PATHS[key]);
        audio.preload = 'auto';
        audio.volume = SFX_VOLUMES[key];
        this.audioCache[key] = audio;
      });
    }
  }

  private play(key: SfxKey): void {
    if (this.isMuted) return;
    const base = this.audioCache[key];
    if (!base) return;
    try {
      const instance = base.cloneNode(true) as HTMLAudioElement;
      instance.volume = SFX_VOLUMES[key];
      void instance.play().catch(() => {
        // Ignore autoplay restriction errors before user gesture
      });
    } catch {
      // Ignore audio playback errors
    }
  }

  playJump(): void {
    this.play('jump');
  }

  playCoin(): void {
    this.play('coin');
  }

  playMerge(): void {
    this.play('merge');
  }

  playGameOver(): void {
    this.play('gameOver');
  }

  playOnlineRestored(): void {
    this.play('online');
  }
}

export const soundEffects = new SoundEffects();
