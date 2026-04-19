import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { X, Trophy } from 'lucide-react';

export function Achievements() {
  const { mode, setMode, achievements } = useGameStore();

  if (mode !== 'achievements') return null;

  const unlockedCount = achievements.filter(a => a.unlockedAt).length;

  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 font-mono">
      <div className="bg-[#c6c6c6] p-1 border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] w-full max-w-2xl max-h-[80vh] flex flex-col shadow-[8px_8px_0_rgba(0,0,0,0.5)]">
        {/* Header */}
        <div className="bg-[#0000aa] text-white px-2 py-1 flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <Trophy size={16} />
            <span className="font-bold">Achievements.exe</span>
          </div>
          <button 
            onClick={() => setMode('paused')}
            className="bg-[#c6c6c6] text-black p-0.5 border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white"
          >
            <X size={14} />
          </button>
        </div>

        <div className="px-4 pb-2 text-sm mb-4">
          <p>Progress: {unlockedCount} / {achievements.length} Unlocked</p>
          <div className="w-full bg-black h-4 mt-2 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white p-0.5">
            <div 
              className="h-full bg-[#00aa00]" 
              style={{ width: `${(unlockedCount / achievements.length) * 100}%` }}
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
          {achievements.map((achievement) => {
            const isUnlocked = !!achievement.unlockedAt;
            return (
              <div 
                key={achievement.id}
                className={`p-3 border-2 flex items-center gap-4 ${
                  isUnlocked 
                    ? 'bg-white border-t-[#555] border-l-[#555] border-b-white border-r-white' 
                    : 'bg-[#a0a0a0] border-[#888] opacity-70'
                }`}
              >
                <div className={`text-3xl ${!isUnlocked && 'grayscale opacity-50'}`}>
                  {achievement.icon}
                </div>
                <div className="flex-1">
                  <h3 className={`font-bold text-lg ${isUnlocked ? 'text-black' : 'text-[#444]'}`}>
                    {achievement.title}
                  </h3>
                  <p className={isUnlocked ? 'text-[#333]' : 'text-[#555]'}>
                    {achievement.description}
                  </p>
                </div>
                {isUnlocked && achievement.unlockedAt && (
                  <div className="text-xs text-[#666] text-right">
                    Unlocked:<br/>
                    {new Date(achievement.unlockedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
