export enum BlockType {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Bedrock = 4,
  Sand = 5,
  Wood = 6,
  Planks = 7,
  Leaves = 8,
  Water = 9,
  Glass = 10,
  Furnace = 11,
  CraftingTable = 12,
  Torch = 13,
  CoalOre = 14,
  IronOre = 15,
  DiamondOre = 16,
  Cobblestone = 17,
  Porkchop = 18,
  Mutton = 19,
  Wool = 20,
  TimeExtensionCard = 21,
}

export interface BlockData {
  id: BlockType;
  name: string;
  transparent: boolean;
  solid: boolean;
  luminance: number;
  breakTime: number; // base time in ms
  texture: { top: number; bottom: number; side: number };
}

// Map block ID to atlas index (0-based)
// Let's assume a 16x16 atlas (256 textures max)
export const Blocks: Record<number, BlockData> = {
  [BlockType.Air]: { id: BlockType.Air, name: 'Air', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 0, bottom: 0, side: 0 } },
  [BlockType.Grass]: { id: BlockType.Grass, name: 'Grass', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 0, bottom: 2, side: 1 } },
  [BlockType.Dirt]: { id: BlockType.Dirt, name: 'Dirt', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 2, bottom: 2, side: 2 } },
  [BlockType.Stone]: { id: BlockType.Stone, name: 'Stone', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 3, bottom: 3, side: 3 } },
  [BlockType.Bedrock]: { id: BlockType.Bedrock, name: 'Bedrock', transparent: false, solid: true, luminance: 0, breakTime: Infinity, texture: { top: 4, bottom: 4, side: 4 } },
  [BlockType.Sand]: { id: BlockType.Sand, name: 'Sand', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 5, bottom: 5, side: 5 } },
  [BlockType.Wood]: { id: BlockType.Wood, name: 'Wood', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 7, bottom: 7, side: 6 } },
  [BlockType.Planks]: { id: BlockType.Planks, name: 'Planks', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 8, bottom: 8, side: 8 } },
  [BlockType.Leaves]: { id: BlockType.Leaves, name: 'Leaves', transparent: true, solid: true, luminance: 0, breakTime: 200, texture: { top: 9, bottom: 9, side: 9 } },
  [BlockType.Water]: { id: BlockType.Water, name: 'Water', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 10, bottom: 10, side: 10 } },
  [BlockType.Glass]: { id: BlockType.Glass, name: 'Glass', transparent: true, solid: true, luminance: 0, breakTime: 300, texture: { top: 11, bottom: 11, side: 11 } },
  [BlockType.Furnace]: { id: BlockType.Furnace, name: 'Furnace', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 3, bottom: 3, side: 12 } }, // Assuming 12 is front, side is 3
  [BlockType.CraftingTable]: { id: BlockType.CraftingTable, name: 'Crafting Table', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 13, bottom: 8, side: 14 } },
  [BlockType.Torch]: { id: BlockType.Torch, name: 'Torch', transparent: true, solid: false, luminance: 14, breakTime: 0, texture: { top: 15, bottom: 15, side: 15 } },
  [BlockType.CoalOre]: { id: BlockType.CoalOre, name: 'Coal Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 16, bottom: 16, side: 16 } },
  [BlockType.IronOre]: { id: BlockType.IronOre, name: 'Iron Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 17, bottom: 17, side: 17 } },
  [BlockType.DiamondOre]: { id: BlockType.DiamondOre, name: 'Diamond Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 18, bottom: 18, side: 18 } },
  [BlockType.Cobblestone]: { id: BlockType.Cobblestone, name: 'Cobblestone', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 19, bottom: 19, side: 19 } },
  [BlockType.Porkchop]: { id: BlockType.Porkchop, name: 'Porkchop', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 20, bottom: 20, side: 20 } },
  [BlockType.Mutton]: { id: BlockType.Mutton, name: 'Mutton', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 21, bottom: 21, side: 21 } },
  [BlockType.Wool]: { id: BlockType.Wool, name: 'Wool', transparent: false, solid: true, luminance: 0, breakTime: 500, texture: { top: 22, bottom: 22, side: 22 } },
  [BlockType.TimeExtensionCard]: { id: BlockType.TimeExtensionCard, name: 'Time Extension Card', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 23, bottom: 23, side: 23 } },
};
