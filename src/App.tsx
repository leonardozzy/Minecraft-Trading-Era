import React, { useEffect, useRef } from 'react';
import { Engine } from './game/Engine';
import { HUD } from './components/ui/HUD';
import { MainMenu } from './components/ui/MainMenu';
import { PauseMenu } from './components/ui/PauseMenu';
import { Inventory } from './components/ui/Inventory';
import { StockMarket } from './components/ui/StockMarket';
import { PaperReader } from './components/ui/PaperReader';
import { Achievements } from './components/ui/Achievements';
import { Tutorial } from './components/ui/Tutorial';
import { VillagerChat } from './components/VillagerChat';
import { useGameStore } from './store/gameStore';
import { BlockType } from './game/Blocks';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize game store with some items
    const store = useGameStore.getState();
    store.updateInventory(0, { id: BlockType.Stone, count: 64 });
    store.updateInventory(1, { id: BlockType.Dirt, count: 64 });
    store.updateInventory(2, { id: BlockType.Wood, count: 64 });
    store.updateInventory(3, { id: BlockType.Planks, count: 64 });
    store.updateInventory(4, { id: BlockType.Glass, count: 64 });
    store.updateInventory(5, { id: BlockType.Glowstone, count: 64 });
    store.updateInventory(6, { id: BlockType.Leaves, count: 64 });
    store.updateInventory(7, { id: BlockType.Cobblestone, count: 64 });
    store.updateInventory(8, { id: BlockType.Water, count: 64 });

    const engine = new Engine(canvasRef.current);
    engineRef.current = engine;
    (window as any).gameEngine = engine;
    engine.start();

    return () => {
      engine.stop();
    };
  }, []);

  return (
    <div className="w-screen h-screen overflow-hidden bg-black select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <HUD />
      <MainMenu />
      <PauseMenu />
      <Inventory />
      <StockMarket />
      <Achievements />
      <Tutorial />
      <VillagerChat />
      {/* <PaperReader /> */}
    </div>
  );
}
