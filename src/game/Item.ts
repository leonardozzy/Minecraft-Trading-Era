import * as THREE from 'three';
import { World } from './World';
import { BlockType, Blocks } from './Blocks';
import { TextureManager } from './TextureManager';
import { useGameStore } from '../store/gameStore';

export class Item {
  public mesh: THREE.Mesh;
  public type: BlockType;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  private world: World;
  
  public isCollected: boolean = false;
  private age: number = 0;

  constructor(world: World, type: BlockType, x: number, y: number, z: number) {
    this.world = world;
    this.type = type;
    this.position = new THREE.Vector3(x, y, z);
    
    // Random initial velocity
    this.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 4,
      2 + Math.random() * 3,
      (Math.random() - 0.5) * 4
    );

    const blockData = Blocks[type];
    
    // Create a small cube or plane for the item
    const size = 0.25;
    const geometry = new THREE.BoxGeometry(size, size, size);
    
    const uvs = TextureManager.getUVs(blockData.texture.side);
    const materials = [
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
      new THREE.MeshLambertMaterial({ map: TextureManager.atlasTexture, transparent: blockData.transparent }),
    ];

    // Apply UVs
    const uvAttribute = geometry.attributes.uv;
    for (let i = 0; i < 6; i++) {
      const faceUVs = uvs;
      uvAttribute.setXY(i * 4 + 0, faceUVs[0][0], faceUVs[0][1]);
      uvAttribute.setXY(i * 4 + 1, faceUVs[1][0], faceUVs[1][1]);
      uvAttribute.setXY(i * 4 + 2, faceUVs[3][0], faceUVs[3][1]);
      uvAttribute.setXY(i * 4 + 3, faceUVs[2][0], faceUVs[2][1]);
    }

    this.mesh = new THREE.Mesh(geometry, materials);
    this.mesh.position.copy(this.position);
    this.mesh.castShadow = true;
    
    this.world.scene.add(this.mesh);
  }

  public update(dt: number, playerPos: THREE.Vector3) {
    if (this.isCollected) return;

    this.age += dt;

    // Physics
    this.velocity.y -= 20 * dt; // Gravity
    
    const dx = this.velocity.x * dt;
    const dy = this.velocity.y * dt;
    const dz = this.velocity.z * dt;

    // Y collision
    if (this.checkCollision(this.position.x, this.position.y + dy, this.position.z)) {
      this.velocity.y = 0;
      this.velocity.x *= 0.8; // Friction
      this.velocity.z *= 0.8;
    } else {
      this.position.y += dy;
    }

    // X collision
    if (!this.checkCollision(this.position.x + dx, this.position.y, this.position.z)) {
      this.position.x += dx;
    } else {
      this.velocity.x = 0;
    }

    // Z collision
    if (!this.checkCollision(this.position.x, this.position.y, this.position.z + dz)) {
      this.position.z += dz;
    } else {
      this.velocity.z = 0;
    }

    this.mesh.position.copy(this.position);
    
    // Rotation animation
    this.mesh.rotation.y += dt;

    // Check pickup
    if (this.age > 0.5 && this.position.distanceTo(playerPos) < 1.5) {
      this.collect();
    }
  }

  private checkCollision(x: number, y: number, z: number): boolean {
    const block = this.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
    return block !== BlockType.Air && block !== BlockType.Water;
  }

  private collect() {
    this.isCollected = true;
    this.world.scene.remove(this.mesh);
    
    // Add to inventory
    const store = useGameStore.getState();
    const inventory = [...store.inventory];
    
    // Try to stack
    let added = false;
    for (let i = 0; i < inventory.length; i++) {
      if (inventory[i] && inventory[i]!.id === this.type && inventory[i]!.count < 64) {
        inventory[i] = { ...inventory[i]!, count: inventory[i]!.count + 1 };
        added = true;
        break;
      }
    }
    
    // Find empty slot
    if (!added) {
      for (let i = 0; i < inventory.length; i++) {
        if (!inventory[i]) {
          inventory[i] = { id: this.type, count: 1 };
          added = true;
          break;
        }
      }
    }
    
    if (added) {
      useGameStore.setState({ inventory });
      // Play pickup sound
      import('./Audio').then(({ AudioManager }) => {
        AudioManager.playCollect();
      });
    }
  }
}
