import * as THREE from 'three';
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from './Chunk';
import { BlockType } from './Blocks';
import { Animal } from './Animal';
import { Item } from './Item';

export class World {
  public scene: THREE.Scene;
  public chunks: Map<string, Chunk> = new Map();
  public animals: Animal[] = [];
  public items: Item[] = [];
  private noise2D = createNoise2D();
  private noise3D = createNoise3D();
  public renderDistance = 4;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnItem(type: BlockType, x: number, y: number, z: number) {
    this.items.push(new Item(this, type, x, y, z));
  }

  public getChunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  public updateChunks(playerX: number, playerZ: number) {
    const pcx = Math.floor(playerX / CHUNK_SIZE);
    const pcz = Math.floor(playerZ / CHUNK_SIZE);

    const activeChunks = new Set<string>();

    for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
      for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
        const cx = pcx + x;
        const cz = pcz + z;
        const key = this.getChunkKey(cx, cz);
        activeChunks.add(key);

        if (!this.chunks.has(key)) {
          this.generateChunk(cx, cz);
        }
      }
    }

    // Unload chunks out of range
    for (const [key, chunk] of this.chunks.entries()) {
      if (!activeChunks.has(key)) {
        if (chunk.mesh) {
          this.scene.remove(chunk.mesh);
          chunk.mesh.geometry.dispose();
          (chunk.mesh.material as THREE.Material).dispose();
        }
        this.chunks.delete(key);
      }
    }

    // Rebuild meshes if dirty
    for (const key of activeChunks) {
      const chunk = this.chunks.get(key);
      if (chunk && chunk.isDirty) {
        chunk.buildMesh(this.getBlock.bind(this));
        if (chunk.mesh && !this.scene.children.includes(chunk.mesh)) {
          this.scene.add(chunk.mesh);
        }
      }
    }
  }

  private generateChunk(cx: number, cz: number) {
    const chunk = new Chunk(cx, cz);
    this.chunks.set(this.getChunkKey(cx, cz), chunk);

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const wx = cx * CHUNK_SIZE + x;
        const wz = cz * CHUNK_SIZE + z;

        // Terrain height
        let height = 64 + Math.floor(this.noise2D(wx * 0.01, wz * 0.01) * 20);
        height += Math.floor(this.noise2D(wx * 0.05, wz * 0.05) * 5);

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          if (y === 0) {
            chunk.setBlock(x, y, z, BlockType.Bedrock);
          } else if (y < height - 3) {
            // Caves
            const caveNoise = this.noise3D(wx * 0.05, y * 0.05, wz * 0.05);
            if (caveNoise > 0.4) {
              chunk.setBlock(x, y, z, BlockType.Air);
            } else {
              // Ores
              if (Math.random() < 0.01 && y < 30) chunk.setBlock(x, y, z, BlockType.DiamondOre);
              else if (Math.random() < 0.03 && y < 50) chunk.setBlock(x, y, z, BlockType.IronOre);
              else if (Math.random() < 0.05 && y < 60) chunk.setBlock(x, y, z, BlockType.CoalOre);
              else chunk.setBlock(x, y, z, BlockType.Stone);
            }
          } else if (y < height) {
            chunk.setBlock(x, y, z, BlockType.Dirt);
          } else if (y === height) {
            if (height < 60) {
              chunk.setBlock(x, y, z, BlockType.Sand);
            } else {
              chunk.setBlock(x, y, z, BlockType.Grass);
              // Trees
              if (Math.random() < 0.01) {
                this.generateTree(wx, y + 1, wz);
              }
            }
          } else if (y <= 60 && chunk.getBlock(x, y, z) === BlockType.Air) {
            chunk.setBlock(x, y, z, BlockType.Water);
          }
        }
      }
    }
    
    // Mark neighbors as dirty to update faces
    const neighbors = [
      this.chunks.get(this.getChunkKey(cx - 1, cz)),
      this.chunks.get(this.getChunkKey(cx + 1, cz)),
      this.chunks.get(this.getChunkKey(cx, cz - 1)),
      this.chunks.get(this.getChunkKey(cx, cz + 1))
    ];
    for (const n of neighbors) {
      if (n) n.isDirty = true;
    }
  }

  private generateTree(wx: number, wy: number, wz: number) {
    const height = 4 + Math.floor(Math.random() * 3);
    for (let y = 0; y < height; y++) {
      this.setBlock(wx, wy + y, wz, BlockType.Wood);
    }
    for (let x = -2; x <= 2; x++) {
      for (let y = height - 2; y <= height + 1; y++) {
        for (let z = -2; z <= 2; z++) {
          if (x === 0 && z === 0 && y < height) continue;
          if (Math.abs(x) === 2 && Math.abs(z) === 2 && y === height + 1) continue;
          if (this.getBlock(wx + x, wy + y, wz + z) === BlockType.Air) {
            this.setBlock(wx + x, wy + y, wz + z, BlockType.Leaves);
          }
        }
      }
    }
  }

  public getBlock(x: number, y: number, z: number): BlockType {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (!chunk) return BlockType.Air;

    const lx = x - cx * CHUNK_SIZE;
    const lz = z - cz * CHUNK_SIZE;
    return chunk.getBlock(lx, y, lz);
  }

  public setBlock(x: number, y: number, z: number, type: BlockType) {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(this.getChunkKey(cx, cz));
    if (!chunk) return;

    const lx = x - cx * CHUNK_SIZE;
    const lz = z - cz * CHUNK_SIZE;
    chunk.setBlock(lx, y, lz, type);

    // Update neighbor chunks if on boundary
    if (lx === 0) { const n = this.chunks.get(this.getChunkKey(cx - 1, cz)); if (n) n.isDirty = true; }
    if (lx === CHUNK_SIZE - 1) { const n = this.chunks.get(this.getChunkKey(cx + 1, cz)); if (n) n.isDirty = true; }
    if (lz === 0) { const n = this.chunks.get(this.getChunkKey(cx, cz - 1)); if (n) n.isDirty = true; }
    if (lz === CHUNK_SIZE - 1) { const n = this.chunks.get(this.getChunkKey(cx, cz + 1)); if (n) n.isDirty = true; }
  }
}
