import * as THREE from 'three';
import { World } from './World';
import { BlockType } from './Blocks';
import { useGameStore } from '../store/gameStore';

export type AnimalType = 'pig' | 'sheep';

export class Animal {
  public mesh: THREE.Group;
  public type: AnimalType;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  private world: World;
  
  private targetRotation: number = 0;
  private stateTimer: number = 0;
  private state: 'idle' | 'wandering' = 'idle';
  
  private leg1: THREE.Mesh;
  private leg2: THREE.Mesh;
  private leg3: THREE.Mesh;
  private leg4: THREE.Mesh;
  private head: THREE.Mesh;
  private walkCycle: number = 0;
  private isGrounded: boolean = false;
  
  public health: number = 5;
  public isDead: boolean = false;
  private damageFlashTimer: number = 0;
  
  public isRare: boolean = false;
  public rareColor: THREE.Color | null = null;

  constructor(world: World, type: AnimalType, x: number, y: number, z: number) {
    this.world = world;
    this.type = type;
    this.position = new THREE.Vector3(x, y, z);
    this.velocity = new THREE.Vector3();
    this.mesh = new THREE.Group();
    this.mesh.position.copy(this.position);
    
    // 10% chance to be a rare colored animal
    this.isRare = Math.random() < 0.1;
    if (this.isRare) {
      this.rareColor = new THREE.Color().setHSL(Math.random(), 1, 0.5);
      this.health = 10; // Rare animals have more health
    }
    
    this.buildMesh();
    this.world.scene.add(this.mesh);
  }

  private buildMesh() {
    const isPig = this.type === 'pig';
    let bodyColor = isPig ? 0xffaeb9 : 0xffffff;
    let headColor = isPig ? 0xffaeb9 : 0xdddddd;
    let legColor = isPig ? 0xffaeb9 : 0xcccccc;

    if (this.isRare && this.rareColor) {
      bodyColor = this.rareColor.getHex();
      headColor = this.rareColor.getHex();
      legColor = this.rareColor.getHex();
    }

    const bodyGeo = new THREE.BoxGeometry(0.8, 0.6, 1.2);
    const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.6;
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);

    const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const headMat = new THREE.MeshLambertMaterial({ color: headColor });
    this.head = new THREE.Mesh(headGeo, headMat);
    this.head.position.set(0, 0.9, 0.7);
    this.head.castShadow = true;
    this.head.receiveShadow = true;
    this.mesh.add(this.head);

    const legGeo = new THREE.BoxGeometry(0.2, 0.4, 0.2);
    const legMat = new THREE.MeshLambertMaterial({ color: legColor });

    if (!isPig) {
      // Add wool layer for sheep
      const woolGeo = new THREE.BoxGeometry(0.9, 0.7, 1.3);
      const woolColor = this.isRare && this.rareColor ? this.rareColor.getHex() : 0xffffff;
      const woolMat = new THREE.MeshLambertMaterial({ color: woolColor });
      const wool = new THREE.Mesh(woolGeo, woolMat);
      body.add(wool);
      
      // Make sheep skin darker
      bodyMat.color.setHex(0xdddddd);
      headMat.color.setHex(0xdddddd);
      legMat.color.setHex(0xdddddd);
    }

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(0.15, 0.1, 0.26);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(-0.15, 0.1, 0.26);
    this.head.add(leftEye, rightEye);

    // Snout for pig
    if (isPig) {
      const snoutGeo = new THREE.BoxGeometry(0.2, 0.15, 0.1);
      const snoutMat = new THREE.MeshLambertMaterial({ color: 0xcc8a95 });
      const snout = new THREE.Mesh(snoutGeo, snoutMat);
      snout.position.set(0, 0, 0.26);
      this.head.add(snout);
    }

    this.leg1 = new THREE.Mesh(legGeo, legMat);
    this.leg1.position.set(0.3, 0.2, 0.5);
    this.leg1.castShadow = true;
    
    this.leg2 = new THREE.Mesh(legGeo, legMat);
    this.leg2.position.set(-0.3, 0.2, 0.5);
    this.leg2.castShadow = true;

    this.leg3 = new THREE.Mesh(legGeo, legMat);
    this.leg3.position.set(0.3, 0.2, -0.5);
    this.leg3.castShadow = true;

    this.leg4 = new THREE.Mesh(legGeo, legMat);
    this.leg4.position.set(-0.3, 0.2, -0.5);
    this.leg4.castShadow = true;

    this.mesh.add(this.leg1, this.leg2, this.leg3, this.leg4);
  }

  public takeDamage(amount: number, sourcePos?: THREE.Vector3) {
    if (this.isDead) return;
    this.health -= amount;
    this.damageFlashTimer = 0.2; // Flash red for 0.2s
    
    // Knockback
    this.velocity.y = 5;
    if (sourcePos) {
      const dir = new THREE.Vector3().subVectors(this.position, sourcePos).normalize();
      this.velocity.x = dir.x * 5;
      this.velocity.z = dir.z * 5;
    } else {
      this.velocity.x = -Math.sin(this.mesh.rotation.y) * 5;
      this.velocity.z = -Math.cos(this.mesh.rotation.y) * 5;
    }
    
    if (this.health <= 0) {
      this.die();
    }
  }

  private die() {
    this.isDead = true;
    this.world.scene.remove(this.mesh);
    
    useGameStore.getState().unlockAchievement('first_blood');
    
    // Drop items
    let dropCount = 1 + Math.floor(Math.random() * 2);
    if (this.isRare) {
      useGameStore.getState().unlockAchievement('rare_hunter');
      dropCount += 5; // Rare animals drop more items
      
      // Give emeralds reward
      const emeraldReward = 500 + Math.floor(Math.random() * 500); // 500-1000 emeralds
      useGameStore.getState().addBalance(emeraldReward);
      
      // Also spawn a diamond ore block item as a special reward
      this.world.spawnItem(BlockType.DiamondOre, this.position.x, this.position.y + 1, this.position.z);
      // Spawn a Time Extension Card as a rare item
      this.world.spawnItem(BlockType.TimeExtensionCard, this.position.x + 0.5, this.position.y + 1, this.position.z + 0.5);
    }
    
    const dropType = this.type === 'pig' ? BlockType.Porkchop : BlockType.Mutton;
    
    for (let i = 0; i < dropCount; i++) {
      this.world.spawnItem(dropType, this.position.x, this.position.y, this.position.z);
    }
    
    if (this.type === 'sheep') {
      let woolCount = 1 + Math.floor(Math.random() * 2);
      if (this.isRare) woolCount += 5;
      for (let i = 0; i < woolCount; i++) {
        this.world.spawnItem(BlockType.Wool, this.position.x, this.position.y, this.position.z);
      }
    }
  }

  public update(dt: number) {
    // Check if chunk is loaded
    const cx = Math.floor(this.position.x / 16);
    const cz = Math.floor(this.position.z / 16);
    if (!this.world.chunks.has(this.world.getChunkKey(cx, cz))) {
      return; // Freeze animal if chunk is not loaded
    }

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
      this.mesh.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
          child.material.emissive.setHex(0xff0000);
        } else if (child instanceof THREE.Group) {
          child.children.forEach((subChild) => {
            if (subChild instanceof THREE.Mesh && subChild.material instanceof THREE.MeshLambertMaterial) {
              subChild.material.emissive.setHex(0xff0000);
            }
          });
        }
      });
    } else {
      this.mesh.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
          child.material.emissive.setHex(0x000000);
        } else if (child instanceof THREE.Group) {
          child.children.forEach((subChild) => {
            if (subChild instanceof THREE.Mesh && subChild.material instanceof THREE.MeshLambertMaterial) {
              subChild.material.emissive.setHex(0x000000);
            }
          });
        }
      });
    }

    // Basic AI
    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      if (this.state === 'idle') {
        this.state = 'wandering';
        this.stateTimer = 2 + Math.random() * 3;
        this.targetRotation = Math.random() * Math.PI * 2;
      } else {
        this.state = 'idle';
        this.stateTimer = 1 + Math.random() * 4;
      }
    }

    // Physics
    this.velocity.y -= 20 * dt; // Gravity
    
    let speed = 0;
    if (this.state === 'wandering') {
      speed = 2;
      // Smooth rotation
      const diff = this.targetRotation - this.mesh.rotation.y;
      this.mesh.rotation.y += diff * 5 * dt;
    }

    this.velocity.x = Math.sin(this.mesh.rotation.y) * speed;
    this.velocity.z = Math.cos(this.mesh.rotation.y) * speed;

    // Apply movement with collision
    this.move(dt);

    // Animation
    if (speed > 0 && this.isGrounded) {
      this.walkCycle += dt * 10;
      const swing = Math.sin(this.walkCycle) * 0.5;
      this.leg1.rotation.x = swing;
      this.leg2.rotation.x = -swing;
      this.leg3.rotation.x = -swing;
      this.leg4.rotation.x = swing;
      this.head.rotation.y = Math.sin(this.walkCycle * 0.5) * 0.2;
    } else {
      this.leg1.rotation.x = 0;
      this.leg2.rotation.x = 0;
      this.leg3.rotation.x = 0;
      this.leg4.rotation.x = 0;
      this.head.rotation.y = 0;
    }
  }

  private move(dt: number) {
    const dx = this.velocity.x * dt;
    const dy = this.velocity.y * dt;
    const dz = this.velocity.z * dt;

    // Y collision
    if (this.checkCollision(this.position.x, this.position.y + dy, this.position.z)) {
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.position.y += dy;
      this.isGrounded = false;
    }

    // X collision
    if (!this.checkCollision(this.position.x + dx, this.position.y, this.position.z)) {
      this.position.x += dx;
    } else {
      if (this.isGrounded && !this.checkCollision(this.position.x + dx, this.position.y + 1.1, this.position.z)) {
        this.velocity.y = 6;
        this.isGrounded = false;
      } else {
        this.targetRotation = this.mesh.rotation.y + Math.PI; // Turn around
        this.stateTimer = 1; // Wait a bit
        this.state = 'idle';
      }
    }

    // Z collision
    if (!this.checkCollision(this.position.x, this.position.y, this.position.z + dz)) {
      this.position.z += dz;
    } else {
      if (this.isGrounded && !this.checkCollision(this.position.x, this.position.y + 1.1, this.position.z + dz)) {
        this.velocity.y = 6;
        this.isGrounded = false;
      } else {
        this.targetRotation = this.mesh.rotation.y + Math.PI; // Turn around
        this.stateTimer = 1; // Wait a bit
        this.state = 'idle';
      }
    }

    // Respawn if fell out of world
    if (this.position.y < -10) {
      this.position.y = 100;
      this.velocity.y = 0;
    }

    this.mesh.position.copy(this.position);
  }

  private checkCollision(x: number, y: number, z: number): boolean {
    // Simple point collision for the animal's bounding box
    const padding = 0.4;
    const height = 1.2;
    
    for (let bx = Math.floor(x - padding); bx <= Math.floor(x + padding); bx++) {
      for (let by = Math.floor(y); by <= Math.floor(y + height); by++) {
        for (let bz = Math.floor(z - padding); bz <= Math.floor(z + padding); bz++) {
          if (this.world.getBlock(bx, by, bz) !== BlockType.Air && this.world.getBlock(bx, by, bz) !== BlockType.Water) {
            return true;
          }
        }
      }
    }
    return false;
  }
}
