import * as THREE from 'three';
import { World } from './World';
import { Player } from './Player';
import { TextureManager } from './TextureManager';
import { useGameStore } from '../store/gameStore';
import { Animal } from './Animal';
import { AudioManager } from './Audio';

export class Engine {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public world: World;
  public player: Player;

  private clock: THREE.Clock;
  private animationFrameId: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky color
    this.scene.fog = new THREE.Fog(0x87ceeb, 64, 128);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    TextureManager.initialize();

    this.world = new World(this.scene);
    this.player = new Player(this.world);
    this.camera = this.player.camera;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(100, 200, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.bias = -0.001;
    this.scene.add(directionalLight);

    this.clock = new THREE.Clock();

    window.addEventListener('resize', this.onWindowResize.bind(this));

    // Pointer lock
    canvas.addEventListener('click', () => {
      if (useGameStore.getState().mode === 'playing') {
        canvas.requestPointerLock();
      }
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    document.addEventListener('pointerlockchange', async () => {
      const mode = useGameStore.getState().mode;
      if (document.pointerLockElement === canvas) {
        // Init audio on first interaction
        await AudioManager.init();
        AudioManager.startBGM();
        
        if (mode !== 'playing') useGameStore.getState().setMode('playing');
      } else {
        if (mode === 'playing') useGameStore.getState().setMode('paused');
      }
    });

    document.addEventListener('pointerlockerror', () => {
      console.error('Pointer lock failed.');
      useGameStore.getState().setMode('paused');
    });
  }

  public start() {
    this.clock.start();
    this.loop();
  }

  public stop() {
    cancelAnimationFrame(this.animationFrameId);
  }

  private loop() {
    this.animationFrameId = requestAnimationFrame(this.loop.bind(this));

    const dt = this.clock.getDelta();
    const mode = useGameStore.getState().mode;

    if (mode === 'menu') {
      // Rotate camera slowly for dynamic background
      this.player.rotateCamera(dt * 0.1);
      this.world.updateChunks(this.player.position.x, this.player.position.z);
    }

    if (mode === 'playing') {
      this.player.update(dt);
      this.world.updateChunks(this.player.position.x, this.player.position.z);
      
      for (const animal of this.world.animals) {
        animal.update(dt);
      }
      for (const villager of this.world.villagers) {
        villager.update(dt);
      }
      
      // Remove dead animals and villagers
      this.world.animals = this.world.animals.filter(a => !a.isDead);
      this.world.villagers = this.world.villagers.filter(v => !v.isDead);

      for (const item of this.world.items) {
        item.update(dt, this.player.position);
      }
      
      // Remove collected items
      this.world.items = this.world.items.filter(i => !i.isCollected);

      useGameStore.getState().setDebug({
        fps: Math.round(1 / dt),
        chunks: this.world.chunks.size,
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  private onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
