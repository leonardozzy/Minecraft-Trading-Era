export class AudioManager {
  private static ctx: AudioContext | null = null;
  private static buffers: Record<string, AudioBuffer> = {};
  private static bgmAudio: HTMLAudioElement | null = null;

  // Sound URLs from public community asset repos
  private static SOUND_URLS = {
    pop: "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/entity/item/pickup.ogg",
    place: "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/block/stone/place1.ogg",
    break: "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/block/stone/break1.ogg",
    hit: "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/damage/hit1.ogg"
  };

  private static BGM_URLS = [
    "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/music/game/haland.ogg",
    "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/music/game/mice_on_venus.ogg",
    "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/music/game/dry_hands.ogg"
  ];

  public static async init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // Preload sound effects
    for (const [key, url] of Object.entries(this.SOUND_URLS)) {
      if (!this.buffers[key]) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
            this.buffers[key] = audioBuffer;
          }
        } catch (e) {
          console.warn(`Failed to load sound ${key}`, e);
        }
      }
    }
  }

  public static startBGM() {
    if (this.bgmAudio) return; // Already playing or initialized
    
    // Choose a random track
    const trackUrl = this.BGM_URLS[Math.floor(Math.random() * this.BGM_URLS.length)];
    this.bgmAudio = new Audio(trackUrl);
    this.bgmAudio.volume = 0.3; // Low volume for ambient music
    this.bgmAudio.loop = true;
    
    this.bgmAudio.play().catch(e => console.warn('BGM auto-play prevented until interaction', e));
  }

  public static stopBGM() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
  }

  private static playBuffer(key: string, volume: number = 1.0) {
    if (!this.ctx || !this.buffers[key]) return false;
    
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffers[key];
    
    const gainNode = this.ctx.createGain();
    gainNode.gain.value = volume;
    
    source.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    source.start();
    return true;
  }

  public static playCollect() {
    if (!this.playBuffer('pop', 0.6)) {
      this.playSynthPop(); // Fallback
    }
  }

  public static playPlace() {
    if (!this.playBuffer('place', 0.8)) {
      this.playSynthThud(); // Fallback
    }
  }
  
  public static playBreak() {
    if (!this.playBuffer('break', 0.8)) {
      this.playSynthThud(); // Fallback
    }
  }

  public static playHit() {
    if (!this.playBuffer('hit', 0.8)) {
      this.playSynthThud(); // Fallback
    }
  }

  // Fallbacks if loading fails
  public static playSynthPop() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  public static playSynthThud() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }
  
  // Backwards compatibility for unmodified code
  public static playPop = this.playCollect;
  public static playThud = this.playPlace;
}
