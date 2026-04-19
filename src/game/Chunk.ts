import * as THREE from 'three';
import { BlockType, Blocks } from './Blocks';
import { TextureManager } from './TextureManager';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 128; // Reduced from 256 for performance

export class Chunk {
  public x: number;
  public z: number;
  public blocks: Uint8Array;
  public mesh: THREE.Mesh | null = null;
  public isDirty: boolean = true;

  constructor(x: number, z: number) {
    this.x = x;
    this.z = z;
    this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }

  public getIndex(x: number, y: number, z: number): number {
    return x + y * CHUNK_SIZE + z * CHUNK_SIZE * CHUNK_HEIGHT;
  }

  public getBlock(x: number, y: number, z: number): BlockType {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
      return BlockType.Air;
    }
    return this.blocks[this.getIndex(x, y, z)];
  }

  public setBlock(x: number, y: number, z: number, type: BlockType) {
    if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
      return;
    }
    this.blocks[this.getIndex(x, y, z)] = type;
    this.isDirty = true;
  }

  public buildMesh(getNeighborBlock: (x: number, y: number, z: number) => BlockType) {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let indexOffset = 0;

    for (let y = 0; y < CHUNK_HEIGHT; y++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        for (let x = 0; x < CHUNK_SIZE; x++) {
          const block = this.getBlock(x, y, z);
          if (block === BlockType.Air) continue;

          const blockData = Blocks[block];
          if (!blockData) continue;

          // Check 6 faces
          const faces = [
            { dir: [1, 0, 0], norm: [1, 0, 0], tex: blockData.texture.side, corners: [[1, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]] }, // Right
            { dir: [-1, 0, 0], norm: [-1, 0, 0], tex: blockData.texture.side, corners: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]] }, // Left
            { dir: [0, 1, 0], norm: [0, 1, 0], tex: blockData.texture.top, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] }, // Top
            { dir: [0, -1, 0], norm: [0, -1, 0], tex: blockData.texture.bottom, corners: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]] }, // Bottom
            { dir: [0, 0, 1], norm: [0, 0, 1], tex: blockData.texture.side, corners: [[0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]] }, // Front
            { dir: [0, 0, -1], norm: [0, 0, -1], tex: blockData.texture.side, corners: [[1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0]] }, // Back
          ];

          for (const face of faces) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];

            let neighborBlock = BlockType.Air;
            if (nx >= 0 && nx < CHUNK_SIZE && ny >= 0 && ny < CHUNK_HEIGHT && nz >= 0 && nz < CHUNK_SIZE) {
              neighborBlock = this.getBlock(nx, ny, nz);
            } else {
              neighborBlock = getNeighborBlock(this.x * CHUNK_SIZE + nx, ny, this.z * CHUNK_SIZE + nz);
            }

            const neighborData = Blocks[neighborBlock];
            let shouldRenderFace = false;
            
            if (!neighborData) {
              shouldRenderFace = true;
            } else if (neighborData.transparent) {
              // If neighbor is transparent, render face UNLESS they are the same transparent block (e.g. water next to water)
              if (block === neighborBlock && blockData.transparent) {
                shouldRenderFace = false;
              } else {
                shouldRenderFace = true;
              }
            }

            if (shouldRenderFace) {
              // Add face
              for (const corner of face.corners) {
                positions.push(x + corner[0] + this.x * CHUNK_SIZE, y + corner[1], z + corner[2] + this.z * CHUNK_SIZE);
                normals.push(...face.norm);
              }

              const uv = TextureManager.getUVs(face.tex);
              uvs.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1], uv[3][0], uv[3][1]);

              indices.push(indexOffset, indexOffset + 1, indexOffset + 2, indexOffset, indexOffset + 2, indexOffset + 3);
              indexOffset += 4;
            }
          }
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = geometry;
    } else {
      const material = new THREE.MeshLambertMaterial({
        map: TextureManager.atlasTexture,
        transparent: false,
        alphaTest: 0.5,
        side: THREE.FrontSide,
      });
      this.mesh = new THREE.Mesh(geometry, material);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = true;
    }

    this.isDirty = false;
  }
}
