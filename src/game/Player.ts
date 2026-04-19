import * as THREE from 'three';
import { World } from './World';
import { BlockType, Blocks } from './Blocks';
import { useGameStore } from '../store/gameStore';
import { AudioManager } from './Audio';

export class Player {
  public camera: THREE.PerspectiveCamera;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  private world: World;

  private speed = 4.317;
  private sprintSpeed = 5.612;
  private jumpSpeed = 10.0; // Increased to allow placing blocks under feet
  private gravity = 32;
  private terminalVelocity = 78.4;

  private isGrounded = false;
  private isSprinting = false;
  private isSneaking = false;
  private isSwimming = false;
  private isFlying = false;

  private keys: { [key: string]: boolean } = {};
  private lastWPress = 0;
  private lastSpacePress = 0;

  private yaw = 0;
  private pitch = 0;

  public selectedBlock: BlockType = BlockType.Stone;
  private highlightMesh: THREE.LineSegments;

  constructor(world: World) {
    this.world = world;
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.position = new THREE.Vector3(0, 100, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);

    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
    this.highlightMesh = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000 }));
    this.highlightMesh.visible = false;
    this.world.scene.add(this.highlightMesh);

    this.setupInput();
  }

  private setupInput() {
    document.addEventListener('keydown', (e) => {
      const mode = useGameStore.getState().mode;
      
      // Inventory toggle
      if (e.code === 'KeyE') {
        if (mode === 'playing') {
          useGameStore.getState().setMode('inventory');
          document.exitPointerLock();
          return;
        } else if (mode === 'inventory') {
          useGameStore.getState().setMode('playing');
          document.querySelector('canvas')?.requestPointerLock();
          return;
        }
      }

      // Stock Market toggle
      if (e.code === 'KeyT') {
        if (mode === 'playing') {
          useGameStore.getState().setMode('stock_market');
          document.exitPointerLock();
          return;
        } else if (mode === 'stock_market') {
          useGameStore.getState().setMode('playing');
          document.querySelector('canvas')?.requestPointerLock();
          return;
        }
      }

      if (mode !== 'playing') return;
      this.keys[e.code] = true;

      if (e.code === 'KeyW') {
        const now = performance.now();
        if (now - this.lastWPress < 300) {
          this.isSprinting = true;
        }
        this.lastWPress = now;
      }

      if (e.code === 'ShiftLeft') this.isSneaking = true;
      if (e.code === 'Space') {
        const now = performance.now();
        if (now - this.lastSpacePress < 300) {
          this.isFlying = !this.isFlying;
          if (this.isFlying) {
            this.velocity.y = 0;
          }
        } else if (this.isGrounded && !this.isFlying) {
          this.velocity.y = this.jumpSpeed;
          this.isGrounded = false;
        }
        this.lastSpacePress = now;
      }

      // Hotbar selection
      if (e.code.startsWith('Digit') && e.code !== 'Digit0') {
        const index = parseInt(e.code.replace('Digit', '')) - 1;
        if (index >= 0 && index < 9) {
          useGameStore.getState().setHotbarIndex(index);
          const item = useGameStore.getState().inventory[index];
          this.selectedBlock = item ? item.id : BlockType.Air;
        }
      }

      // Debug
      if (e.code === 'F3') {
        e.preventDefault();
        useGameStore.getState().toggleDebug();
      }
    });

    document.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'KeyW') this.isSprinting = false;
      if (e.code === 'ShiftLeft') this.isSneaking = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (!document.pointerLockElement) return;
      if (useGameStore.getState().mode !== 'playing') return;

      // Clamp movement to prevent huge camera snaps during lag spikes
      const moveX = Math.max(-100, Math.min(100, e.movementX));
      const moveY = Math.max(-100, Math.min(100, e.movementY));

      this.yaw -= moveX * 0.002;
      this.pitch -= moveY * 0.002;
      this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch));

      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    });

    document.addEventListener('mousedown', (e) => {
      if (!document.pointerLockElement) return;
      if (useGameStore.getState().mode !== 'playing') return;

      AudioManager.init();

      if (e.button === 0) this.breakBlock();
      if (e.button === 2) {
        // First check if we hit a villager to chat
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        const villagerMeshes = this.world.villagers.map(v => v.mesh);
        const intersects = raycaster.intersectObjects(villagerMeshes, true);
        
        if (intersects.length > 0 && intersects[0].distance < 5) {
          let hitMesh = intersects[0].object;
          while (hitMesh.parent && hitMesh.parent.type !== 'Scene' && !this.world.villagers.find(v => v.mesh === hitMesh)) {
            hitMesh = hitMesh.parent as THREE.Object3D;
          }
          const villager = this.world.villagers.find(v => v.mesh === hitMesh);
          if (villager && !villager.isDead) {
            document.exitPointerLock();
            // Open chat
            useGameStore.getState().openVillagerChat(villager.mesh.uuid, villager.tradeItem, villager.tradePrice, villager.hasSoldItem);
            return;
          }
        }
        
        this.placeBlock();
      }
    });
  }

  public rotateCamera(deltaYaw: number) {
    this.yaw += deltaYaw;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  public update(dt: number) {
    if (useGameStore.getState().mode !== 'playing') return;

    // Movement
    let moveSpeed = this.isSprinting ? this.sprintSpeed : this.speed;
    if (this.isFlying) moveSpeed *= 2.5; // Fly faster
    const currentSpeed = this.isSneaking ? moveSpeed * 0.3 : moveSpeed;

    const dir = new THREE.Vector3();
    if (this.keys['KeyW']) dir.z -= 1;
    if (this.keys['KeyS']) dir.z += 1;
    if (this.keys['KeyA']) dir.x -= 1;
    if (this.keys['KeyD']) dir.x += 1;

    dir.normalize();
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

    this.velocity.x = dir.x * currentSpeed;
    this.velocity.z = dir.z * currentSpeed;

    // Gravity & Flying
    if (this.isFlying) {
      this.velocity.y = 0;
      if (this.keys['Space']) this.velocity.y = moveSpeed;
      if (this.keys['ShiftLeft']) this.velocity.y = -moveSpeed;
    } else {
      this.velocity.y -= this.gravity * dt;
      if (this.velocity.y < -this.terminalVelocity) this.velocity.y = -this.terminalVelocity;
    }

    // Collision
    this.applyCollision(dt);

    // Update camera
    this.camera.position.copy(this.position);
    this.camera.position.y += this.isSneaking ? 1.4 : 1.6; // Eye height

    // Update highlight
    const hit = this.raycast();
    if (hit) {
      this.highlightMesh.position.copy(hit.pos).addScalar(0.5);
      this.highlightMesh.visible = true;
    } else {
      this.highlightMesh.visible = false;
    }

    // Update debug info
    useGameStore.getState().setDebug({
      x: Math.floor(this.position.x),
      y: Math.floor(this.position.y),
      z: Math.floor(this.position.z),
      facing: this.getFacingDirection(),
    });
  }

  private applyCollision(dt: number) {
    const dx = this.velocity.x * dt;
    const dy = this.velocity.y * dt;
    const dz = this.velocity.z * dt;

    const width = 0.6;
    const height = 1.8;

    // Simple AABB collision
    // Try moving X
    if (!this.checkCollision(this.position.x + dx, this.position.y, this.position.z, width, height)) {
      this.position.x += dx;
    } else {
      // Auto-jump
      if (this.isGrounded && !this.checkCollision(this.position.x + dx, this.position.y + 1.1, this.position.z, width, height)) {
        this.velocity.y = this.jumpSpeed;
        this.isGrounded = false;
      }
      this.velocity.x = 0;
    }

    // Try moving Y
    if (!this.checkCollision(this.position.x, this.position.y + dy, this.position.z, width, height)) {
      this.position.y += dy;
      this.isGrounded = false;
    } else {
      if (this.velocity.y < 0) {
        this.isGrounded = true;
        this.isFlying = false; // Stop flying when hitting the ground
      }
      this.velocity.y = 0;
    }

    // Try moving Z
    if (!this.checkCollision(this.position.x, this.position.y, this.position.z + dz, width, height)) {
      this.position.z += dz;
    } else {
      // Auto-jump
      if (this.isGrounded && !this.checkCollision(this.position.x, this.position.y + 1.1, this.position.z + dz, width, height)) {
        this.velocity.y = this.jumpSpeed;
        this.isGrounded = false;
      }
      this.velocity.z = 0;
    }
  }

  private checkCollision(px: number, py: number, pz: number, w: number, h: number): boolean {
    const minX = Math.floor(px - w / 2);
    const maxX = Math.floor(px + w / 2);
    const minY = Math.floor(py);
    const maxY = Math.floor(py + h);
    const minZ = Math.floor(pz - w / 2);
    const maxZ = Math.floor(pz + w / 2);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const block = this.world.getBlock(x, y, z);
          if (block !== BlockType.Air && block !== BlockType.Water) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private raycast(): { pos: THREE.Vector3, norm: THREE.Vector3 } | null {
    const start = this.camera.position.clone();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    let t = 0;
    const maxDist = 5;
    const step = 0.05;

    let lastPos = start.clone();

    while (t < maxDist) {
      const pos = start.clone().add(dir.clone().multiplyScalar(t));
      const bx = Math.floor(pos.x);
      const by = Math.floor(pos.y);
      const bz = Math.floor(pos.z);

      const block = this.world.getBlock(bx, by, bz);
      if (block !== BlockType.Air && block !== BlockType.Water) {
        // Calculate normal
        const norm = new THREE.Vector3(0, 0, 0);
        const lbx = Math.floor(lastPos.x);
        const lby = Math.floor(lastPos.y);
        const lbz = Math.floor(lastPos.z);

        if (lbx < bx) norm.x = -1;
        else if (lbx > bx) norm.x = 1;
        else if (lby < by) norm.y = -1;
        else if (lby > by) norm.y = 1;
        else if (lbz < bz) norm.z = -1;
        else if (lbz > bz) norm.z = 1;

        return { pos: new THREE.Vector3(bx, by, bz), norm };
      }

      lastPos = pos;
      t += step;
    }

    return null;
  }

  private breakBlock() {
    // First check if we hit an animal or villager
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    
    const animalMeshes = this.world.animals.map(a => a.mesh);
    const villagerMeshes = this.world.villagers.map(v => v.mesh);
    const targetMeshes = [...animalMeshes, ...villagerMeshes];
    
    const intersects = raycaster.intersectObjects(targetMeshes, true);
    
    if (intersects.length > 0 && intersects[0].distance < 5) {
      // Find which entity we hit
      let hitMesh = intersects[0].object;
      while (hitMesh.parent && hitMesh.parent.type !== 'Scene' && !this.world.animals.find(a => a.mesh === hitMesh) && !this.world.villagers.find(v => v.mesh === hitMesh)) {
        hitMesh = hitMesh.parent as THREE.Object3D;
      }
      
      const animal = this.world.animals.find(a => a.mesh === hitMesh);
      const villager = this.world.villagers.find(v => v.mesh === hitMesh);
      
      if (animal) {
        const wasDead = animal.isDead;
        animal.takeDamage(1, this.position);
        
        if (!wasDead && animal.isDead) {
          useGameStore.getState().addBalance(100);
          const token = localStorage.getItem('stock_token');
          if (token) {
            fetch('/api/add-balance', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ amount: 100 })
            }).then(res => {
              if (res.status === 401) {
                localStorage.removeItem('stock_token');
              }
            }).catch(() => {
              // Ignore network errors
            });
          }
        }
        
        AudioManager.playHit(); // Or a hit sound
        return; // Don't break block if we hit an animal
      } else if (villager) {
        const wasDead = villager.isDead;
        villager.takeDamage(1, this.position);
        
        if (!wasDead && villager.isDead) {
          useGameStore.getState().addBalance(500); // Villagers drop more money
        }
        
        AudioManager.playHit();
        return; // Don't break block if we hit a villager
      }
    }

    const hit = this.raycast();
    if (hit) {
      const blockType = this.world.getBlock(hit.pos.x, hit.pos.y, hit.pos.z);
      if (blockType === BlockType.Bedrock) return; // Cannot break bedrock

      // Add to inventory
      useGameStore.getState().addToInventory({ id: blockType, count: 1 });

      this.world.setBlock(hit.pos.x, hit.pos.y, hit.pos.z, BlockType.Air);
      useGameStore.getState().unlockAchievement('miner');
      useGameStore.getState().addBalance(10);
      
      const token = localStorage.getItem('stock_token');
      if (token) {
        fetch('/api/add-balance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ amount: 10 })
        }).then(res => {
          if (res.status === 401) {
            localStorage.removeItem('stock_token');
          }
        }).catch(() => {
          // Ignore network errors
        });
      }

      AudioManager.playBreak();
    }
  }

  private placeBlock() {
    const store = useGameStore.getState();
    const hotbarIndex = store.hotbarIndex;
    const inventory = store.inventory;
    const selectedItem = inventory[hotbarIndex];

    if (!selectedItem || selectedItem.count <= 0) return; // Can't place if no item

    const hit = this.raycast();
    if (hit) {
      const placePos = hit.pos.clone().add(hit.norm);
      
      // Check if placing inside player
      const px = Math.floor(this.position.x);
      const py = Math.floor(this.position.y);
      const pz = Math.floor(this.position.z);
      const py2 = Math.floor(this.position.y + 1);

      if (placePos.x === px && placePos.z === pz && (placePos.y === py || placePos.y === py2)) {
        return; // Can't place block inside player
      }

      this.world.setBlock(placePos.x, placePos.y, placePos.z, this.selectedBlock);
      
      // Decrement item
      const newItem = { ...selectedItem, count: selectedItem.count - 1 };
      store.updateInventory(hotbarIndex, newItem.count > 0 ? newItem : null);
      
      if (newItem.count <= 0) {
        this.selectedBlock = BlockType.Air;
      }

      store.unlockAchievement('builder');
      AudioManager.playPlace();
    }
  }

  private getFacingDirection(): string {
    const deg = (this.yaw * 180 / Math.PI) % 360;
    let normalized = deg;
    if (normalized < 0) normalized += 360;

    if (normalized >= 315 || normalized < 45) return 'S';
    if (normalized >= 45 && normalized < 135) return 'E';
    if (normalized >= 135 && normalized < 225) return 'N';
    return 'W';
  }
}
