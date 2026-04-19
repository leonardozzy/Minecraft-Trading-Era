import React, { useState, useRef, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { BlockType } from '../game/Blocks';

export const VillagerChat: React.FC = () => {
  const { villagerChat, closeVillagerChat, addChatMessage, updateVillagerChatStatus, balance, addBalance, addToInventory } = useGameStore();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [villagerChat.history]);

  if (!villagerChat.isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || villagerChat.status !== 'negotiating') return;

    const userMessage = input.trim();
    setInput('');
    addChatMessage({ role: 'user', text: userMessage });
    setIsLoading(true);

    try {
      const token = localStorage.getItem('stock_token');
      if (!token) {
        addChatMessage({ role: 'villager', text: "(You need to be logged in to trade)" });
        setIsLoading(false);
        return;
      }

      const response = await fetch('/api/villager-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: userMessage,
          history: villagerChat.history,
          item: villagerChat.item,
          currentPrice: villagerChat.price
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to chat');
      }

      const data = await response.json();
      
      addChatMessage({ role: 'villager', text: data.reply });
      updateVillagerChatStatus(data.newPrice, data.status);
      
      // Update the villager's price in the game world
      if (data.newPrice !== villagerChat.price) {
        const engine = (window as any).gameEngine;
        if (engine && engine.world) {
          const villager = engine.world.villagers.find((v: any) => v.mesh.uuid === villagerChat.villagerId);
          if (villager) {
            villager.tradePrice = data.newPrice;
          }
        }
      }

    } catch (error: any) {
      console.error(error);
      addChatMessage({ role: 'villager', text: `(Error: ${error.message || "The villager ignores you..."})` });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    closeVillagerChat();
  };

  const handleBuy = async () => {
    if (balance >= villagerChat.price) {
      // Deduct balance
      const token = localStorage.getItem('stock_token');
      if (token) {
        try {
          await fetch('/api/add-balance', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ amount: -villagerChat.price })
          });
          addBalance(-villagerChat.price);
          
          let blockId = BlockType.DiamondOre;
          if (villagerChat.item === "Time Extension Card") blockId = BlockType.TimeExtensionCard;
          else if (villagerChat.item === "Enchanted Apple") blockId = BlockType.Porkchop;
          else if (villagerChat.item === "Mending Book") blockId = BlockType.Wool;
          
          addToInventory({ id: blockId, count: 1 });
          
          // Mark villager as sold out
          const engine = (window as any).gameEngine;
          if (engine && engine.world) {
            const villager = engine.world.villagers.find((v: any) => v.mesh.uuid === villagerChat.villagerId);
            if (villager) {
              villager.hasSoldItem = true;
            }
          }
          
          alert(`You bought ${villagerChat.item} for ${villagerChat.price} Emeralds!`);
          handleClose();
        } catch (e) {
          console.error(e);
        }
      }
    } else {
      alert("Not enough Emeralds!");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 pointer-events-auto p-4">
      <div className="bg-[#c6c6c6] border-4 border-white p-6 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl" style={{ imageRendering: 'pixelated' }}>
        
        <div className="flex justify-between items-center mb-4 border-b-4 border-[#555] pb-2 shrink-0">
          <h2 className="text-2xl font-bold text-[#333]">Trading with Villager</h2>
          <button 
            onClick={handleClose}
            className="text-xl font-bold text-red-600 hover:text-red-800 px-2"
          >
            X
          </button>
        </div>

        <div className="flex gap-4 mb-4 bg-[#8b8b8b] p-4 border-2 border-[#333] text-white shrink-0">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-yellow-300">{villagerChat.item}</h3>
            <p className="text-lg">Current Price: <span className="font-bold text-green-400">{typeof villagerChat.price === 'number' ? villagerChat.price.toFixed(2) : villagerChat.price} Emeralds</span></p>
            <p className="text-sm mt-1">Your Balance: {balance.toFixed(2)} Emeralds</p>
          </div>
          <div className="flex flex-col justify-center">
            {villagerChat.status === 'agreed' ? (
              <button 
                onClick={handleBuy}
                className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-6 border-b-4 border-green-800 active:border-b-0 active:mt-1"
              >
                Buy Now
              </button>
            ) : villagerChat.status === 'refused' ? (
              <div className="text-red-500 font-bold text-xl">Trade Refused</div>
            ) : (
              <div className="text-yellow-400 font-bold">Negotiating...</div>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-black/80 border-2 border-[#555] p-4 overflow-y-auto mb-4 flex flex-col gap-2 font-mono">
          {villagerChat.history.map((msg, i) => (
            <div key={i} className={`p-2 rounded max-w-[80%] ${msg.role === 'user' ? 'bg-blue-900/50 text-blue-100 self-end' : 'bg-green-900/50 text-green-100 self-start'}`}>
              <span className="font-bold opacity-50 text-xs block mb-1">{msg.role === 'user' ? 'You' : 'Villager'}</span>
              {msg.text}
            </div>
          ))}
          {isLoading && (
            <div className="bg-green-900/50 text-green-100 self-start p-2 rounded animate-pulse">
              Hmm...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSend} className="flex gap-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || villagerChat.status !== 'negotiating'}
            placeholder={villagerChat.status === 'negotiating' ? "Type your offer or argument..." : "Chat ended."}
            className="flex-1 bg-white border-2 border-[#555] p-2 text-black font-mono focus:outline-none focus:border-blue-500 disabled:opacity-50"
          />
          <button 
            type="submit"
            disabled={isLoading || !input.trim() || villagerChat.status !== 'negotiating'}
            className="bg-[#777] hover:bg-[#888] disabled:opacity-50 text-white font-bold py-2 px-6 border-b-4 border-[#333] active:border-b-0 active:mt-1"
          >
            Say
          </button>
        </form>

      </div>
    </div>
  );
};
