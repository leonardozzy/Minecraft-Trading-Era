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
  Glowstone = 13,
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
  iconUrl?: string;
}

const ASSET_BASE = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures";

// Map block ID to atlas index (0-based)
// Let's assume a 16x16 atlas (256 textures max)
export const Blocks: Record<number, BlockData> = {
  [BlockType.Air]: { id: BlockType.Air, name: 'Air', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 0, bottom: 0, side: 0 } },
  [BlockType.Grass]: { id: BlockType.Grass, name: 'Grass', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 0, bottom: 2, side: 1 }, iconUrl: `${ASSET_BASE}/block/grass_block_side.png` },
  [BlockType.Dirt]: { id: BlockType.Dirt, name: 'Dirt', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 2, bottom: 2, side: 2 }, iconUrl: `${ASSET_BASE}/block/dirt.png` },
  [BlockType.Stone]: { id: BlockType.Stone, name: 'Stone', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 3, bottom: 3, side: 3 }, iconUrl: `${ASSET_BASE}/block/stone.png` },
  [BlockType.Bedrock]: { id: BlockType.Bedrock, name: 'Bedrock', transparent: false, solid: true, luminance: 0, breakTime: Infinity, texture: { top: 4, bottom: 4, side: 4 }, iconUrl: `${ASSET_BASE}/block/bedrock.png` },
  [BlockType.Sand]: { id: BlockType.Sand, name: 'Sand', transparent: false, solid: true, luminance: 0, breakTime: 750, texture: { top: 5, bottom: 5, side: 5 }, iconUrl: `${ASSET_BASE}/block/sand.png` },
  [BlockType.Wood]: { id: BlockType.Wood, name: 'Wood', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 7, bottom: 7, side: 6 }, iconUrl: `${ASSET_BASE}/block/oak_log.png` },
  [BlockType.Planks]: { id: BlockType.Planks, name: 'Planks', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 8, bottom: 8, side: 8 }, iconUrl: `${ASSET_BASE}/block/oak_planks.png` },
  [BlockType.Leaves]: { id: BlockType.Leaves, name: 'Leaves', transparent: true, solid: true, luminance: 0, breakTime: 200, texture: { top: 9, bottom: 9, side: 9 }, iconUrl: `${ASSET_BASE}/block/oak_leaves.png` },
  [BlockType.Water]: { id: BlockType.Water, name: 'Water', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 10, bottom: 10, side: 10 }, iconUrl: `${ASSET_BASE}/item/water_bucket.png` },
  [BlockType.Glass]: { id: BlockType.Glass, name: 'Glass', transparent: true, solid: true, luminance: 0, breakTime: 300, texture: { top: 11, bottom: 11, side: 11 }, iconUrl: `${ASSET_BASE}/block/glass.png` },
  [BlockType.Furnace]: { id: BlockType.Furnace, name: 'Furnace', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 3, bottom: 3, side: 12 }, iconUrl: `${ASSET_BASE}/block/furnace_front.png` },
  [BlockType.CraftingTable]: { id: BlockType.CraftingTable, name: 'Crafting Table', transparent: false, solid: true, luminance: 0, breakTime: 1000, texture: { top: 13, bottom: 8, side: 14 }, iconUrl: `${ASSET_BASE}/block/crafting_table_front.png` },
  [BlockType.Glowstone]: { id: BlockType.Glowstone, name: 'Glowstone', transparent: false, solid: true, luminance: 15, breakTime: 300, texture: { top: 15, bottom: 15, side: 15 }, iconUrl: `${ASSET_BASE}/block/glowstone.png` },
  [BlockType.CoalOre]: { id: BlockType.CoalOre, name: 'Coal Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 16, bottom: 16, side: 16 }, iconUrl: `${ASSET_BASE}/block/coal_ore.png` },
  [BlockType.IronOre]: { id: BlockType.IronOre, name: 'Iron Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 17, bottom: 17, side: 17 }, iconUrl: `${ASSET_BASE}/block/iron_ore.png` },
  [BlockType.DiamondOre]: { id: BlockType.DiamondOre, name: 'Diamond Ore', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 18, bottom: 18, side: 18 }, iconUrl: `${ASSET_BASE}/block/diamond_ore.png` },
  [BlockType.Cobblestone]: { id: BlockType.Cobblestone, name: 'Cobblestone', transparent: false, solid: true, luminance: 0, breakTime: 1500, texture: { top: 19, bottom: 19, side: 19 }, iconUrl: `${ASSET_BASE}/block/cobblestone.png` },
  [BlockType.Porkchop]: { id: BlockType.Porkchop, name: 'Porkchop', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 20, bottom: 20, side: 20 }, iconUrl: `${ASSET_BASE}/item/porkchop.png` },
  [BlockType.Mutton]: { id: BlockType.Mutton, name: 'Mutton', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 21, bottom: 21, side: 21 }, iconUrl: `${ASSET_BASE}/item/mutton.png` },
  [BlockType.Wool]: { id: BlockType.Wool, name: 'Wool', transparent: false, solid: true, luminance: 0, breakTime: 500, texture: { top: 22, bottom: 22, side: 22 }, iconUrl: `${ASSET_BASE}/block/white_wool.png` },
  [BlockType.TimeExtensionCard]: { id: BlockType.TimeExtensionCard, name: 'Time Extension Card', transparent: true, solid: false, luminance: 0, breakTime: 0, texture: { top: 23, bottom: 23, side: 23 }, iconUrl: `${ASSET_BASE}/item/clock_00.png` },
};
