import React from 'react';
import { useGameStore } from '../../store/gameStore';

export const PauseMenu: React.FC = () => {
  const { mode, setMode, isBannedFromResearch } = useGameStore();

  if (mode !== 'paused') return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-40">
      <h2 className="text-4xl text-white font-bold mb-8">Game Paused</h2>
      
      <div className="flex flex-col gap-4 w-64">
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => {
            // Re-request pointer lock to resume
            document.querySelector('canvas')?.requestPointerLock();
          }}
        >
          Back to Game
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => setMode('stock_market')}
        >
          Open Stock Market
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => setMode('achievements')}
        >
          Achievements
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => setMode('tutorial')}
        >
          How to Play
        </button>
        <button
          className="bg-gray-400 hover:bg-gray-300 border-b-4 border-gray-600 active:border-b-0 active:translate-y-1 text-black font-bold py-3 px-4 text-xl"
          onClick={() => setMode('menu')}
        >
          Save and Quit to Title
        </button>
      </div>
    </div>
  );
};
