import React from 'react';
import { useGameStore } from '../../store/gameStore';

export const MainMenu: React.FC = () => {
  const { mode, setMode, hasSeenTutorial } = useGameStore();

  if (mode !== 'menu') return null;

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>
      
      <div className="relative z-10 flex flex-col items-center">
        <h1 className="text-5xl md:text-7xl text-white font-bold mb-2 tracking-widest text-center" style={{ textShadow: '4px 4px 0 #333, 8px 8px 0 #000' }}>
          MINECRAFT
        </h1>
        <h2 className="text-3xl md:text-4xl text-yellow-400 font-bold mb-12 tracking-wider text-center" style={{ textShadow: '3px 3px 0 #333' }}>
          TRADING ERA
        </h2>
        
        <div className="flex flex-col gap-4 w-72">
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => {
            if (!hasSeenTutorial) {
              setMode('tutorial');
            } else {
              setMode('playing');
              document.querySelector('canvas')?.requestPointerLock();
            }
          }}
        >
          Singleplayer
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => setMode('tutorial')}
        >
          How to Play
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
    </div>
  );
};
