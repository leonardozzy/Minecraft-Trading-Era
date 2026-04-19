import React, { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { BlockType, Blocks } from '../../game/Blocks';

export const HUD: React.FC = () => {
  const { mode, health, hunger, sanity, hotbarIndex, inventory, debug, showDebug, balance, recentAchievement, clearRecentAchievement } = useGameStore();

  useEffect(() => {
    if (recentAchievement) {
      const timer = setTimeout(() => {
        clearRecentAchievement();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [recentAchievement, clearRecentAchievement]);

  if (mode !== 'playing') return null;

  const hotbar = inventory.slice(0, 9);

  return (
    <div className="fixed inset-0 pointer-events-none">
      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white text-2xl font-bold opacity-70">
        +
      </div>

      {/* Emerald Balance */}
      <div className="absolute top-4 right-4 flex items-center gap-3 bg-black/40 backdrop-blur-sm px-4 py-2 border-[3px] border-[#373737] border-t-[#8b8b8b] border-l-[#8b8b8b] rounded-sm shadow-[4px_4px_0_rgba(0,0,0,0.5)]">
        <img 
          src="https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/emerald.png" 
          alt="Emerald" 
          className="w-8 h-8 drop-shadow-md" 
          style={{ imageRendering: 'pixelated' }} 
        />
        <span className="text-white font-bold text-2xl tracking-wide" style={{ textShadow: '2px 2px 0 #3f3f3f' }}>
          {balance.toFixed(2)}
        </span>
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

      {/* Achievement Toast */}
      {recentAchievement && (
        <div className="absolute top-20 right-4 bg-[#222] border-4 border-t-[#555] border-l-[#555] border-b-black border-r-black p-4 shadow-lg animate-bounce flex items-center gap-4">
          <div className="text-4xl">{recentAchievement.icon}</div>
          <div>
            <div className="text-yellow-400 font-bold text-sm">Achievement Get!</div>
            <div className="text-white font-bold text-lg">{recentAchievement.title}</div>
          </div>
        </div>
      )}

      {/* Bottom HUD */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">

        {/* Hotbar */}
        <div className="flex bg-black/50 border-2 border-gray-600 p-1 gap-1">
          {hotbar.map((item, i) => (
            <div
              key={i}
              className={`w-10 h-10 border-2 flex items-center justify-center relative bg-[#8b8b8b] border-t-gray-500 border-l-gray-500 border-b-white border-r-white ${
                i === hotbarIndex ? 'scale-110 z-10 box-content outline outline-2 outline-white' : ''
              }`}
            >
              {item && (
                <>
                  {Blocks[item.id]?.iconUrl ? (
                    <img src={Blocks[item.id].iconUrl} alt={Blocks[item.id].name} className="w-8 h-8 object-contain" style={{ imageRendering: 'pixelated' }} />
                  ) : (
                    <div className="text-xs text-black text-center leading-tight">{Blocks[item.id]?.name}</div>
                  )}
                  {item.count > 1 && (
                    <div className="absolute -bottom-1 -right-1 text-white text-xs font-bold" style={{ textShadow: '1px 1px 0 #000' }}>{item.count}</div>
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
