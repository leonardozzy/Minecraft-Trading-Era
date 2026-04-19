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
    
    // Fill with transparent initially
    this.ctx.clearRect(0, 0, this.atlasSize, this.atlasSize);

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
    this.ctx.clearRect(9 * 16, 0, 16, 16);
    for (let y = 0; y < this.tileSize; y++) {
      for (let x = 0; x < this.tileSize; x++) {
        // Fast/Fancy leaves: 25% transparent holes
        if (Math.random() > 0.25) {
          // Oak leaf accurate colors
          const rand = Math.random();
          if (rand < 0.33) this.ctx.fillStyle = '#426a31';
          else if (rand < 0.66) this.ctx.fillStyle = '#325325';
          else this.ctx.fillStyle = '#4a7437';
          this.ctx.fillRect(9 * 16 + x, y, 1, 1);
        }
      }
    }

    // 10: Water
    this.drawNoise(10, '#3333ff', '#4d4dff');
    // 11: Glass
    this.ctx.clearRect(11 * 16, 0, 16, 16);
    
    // Draw solid border (light cyan)
    this.ctx.fillStyle = '#e6ffff';
    this.ctx.fillRect(11 * 16, 0, 16, 2); // Top
    this.ctx.fillRect(11 * 16, 14, 16, 2); // Bottom
    this.ctx.fillRect(11 * 16, 0, 2, 16); // Left
    this.ctx.fillRect(11 * 16 + 14, 0, 2, 16); // Right
    
    // Draw reflection (white)
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(11 * 16 + 3, 3, 3, 3);
    this.ctx.fillRect(11 * 16 + 6, 3, 1, 1);
    this.ctx.fillRect(11 * 16 + 3, 6, 1, 1);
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
    // 15: Glowstone
    this.drawNoise(15, '#cda24e', '#a36d33');
    // Draw some lighter/darker veins to make it look like glowstone
    this.ctx.fillStyle = '#edd17e';
    this.ctx.fillRect(15 * 16 + 2, 2, 2, 2);
    this.ctx.fillRect(15 * 16 + 10, 5, 2, 2);
    this.ctx.fillRect(15 * 16 + 4, 11, 2, 2);
    this.ctx.fillStyle = '#653c15';
    this.ctx.fillRect(15 * 16 + 6, 3, 1, 3);
    this.ctx.fillRect(15 * 16 + 12, 10, 2, 1);
    // 16: Coal Ore
    this.drawOre(16, '#1a1a1a', '#333333');
    // 17: Iron Ore
    this.drawOre(17, '#e6ccb3', '#d8af93');
    // 18: Diamond Ore
    this.drawOre(18, '#33ccff', '#21d1d6');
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

  private static drawOre(index: number, oreColor1: string, oreColor2: string) {
    // Background stone
    this.drawNoise(index, '#7d7d7d', '#8c8c8c');
    
    const tx = (index % this.tilesPerRow) * this.tileSize;
    const ty = Math.floor(index / this.tilesPerRow) * this.tileSize;

    // Pattern roughly mimicking standard Minecraft ore spread
    const pixels = [
      [2, 2], [3, 2], [3, 3], [2, 3],
      [10, 3], [11, 3], [11, 4],
      [5, 7], [6, 7], [6, 8], [5, 8], [7, 8],
      [12, 8], [13, 8], [13, 9], [12, 9],
      [2, 11], [3, 11], [2, 12],
      [8, 12], [9, 12], [9, 13], [8, 13], [7, 13],
      [11, 13], [12, 13], [12, 14]
    ];

    pixels.forEach(([x, y]) => {
      this.ctx.fillStyle = Math.random() > 0.3 ? oreColor1 : oreColor2;
      this.ctx.fillRect(tx + x, ty + y, 1, 1);
    });
  }

  private static drawNoise(index: number, color1: string, color2: string, alpha: number = 1) {
    const tx = (index % this.tilesPerRow) * this.tileSize;
    const ty = Math.floor(index / this.tilesPerRow) * this.tileSize;
    
    // Fill background with darker color first so no transparent holes happen by accident on solid blocks
    if (alpha === 1) {
      this.ctx.fillStyle = color2;
      this.ctx.fillRect(tx, ty, this.tileSize, this.tileSize);
    }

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
