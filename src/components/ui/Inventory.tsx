import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { Blocks } from '../../game/Blocks';

export const Inventory: React.FC = () => {
  const { mode, setMode, inventory } = useGameStore();

  if (mode !== 'inventory') return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
      <div className="bg-[#c6c6c6] p-4 border-4 border-white border-b-gray-500 border-r-gray-500 rounded-sm shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-black font-bold text-xl">Inventory</h2>
          <button
            className="text-black font-bold hover:bg-gray-400 px-2"
            onClick={() => setMode('playing')}
          >
            X
          </button>
        </div>

        {/* Main Inventory Grid */}
        <div className="grid grid-cols-9 gap-1 mb-4">
          {inventory.slice(9, 36).map((item, i) => (
            <div key={i} className="w-10 h-10 bg-[#8b8b8b] border-2 border-t-gray-500 border-l-gray-500 border-b-white border-r-white flex items-center justify-center relative">
              {item && (
                <>
                  {Blocks[item.id]?.iconUrl ? (
                    <img src={Blocks[item.id].iconUrl} alt={Blocks[item.id].name} className="w-8 h-8 object-contain" style={{ imageRendering: 'pixelated' }} />
                  ) : (
                    <div className="text-xs text-black">{Blocks[item.id]?.name}</div>
                  )}
                  {item.count > 1 && (
                    <div className="absolute -bottom-1 -right-1 text-white text-xs font-bold" style={{ textShadow: '1px 1px 0 #000' }}>{item.count}</div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        {/* Hotbar */}
        <div className="grid grid-cols-9 gap-1">
          {inventory.slice(0, 9).map((item, i) => (
            <div key={i} className="w-10 h-10 bg-[#8b8b8b] border-2 border-t-gray-500 border-l-gray-500 border-b-white border-r-white flex items-center justify-center relative">
              {item && (
                <>
                  {Blocks[item.id]?.iconUrl ? (
                    <img src={Blocks[item.id].iconUrl} alt={Blocks[item.id].name} className="w-8 h-8 object-contain" style={{ imageRendering: 'pixelated' }} />
                  ) : (
                    <div className="text-xs text-black">{Blocks[item.id]?.name}</div>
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
