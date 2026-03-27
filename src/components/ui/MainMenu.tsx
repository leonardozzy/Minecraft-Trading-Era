import React from 'react';
import { useGameStore } from '../../store/gameStore';

export const MainMenu: React.FC = () => {
  const { mode, setMode } = useGameStore();

  if (mode !== 'menu') return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex flex-col items-center justify-center z-50">
      <h1 className="text-6xl text-white font-bold mb-12 tracking-widest" style={{ textShadow: '4px 4px 0 #333' }}>
        MINECRAFT CLONE
      </h1>
      
      <div className="flex flex-col gap-4 w-64">
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => {
            setMode('playing');
            document.querySelector('canvas')?.requestPointerLock();
          }}
        >
          Singleplayer
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => alert('Multiplayer not implemented')}
        >
          Multiplayer
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => alert('Options not implemented')}
        >
          Options...
        </button>
      </div>
      
      <div className="mt-12 text-white/70 text-sm max-w-md text-center">
        Note: If you cannot look around with your mouse, your browser might be blocking Pointer Lock in this preview iframe. Please open the app in a new tab (using the button in the top right) to play.
      </div>
    </div>
  );
};
