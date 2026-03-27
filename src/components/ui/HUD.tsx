import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { BlockType, Blocks } from '../../game/Blocks';

export const HUD: React.FC = () => {
  const { mode, health, hunger, sanity, hotbarIndex, inventory, debug, showDebug, balance } = useGameStore();

  if (mode !== 'playing') return null;

  const hotbar = inventory.slice(0, 9);

  return (
    <div className="fixed inset-0 pointer-events-none">
      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white text-2xl font-bold opacity-70">
        +
      </div>

      {/* Emerald Balance */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 px-4 py-2 border-2 border-[#555] rounded shadow-lg">
        <span className="text-[#00aa00] font-bold text-xl font-mono">{balance.toFixed(0)} Emeralds</span>
      </div>

      {/* Debug Info */}
      {showDebug && (
        <div className="absolute top-0 left-0 p-2 text-white font-mono text-sm bg-black/50">
          <div>Minecraft Clone (React + Three.js)</div>
          <div>FPS: {debug.fps}</div>
          <div>XYZ: {debug.x.toFixed(3)} / {debug.y.toFixed(5)} / {debug.z.toFixed(3)}</div>
          <div>Facing: {debug.facing}</div>
          <div>Chunks: {debug.chunks}</div>
          <div className="mt-2 text-yellow-400">Press 'T' to open Stock Market</div>
          <div className="text-blue-400">Press 'P' to open Paper Reader (Boss Key)</div>
        </div>
      )}

      {/* Bottom HUD */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {/* Health, Hunger, Sanity */}
        <div className="flex flex-col gap-1 w-full px-2">
          <div className="flex justify-between w-full">
            <div className="flex gap-1" title="Health">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={`w-4 h-4 ${i < health / 2 ? 'bg-red-500' : 'bg-gray-800'} rounded-full border border-black`} />
              ))}
            </div>
            <div className="flex gap-1" title="Hunger">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={`w-4 h-4 ${i < hunger / 2 ? 'bg-yellow-600' : 'bg-gray-800'} rounded-full border border-black`} />
              ))}
            </div>
          </div>
          <div className="flex justify-center w-full mt-1" title="Sanity (Touch Grass to restore)">
            <div className="w-[200px] h-2 bg-gray-800 border border-black rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${sanity}%` }} />
            </div>
          </div>
        </div>

        {/* Hotbar */}
        <div className="flex bg-black/50 border-2 border-gray-600 p-1 gap-1">
          {hotbar.map((item, i) => (
            <div
              key={i}
              className={`w-10 h-10 border-2 flex items-center justify-center relative ${
                i === hotbarIndex ? 'border-white' : 'border-gray-500'
              }`}
            >
              {item && (
                <>
                  <div className="text-xs text-white">{Blocks[item.id]?.name}</div>
                  {item.count > 1 && (
                    <div className="absolute bottom-0 right-1 text-white text-xs font-bold">{item.count}</div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
