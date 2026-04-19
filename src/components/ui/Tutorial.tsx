import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';

const TUTORIAL_STEPS = [
  {
    title: "Welcome to Voxel Trader!",
    content: "Let's get you started. This is a quick guide to help you survive and thrive.",
    icon: "👋"
  },
  {
    title: "Movement",
    content: "Use W, A, S, D to move around and SPACE to jump. Move your mouse to look around.",
    icon: "🏃"
  },
  {
    title: "Building & Mining",
    content: "Left-Click to break blocks. Right-Click to place blocks. Use number keys 1-9 to select items in your hotbar.",
    icon: "⛏️"
  },
  {
    title: "Inventory",
    content: "Press 'E' to open your inventory. Here you can manage your items and see what you've collected.",
    icon: "🎒"
  },
  {
    title: "Economy & Trading",
    content: "Press 'ESC' to open the pause menu. From there, you can access the Stock Market to trade your mined resources for Emeralds and buy stocks!",
    icon: "📈"
  },
  {
    title: "Achievements",
    content: "Kill animals, mine blocks, and trade stocks to earn achievements. Good luck!",
    icon: "🏆"
  }
];

export const Tutorial: React.FC = () => {
  const { mode, completeTutorial } = useGameStore();
  const [currentStep, setCurrentStep] = useState(0);

  if (mode !== 'tutorial') return null;

  const step = TUTORIAL_STEPS[currentStep];

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTutorial();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 font-sans" style={{ imageRendering: 'pixelated' }}>
      <div className="bg-[#c6c6c6] p-8 w-[500px] relative border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
        
        <div className="flex items-center gap-4 mb-6">
          <div className="text-5xl">{step.icon}</div>
          <h2 className="text-2xl font-bold text-[#3f3f3f]" style={{ textShadow: '2px 2px 0px #fff' }}>
            {step.title}
          </h2>
        </div>
        
        <p className="text-black font-bold text-lg mb-8 min-h-[80px]">
          {step.content}
        </p>
        
        {/* Progress indicators */}
        <div className="flex justify-center gap-2 mb-8">
          {TUTORIAL_STEPS.map((_, idx) => (
            <div 
              key={idx} 
              className={`w-3 h-3 border-2 ${idx === currentStep ? 'bg-[#3f3f3f] border-[#3f3f3f]' : 'bg-white border-[#8b8b8b]'}`} 
            />
          ))}
        </div>

        <div className="flex justify-between items-center">
          <button 
            onClick={completeTutorial} 
            className="text-[#555] hover:text-black font-bold underline"
          >
            Skip Tutorial
          </button>
          <button
            onClick={handleNext}
            className="bg-[#8b8b8b] text-white px-8 py-2 border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white hover:bg-[#9b9b9b] font-bold text-xl active:border-t-white active:border-l-white active:border-b-[#555] active:border-r-[#555]"
          >
            {currentStep < TUTORIAL_STEPS.length - 1 ? 'Next' : 'Start Playing'}
          </button>
        </div>
      </div>
    </div>
  );
};
