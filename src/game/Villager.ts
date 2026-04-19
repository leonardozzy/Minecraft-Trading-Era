import * as THREE from 'three';
import { World } from './World';
import { BlockType } from './Blocks';

export class Villager {
  public mesh: THREE.Group;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  private world: World;
  
  private targetRotation: number = 0;
  private stateTimer: number = 0;
  private state: 'idle' | 'wandering' = 'idle';
  
  private leftLeg: THREE.Mesh;
  private rightLeg: THREE.Mesh;
  private leftArm: THREE.Mesh;
  private rightArm: THREE.Mesh;
  private head: THREE.Mesh;
  private walkCycle: number = 0;
  private isGrounded: boolean = false;
  
  public health: number = 20;
  public isDead: boolean = false;
  private damageFlashTimer: number = 0;
  
  public tradeItem: string;
  public tradePrice: number;
  public hasSoldItem: boolean = false;

  constructor(world: World, x: number, y: number, z: number) {
    this.world = world;
    this.position = new THREE.Vector3(x, y, z);
    this.velocity = new THREE.Vector3();
    this.mesh = new THREE.Group();
    this.mesh.position.copy(this.position);
    
    const items = ["Diamond Sword", "Time Extension Card", "Enchanted Apple", "Mending Book"];
    this.tradeItem = items[Math.floor(Math.random() * items.length)];
    this.tradePrice = 500 + Math.floor(Math.random() * 1000);
    
    this.buildMesh();
    this.world.scene.add(this.mesh);
  }

  private buildMesh() {
    // Villager colors
    const skinColor = 0xf1c27d;
    const robeColor = 0x8b5a2b; // Brown robe
    const pantsColor = 0x3b3b3b;
    
    // Body (Robe)
    const bodyGeo = new THREE.BoxGeometry(0.6, 1.0, 0.4);
    const bodyMat = new THREE.MeshLambertMaterial({ color: robeColor });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.0;
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);

    // Head
    const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const headMat = new THREE.MeshLambertMaterial({ color: skinColor });
    this.head = new THREE.Mesh(headGeo, headMat);
    this.head.position.set(0, 1.75, 0);
    this.head.castShadow = true;
    this.head.receiveShadow = true;
    this.mesh.add(this.head);

    // Nose
    const noseGeo = new THREE.BoxGeometry(0.1, 0.2, 0.1);
    const nose = new THREE.Mesh(noseGeo, headMat);
    nose.position.set(0, -0.1, 0.3);
    this.head.add(nose);

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(0.15, 0.1, 0.26);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(-0.15, 0.1, 0.26);
    this.head.add(leftEye, rightEye);

    // Arms (Folded)
    const armGeo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
    const armMat = new THREE.MeshLambertMaterial({ color: skinColor });
    
    this.leftArm = new THREE.Mesh(armGeo, armMat);
    this.leftArm.position.set(0.4, 1.0, 0);
    this.leftArm.castShadow = true;
    
    this.rightArm = new THREE.Mesh(armGeo, armMat);
    this.rightArm.position.set(-0.4, 1.0, 0);
    this.rightArm.castShadow = true;
    
    this.mesh.add(this.leftArm, this.rightArm);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.25, 0.7, 0.25);
    const legMat = new THREE.MeshLambertMaterial({ color: pantsColor });
    
    this.leftLeg = new THREE.Mesh(legGeo, legMat);
    this.leftLeg.position.set(0.15, 0.35, 0);
    this.leftLeg.castShadow = true;
    
    this.rightLeg = new THREE.Mesh(legGeo, legMat);
    this.rightLeg.position.set(-0.15, 0.35, 0);
    this.rightLeg.castShadow = true;

    this.mesh.add(this.leftLeg, this.rightLeg);
  }

  public takeDamage(amount: number, sourcePos?: THREE.Vector3) {
    if (this.isDead) return;
    this.health -= amount;
    this.damageFlashTimer = 0.2;
    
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
    
    // Drop emeralds
    let dropCount = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < dropCount; i++) {
      this.world.spawnItem(BlockType.DiamondOre, this.position.x, this.position.y, this.position.z);
    }
  }

  public update(dt: number) {
    const cx = Math.floor(this.position.x / 16);
    const cz = Math.floor(this.position.z / 16);
    if (!this.world.chunks.has(this.world.getChunkKey(cx, cz))) {
      return;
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

    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      if (this.state === 'idle') {
        this.state = 'wandering';
        this.stateTimer = 2 + Math.random() * 3;
        this.targetRotation = Math.random() * Math.PI * 2;
      } else {
        this.state = 'idle';
        this.stateTimer = 2 + Math.random() * 5;
      }
    }

    this.velocity.y -= 20 * dt;
    
    let speed = 0;
    if (this.state === 'wandering') {
      speed = 1.5;
      const diff = this.targetRotation - this.mesh.rotation.y;
      this.mesh.rotation.y += diff * 5 * dt;
    }

    this.velocity.x = Math.sin(this.mesh.rotation.y) * speed;
    this.velocity.z = Math.cos(this.mesh.rotation.y) * speed;

    this.move(dt);

    if (speed > 0 && this.isGrounded) {
      this.walkCycle += dt * 10;
      const swing = Math.sin(this.walkCycle) * 0.5;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.5;
      this.rightArm.rotation.x = swing * 0.5;
    } else {
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
    }
  }

  private move(dt: number) {
    const dx = this.velocity.x * dt;
    const dy = this.velocity.y * dt;
    const dz = this.velocity.z * dt;

    if (this.checkCollision(this.position.x, this.position.y + dy, this.position.z)) {
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.position.y += dy;
      this.isGrounded = false;
    }

    if (!this.checkCollision(this.position.x + dx, this.position.y, this.position.z)) {
      this.position.x += dx;
    } else {
      if (this.isGrounded && !this.checkCollision(this.position.x + dx, this.position.y + 1.1, this.position.z)) {
        this.velocity.y = 6;
        this.isGrounded = false;
      } else {
        this.targetRotation = this.mesh.rotation.y + Math.PI;
        this.stateTimer = 1;
        this.state = 'idle';
      }
    }

    if (!this.checkCollision(this.position.x, this.position.y, this.position.z + dz)) {
      this.position.z += dz;
    } else {
      if (this.isGrounded && !this.checkCollision(this.position.x, this.position.y + 1.1, this.position.z + dz)) {
        this.velocity.y = 6;
        this.isGrounded = false;
      } else {
        this.targetRotation = this.mesh.rotation.y + Math.PI;
        this.stateTimer = 1;
        this.state = 'idle';
      }
    }

    if (this.position.y < -10) {
      this.position.y = 100;
      this.velocity.y = 0;
    }

    this.mesh.position.copy(this.position);
  }

  private checkCollision(x: number, y: number, z: number): boolean {
    const padding = 0.3;
    const height = 1.8;
    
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
