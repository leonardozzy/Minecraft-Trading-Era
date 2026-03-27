import * as THREE from 'three';

export class TextureManager {
  private static canvas: HTMLCanvasElement;
  private static ctx: CanvasRenderingContext2D;
  public static atlasTexture: THREE.Texture;
  public static atlasSize = 256;
  public static tileSize = 16;
  public static tilesPerRow = 16; // 256 / 16

  public static initialize() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.atlasSize;
    this.canvas.height = this.atlasSize;
    this.ctx = this.canvas.getContext('2d')!;
    
    // Fill with magenta (debug color)
    this.ctx.fillStyle = '#ff00ff';
    this.ctx.fillRect(0, 0, this.atlasSize, this.atlasSize);

    // Generate textures
    this.generateTextures();

    this.atlasTexture = new THREE.CanvasTexture(this.canvas);
    this.atlasTexture.magFilter = THREE.NearestFilter;
    this.atlasTexture.minFilter = THREE.NearestFilter;
    this.atlasTexture.colorSpace = THREE.SRGBColorSpace;
  }

  private static generateTextures() {
    // 0: Grass Top
    this.drawNoise(0, '#4d9933', '#5cb83d');
    // 1: Grass Side
    this.drawNoise(1, '#6b4d33', '#805c3d');
    this.ctx.fillStyle = '#5cb83d';
    this.ctx.fillRect(1 * 16, 0, 16, 4); // Top grass part
    // 2: Dirt
    this.drawNoise(2, '#6b4d33', '#805c3d');
    // 3: Stone
    this.drawNoise(3, '#7d7d7d', '#8c8c8c');
    // 4: Bedrock
    this.drawNoise(4, '#333333', '#1a1a1a');
    // 5: Sand
    this.drawNoise(5, '#d9d19c', '#e6deaa');
    // 6: Wood Side
    this.drawNoise(6, '#4d3b26', '#5c462e');
    this.ctx.fillStyle = '#33261a';
    this.ctx.fillRect(6 * 16 + 4, 0, 2, 16);
    this.ctx.fillRect(6 * 16 + 10, 0, 2, 16);
    // 7: Wood Top
    this.drawNoise(7, '#997a5c', '#a68566');
    // 8: Planks
    this.drawNoise(8, '#b38f6b', '#ccaa80');
    this.ctx.fillStyle = '#80664d';
    this.ctx.fillRect(8 * 16, 3, 16, 1);
    this.ctx.fillRect(8 * 16, 7, 16, 1);
    this.ctx.fillRect(8 * 16, 11, 16, 1);
    this.ctx.fillRect(8 * 16, 15, 16, 1);
    // 9: Leaves
    this.drawNoise(9, '#2e802e', '#339933', 0.5); // semi-transparent? No, just solid color with noise
    // 10: Water
    this.drawNoise(10, '#3333ff', '#4d4dff');
    // 11: Glass
    this.ctx.fillStyle = '#e6ffff';
    this.ctx.fillRect(11 * 16, 0, 16, 16);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(11 * 16 + 2, 2, 12, 12);
    // 12: Furnace Front
    this.drawNoise(12, '#7d7d7d', '#8c8c8c');
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(12 * 16 + 4, 4, 8, 8);
    // 13: Crafting Table Top
    this.drawNoise(13, '#b38f6b', '#ccaa80');
    this.ctx.fillStyle = '#80664d';
    this.ctx.fillRect(13 * 16 + 2, 2, 12, 12);
    // 14: Crafting Table Side
    this.drawNoise(14, '#b38f6b', '#ccaa80');
    this.ctx.fillStyle = '#80664d';
    this.ctx.fillRect(14 * 16, 0, 16, 4);
    // 15: Torch
    this.ctx.fillStyle = '#00000000'; // transparent
    this.ctx.clearRect(15 * 16, 0, 16, 16);
    this.ctx.fillStyle = '#805c3d';
    this.ctx.fillRect(15 * 16 + 7, 6, 2, 10);
    this.ctx.fillStyle = '#ffcc00';
    this.ctx.fillRect(15 * 16 + 7, 4, 2, 2);
    // 16: Coal Ore
    this.drawNoise(16, '#7d7d7d', '#8c8c8c');
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.fillRect(16 * 16 + 3, 3, 2, 2);
    this.ctx.fillRect(16 * 16 + 10, 8, 2, 2);
    // 17: Iron Ore
    this.drawNoise(17, '#7d7d7d', '#8c8c8c');
    this.ctx.fillStyle = '#e6ccb3';
    this.ctx.fillRect(17 * 16 + 4, 4, 2, 2);
    this.ctx.fillRect(17 * 16 + 11, 9, 2, 2);
    // 18: Diamond Ore
    this.drawNoise(18, '#7d7d7d', '#8c8c8c');
    this.ctx.fillStyle = '#33ccff';
    this.ctx.fillRect(18 * 16 + 5, 5, 2, 2);
    this.ctx.fillRect(18 * 16 + 12, 10, 2, 2);
    // 19: Cobblestone
    this.drawNoise(19, '#666666', '#808080');
    this.ctx.fillStyle = '#4d4d4d';
    this.ctx.fillRect(19 * 16, 0, 16, 1);
    this.ctx.fillRect(19 * 16, 8, 16, 1);
    this.ctx.fillRect(19 * 16 + 8, 0, 1, 16);
    // 20: Porkchop
    this.ctx.fillStyle = '#00000000';
    this.ctx.clearRect(20 * 16, 0, 16, 16);
    this.ctx.fillStyle = '#ffaeb9';
    this.ctx.fillRect(20 * 16 + 4, 4, 8, 8);
    // 21: Mutton
    this.ctx.fillStyle = '#00000000';
    this.ctx.clearRect(21 * 16, 0, 16, 16);
    this.ctx.fillStyle = '#cc5555';
    this.ctx.fillRect(21 * 16 + 4, 4, 8, 8);
    // 22: Wool
    this.drawNoise(22, '#eeeeee', '#ffffff');
    // 23: Time Extension Card
    this.ctx.fillStyle = '#00000000';
    this.ctx.clearRect(23 * 16, 0, 16, 16);
    this.ctx.fillStyle = '#ffd700'; // Gold color
    this.ctx.fillRect(23 * 16 + 2, 4, 12, 8);
    this.ctx.fillStyle = '#ff0000'; // Red cross or something
    this.ctx.fillRect(23 * 16 + 6, 6, 4, 4);
  }

  private static drawNoise(index: number, color1: string, color2: string, alpha: number = 1) {
    const tx = (index % this.tilesPerRow) * this.tileSize;
    const ty = Math.floor(index / this.tilesPerRow) * this.tileSize;
    
    for (let y = 0; y < this.tileSize; y++) {
      for (let x = 0; x < this.tileSize; x++) {
        this.ctx.fillStyle = Math.random() > 0.5 ? color1 : color2;
        if (alpha < 1) {
          this.ctx.globalAlpha = alpha;
        }
        this.ctx.fillRect(tx + x, ty + y, 1, 1);
        this.ctx.globalAlpha = 1;
      }
    }
  }

  public static getUVs(textureIndex: number) {
    const tx = textureIndex % this.tilesPerRow;
    const ty = Math.floor(textureIndex / this.tilesPerRow);
    
    // Invert Y for Three.js UVs
    const u0 = tx / this.tilesPerRow;
    const v0 = 1 - (ty + 1) / this.tilesPerRow;
    const u1 = (tx + 1) / this.tilesPerRow;
    const v1 = 1 - ty / this.tilesPerRow;

    // Add slight padding to avoid bleeding
    const pad = 0.001;
    return [
      [u0 + pad, v1 - pad], // top left
      [u0 + pad, v0 + pad], // bottom left
      [u1 - pad, v0 + pad], // bottom right
      [u1 - pad, v1 - pad], // top right
    ];
  }
}
