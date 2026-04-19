import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../../store/gameStore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, Briefcase, History, X, Trash2, Bot, PlusCircle } from 'lucide-react';
import { quantTradeDecision } from '../../services/gemini';

interface Stock {
  symbol: string;
  name: string;
  price: number;
  history: { time: string; price: number }[];
}

interface PortfolioItem {
  id: number;
  symbol: string;
  shares: number;
  avg_price: number;
}

interface Transaction {
  id: number;
  symbol: string;
  type: string;
  shares: number;
  price: number;
  timestamp: string;
}

export const StockMarket: React.FC = () => {
  const { mode, setMode, balance } = useGameStore();
  const [token, setToken] = useState<string | null>(localStorage.getItem('stock_token'));
  const [user, setUser] = useState<{ id: number; username: string; balance: number; has_ai_license: boolean } | null>(null);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [tradeShares, setTradeShares] = useState(100);
  const [activeTab, setActiveTab] = useState<'market' | 'portfolio' | 'history' | 'materials'>('market');
  const [message, setMessage] = useState<{text: string, type: 'success' | 'error'} | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isQuantTrading, setIsQuantTrading] = useState(false);
  const [quantInterval, setQuantInterval] = useState<NodeJS.Timeout | null>(null);

  const latestData = useRef({ stocks, portfolio, user });
  useEffect(() => {
    latestData.current = { stocks, portfolio, user };
  }, [stocks, portfolio, user]);

  const materials = [
    { id: 16, name: 'Diamond Ore', price: 1000 },
    { id: 15, name: 'Iron Ore', price: 200 },
    { id: 14, name: 'Coal Ore', price: 50 },
    { id: 6, name: 'Wood', price: 10 },
    { id: 3, name: 'Stone', price: 5 },
    { id: 2, name: 'Dirt', price: 1 },
    { id: 18, name: 'Porkchop', price: 20 },
    { id: 19, name: 'Mutton', price: 20 },
    { id: 20, name: 'Wool', price: 30 },
    { id: 21, name: 'Time Extension Card', price: 500 },
  ];

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 || res.status === 404) {
      setToken(null);
      localStorage.removeItem('stock_token');
      throw new Error('Unauthorized');
    }
    return res;
  };

  const loadUserData = async () => {
    if (!token) return;
    try {
      const results = await Promise.allSettled([
        fetchWithAuth('/api/user'),
        fetchWithAuth('/api/portfolio'),
        fetchWithAuth('/api/transactions')
      ]);

      const rejected = results.find(r => r.status === 'rejected');
      if (rejected) {
        throw (rejected as PromiseRejectedResult).reason;
      }

      const [userRes, portRes, transRes] = results.map(r => (r as PromiseFulfilledResult<any>).value);

      const userData = await userRes.json();
      setUser(userData);
      useGameStore.setState({ balance: userData.balance });
      setPortfolio(await portRes.json());
      setTransactions(await transRes.json());
    } catch (e: any) {
      if (e.message !== 'Unauthorized') {
        console.error(e);
      }
    }
  };

  const loadStocks = async () => {
    try {
      const res = await fetch('/api/stocks');
      const data = await res.json();
      setStocks(data);
      setSelectedStock(prev => {
        if (!prev) return null;
        const updated = data.find((s: Stock) => s.symbol === prev.symbol);
        return updated || prev;
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (mode === 'stock_market') {
      loadStocks();
      const interval = setInterval(loadStocks, 10000);
      return () => clearInterval(interval);
    }
  }, [mode]);

  useEffect(() => {
    if (mode === 'stock_market' && token) {
      loadUserData();
    }
  }, [mode, token]);

  // Achievement checks
  useEffect(() => {
    if (!stocks.length || !portfolio.length || !transactions.length) return;

    const gameStore = useGameStore.getState();

    // Check diversified profit (5 different stocks with positive profit in portfolio)
    let profitableStocksCount = 0;
    portfolio.forEach(item => {
      const stock = stocks.find(s => s.symbol === item.symbol);
      if (stock && (stock.price > item.avg_price)) {
        profitableStocksCount++;
      }
    });
    if (profitableStocksCount >= 5) {
      gameStore.unlockAchievement('diversified_profit');
    }

    // Check diamond hands (hold a stock for more than 20 minutes)
    const twentyMinsInMs = 20 * 60 * 1000;
    const now = Date.now();
    for (const item of portfolio) {
      const firstBuy = transactions.find(t => t.symbol === item.symbol && t.type === 'buy');
      if (firstBuy && (now - new Date(firstBuy.timestamp).getTime() > twentyMinsInMs)) {
        gameStore.unlockAchievement('diamond_hands');
        break;
      }
    }
  }, [portfolio, transactions, stocks]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        localStorage.setItem('stock_token', data.token);
        setUser(data.user);
        useGameStore.setState({ balance: data.user.balance });
        setAuthError('');
      } else {
        setAuthError(data.error || 'Login failed');
      }
    } catch (e) {
      setAuthError('Network error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, initialBalance: balance })
      });
      const data = await res.json();
      if (data.success) {
        handleLogin(e);
      } else {
        setAuthError(data.error || 'Registration failed');
      }
    } catch (e) {
      setAuthError('Network error');
    }
  };

  const handleTrade = async (type: 'buy' | 'sell') => {
    if (!selectedStock || !token) return;
    try {
      const res = await fetchWithAuth('/api/trade', {
        method: 'POST',
        body: JSON.stringify({ symbol: selectedStock.symbol, type, shares: tradeShares })
      });
      const data = await res.json();
      if (data.success) {
        loadUserData();
        useGameStore.getState().unlockAchievement('trader');
        showMessage(`Successfully ${type === 'buy' ? 'bought' : 'sold'} ${tradeShares} shares of ${selectedStock.symbol}`, 'success');
      } else {
        showMessage(data.error || 'Trade failed', 'error');
      }
    } catch (e: any) {
      showMessage(e.message, 'error');
    }
  };

  const handleBuyMaterial = async (mat: { id: number, name: string, price: number }) => {
    if (balance < mat.price) {
      showMessage('Insufficient emeralds', 'error');
      return;
    }
    try {
      const res = await fetchWithAuth('/api/add-balance', {
        method: 'POST',
        body: JSON.stringify({ amount: -mat.price })
      });
      const data = await res.json();
      if (data.success) {
        await loadUserData(); // updates balance
        
        // Add to inventory
        const { inventory, updateInventory } = useGameStore.getState();
        
        // Find existing stack
        let added = false;
        for (let i = 0; i < inventory.length; i++) {
          if (inventory[i] && inventory[i]!.id === mat.id && inventory[i]!.count < 64) {
            updateInventory(i, { id: mat.id, count: inventory[i]!.count + 1 });
            added = true;
            break;
          }
        }
        
        // If no existing stack, find empty slot
        if (!added) {
          for (let i = 0; i < inventory.length; i++) {
            if (!inventory[i]) {
              updateInventory(i, { id: mat.id, count: 1 });
              added = true;
              break;
            }
          }
        }
        
        if (added) {
          showMessage(`Bought 1 ${mat.name}`, 'success');
        } else {
          // Refund if inventory is full
          await fetchWithAuth('/api/add-balance', {
            method: 'POST',
            body: JSON.stringify({ amount: mat.price })
          });
          await loadUserData();
          showMessage('Inventory full!', 'error');
        }
      } else {
        showMessage(data.error || 'Failed to buy material', 'error');
      }
    } catch (e: any) {
      showMessage(e.message, 'error');
    }
  };

  const handleSellMaterial = async (mat: { id: number, name: string, price: number }) => {
    const { inventory, updateInventory } = useGameStore.getState();
    
    // Check if player has the material
    let foundIndex = -1;
    for (let i = 0; i < inventory.length; i++) {
      if (inventory[i] && inventory[i]!.id === mat.id) {
        foundIndex = i;
        break;
      }
    }

    if (foundIndex === -1) {
      showMessage(`You don't have any ${mat.name} to sell`, 'error');
      return;
    }

    try {
      const sellPrice = Math.max(1, Math.floor(mat.price / 2));

      const res = await fetchWithAuth('/api/add-balance', {
        method: 'POST',
        body: JSON.stringify({ amount: sellPrice })
      });
      const data = await res.json();
      if (data.success) {
        await loadUserData(); // updates balance
        
        // Remove from inventory
        const item = inventory[foundIndex]!;
        if (item.count > 1) {
          updateInventory(foundIndex, { id: mat.id, count: item.count - 1 });
        } else {
          updateInventory(foundIndex, null);
        }
        
        showMessage(`Sold 1 ${mat.name} for ${sellPrice} Emeralds`, 'success');
      } else {
        showMessage('Failed to sell material', 'error');
      }
    } catch (e: any) {
      showMessage('Network error', 'error');
    }
  };

  const handleBuyAILicense = async () => {
    if (!token || !user) return;
    try {
      const res = await fetchWithAuth('/api/buy-ai', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await loadUserData();
        useGameStore.getState().unlockAchievement('quant_trader');
        showMessage('AI Auto Trading License purchased!', 'success');
      } else {
        showMessage(data.error || 'Failed to purchase AI License', 'error');
      }
    } catch (e: any) {
      showMessage(e.message, 'error');
    }
  };

  const executeQuantTrade = async () => {
    if (!token || !user) return;
    try {
      // Fetch latest stocks and portfolio data before making decisions
      const [stocksRes, portRes, userRes] = await Promise.all([
        fetch('/api/stocks'),
        fetchWithAuth('/api/portfolio'),
        fetchWithAuth('/api/user')
      ]);
      
      const currentStocks = await stocksRes.json();
      const currentPortfolio = await portRes.json();
      const currentUser = await userRes.json();

      const decisions = await quantTradeDecision(currentStocks, currentPortfolio, currentUser.balance);
      if (decisions && decisions.length > 0) {
        let successCount = 0;
        for (const decision of decisions) {
          const res = await fetchWithAuth('/api/trade', {
            method: 'POST',
            body: JSON.stringify({ symbol: decision.symbol, type: decision.action, shares: decision.shares })
          });
          const data = await res.json();
          if (data.success) {
            successCount++;
          }
        }
        await loadUserData();
        if (successCount > 0) {
          showMessage(`AI executed ${successCount} trades!`, 'success');
        }
      }
    } catch (e: any) {
      console.error('Quant trading failed:', e);
    }
  };

  const toggleQuantTrade = () => {
    if (!token || !user) return;
    
    if (!user.has_ai_license) {
      showMessage('You need to purchase the AI Trading License first!', 'error');
      return;
    }
    
    if (isQuantTrading) {
      setIsQuantTrading(false);
      if (quantInterval) {
        clearInterval(quantInterval);
        setQuantInterval(null);
      }
      showMessage('AI Auto Trading disabled.', 'success');
    } else {
      setIsQuantTrading(true);
      showMessage('AI Auto Trading enabled. Analyzing...', 'success');
      executeQuantTrade(); // Run immediately once
      const id = setInterval(executeQuantTrade, 10000); // Then run every 10s
      setQuantInterval(id);
    }
  };

  // Cleanup interval on unmount or mode change
  useEffect(() => {
    return () => {
      if (quantInterval) {
        clearInterval(quantInterval);
      }
    };
  }, [quantInterval]);

  const closeMarket = () => {
    setMode('playing');
    document.querySelector('canvas')?.requestPointerLock();
  };

  const handleResetAccount = async () => {
    setShowResetConfirm(false);
    try {
      const res = await fetchWithAuth('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        loadUserData();
        showMessage('Account reset successfully!', 'success');
      } else {
        showMessage(data.error || 'Failed to reset account', 'error');
      }
    } catch (e) {
      showMessage('Network error while resetting account', 'error');
    }
  };

  const handleAddFunds = async () => {
    try {
      const res = await fetchWithAuth('/api/add-funds', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        loadUserData();
        showMessage('Added 10,000 Emeralds for testing!', 'success');
      } else {
        showMessage(data.error || 'Failed to add funds', 'error');
      }
    } catch (e) {
      showMessage('Network error while adding funds', 'error');
    }
  };

  if (mode !== 'stock_market') return null;

  if (!token) {
    return (
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 font-sans" style={{ imageRendering: 'pixelated' }}>
        <div className="bg-[#c6c6c6] p-8 w-96 relative border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
          <button onClick={closeMarket} className="absolute top-2 right-2 text-black hover:text-red-600 font-bold text-xl">
            <X size={24} />
          </button>
          <h2 className="text-2xl font-bold text-[#3f3f3f] mb-6 text-center" style={{ textShadow: '2px 2px 0px #fff' }}>Villager Trading</h2>
          <form className="flex flex-col gap-4">
            <input
              type="text"
              placeholder="Username"
              className="bg-black text-white px-4 py-2 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white outline-none font-mono"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              className="bg-black text-white px-4 py-2 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white outline-none font-mono"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            {authError && <div className="text-red-600 text-sm font-bold">{authError}</div>}
            <div className="flex gap-2 mt-4">
              <button onClick={handleLogin} className="flex-1 bg-[#c6c6c6] text-black py-2 font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">Login</button>
              <button onClick={handleRegister} className="flex-1 bg-[#c6c6c6] text-black py-2 font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">Register</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const totalPortfolioValue = portfolio.reduce((acc, item) => {
    const stock = stocks.find(s => s.symbol === item.symbol);
    return acc + (stock ? stock.price * item.shares : 0);
  }, 0);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 font-sans p-8" style={{ imageRendering: 'pixelated' }}>
      <div className="bg-[#c6c6c6] w-full max-w-6xl h-full max-h-[800px] flex flex-col border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
        {/* Header */}
        <div className="h-16 border-b-4 border-[#555] flex items-center justify-between px-6 bg-[#c6c6c6]">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-[#3f3f3f]" style={{ textShadow: '2px 2px 0px #fff' }}>Villager Trading</h1>
            <div className="flex gap-2 ml-8">
              <button onClick={() => setActiveTab('market')} className={`px-4 py-2 font-bold border-2 ${activeTab === 'market' ? 'bg-[#8b8b8b] text-white border-t-[#555] border-l-[#555] border-b-white border-r-white' : 'bg-[#c6c6c6] text-black border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6]'}`}>Market</button>
              <button onClick={() => setActiveTab('materials')} className={`px-4 py-2 font-bold border-2 ${activeTab === 'materials' ? 'bg-[#8b8b8b] text-white border-t-[#555] border-l-[#555] border-b-white border-r-white' : 'bg-[#c6c6c6] text-black border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6]'}`}>Materials</button>
              <button onClick={() => setActiveTab('portfolio')} className={`px-4 py-2 font-bold border-2 ${activeTab === 'portfolio' ? 'bg-[#8b8b8b] text-white border-t-[#555] border-l-[#555] border-b-white border-r-white' : 'bg-[#c6c6c6] text-black border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6]'}`}>Portfolio</button>
              <button onClick={() => setActiveTab('history')} className={`px-4 py-2 font-bold border-2 ${activeTab === 'history' ? 'bg-[#8b8b8b] text-white border-t-[#555] border-l-[#555] border-b-white border-r-white' : 'bg-[#c6c6c6] text-black border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6]'}`}>History</button>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[#3f3f3f] font-bold text-sm">
            {!user?.has_ai_license ? (
              <button 
                onClick={handleBuyAILicense} 
                disabled={!token || balance < 5000}
                className="p-1.5 font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white bg-[#ffd700] text-black hover:bg-[#ffea00] disabled:opacity-50 shrink-0"
                title="Buy AI Trading License (5000 Emeralds)"
              >
                <Bot size={20} />
              </button>
            ) : (
              <button 
                onClick={toggleQuantTrade} 
                disabled={!token}
                className={`p-1.5 font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50 shrink-0 ${isQuantTrading ? 'bg-blue-200 text-blue-900 hover:bg-blue-300' : 'bg-[#c6c6c6] text-black hover:bg-[#d6d6d6]'}`}
                title={isQuantTrading ? "AI Auto Trading: ON" : "AI Auto Trading: OFF"}
              >
                <Bot size={20} className={isQuantTrading ? "animate-pulse" : ""} />
              </button>
            )}
            <div className="flex items-center gap-1 whitespace-nowrap">
              <Wallet size={16} />
              <span>Bal: <span className="text-[#00aa00] font-mono">{balance.toFixed(2)}</span></span>
            </div>
            <div className="flex items-center gap-1 whitespace-nowrap">
              <Briefcase size={16} />
              <span>Tot: <span className="text-[#00aa00] font-mono">{(balance + totalPortfolioValue).toFixed(2)}</span></span>
            </div>
            <button onClick={handleAddFunds} className="p-1 hover:bg-[#8b8b8b] hover:text-white border-2 border-transparent hover:border-t-[#555] hover:border-l-[#555] hover:border-b-white hover:border-r-white text-[#00aa00] shrink-0" title="Add 10k Emeralds (Cheat)">
              <PlusCircle size={20} />
            </button>
            <button onClick={() => setShowResetConfirm(true)} className="p-1 hover:bg-[#8b8b8b] hover:text-white border-2 border-transparent hover:border-t-[#555] hover:border-l-[#555] hover:border-b-white hover:border-r-white text-[#aa0000] shrink-0" title="Reset Account">
              <Trash2 size={20} />
            </button>
            <button onClick={closeMarket} className="p-1 hover:bg-[#8b8b8b] hover:text-white border-2 border-transparent hover:border-t-[#555] hover:border-l-[#555] hover:border-b-white hover:border-r-white shrink-0">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Toast Message */}
        {message && (
          <div className={`absolute top-20 left-1/2 transform -translate-x-1/2 px-6 py-3 font-bold border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] z-50 ${message.type === 'success' ? 'bg-[#c6c6c6] text-[#00aa00]' : 'bg-[#c6c6c6] text-[#aa0000]'}`}>
            {message.text}
          </div>
        )}

        {/* Reset Confirmation Modal */}
        {showResetConfirm && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-[#c6c6c6] p-6 max-w-md border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
              <h3 className="text-xl font-bold text-[#aa0000] mb-4" style={{ textShadow: '1px 1px 0px #fff' }}>Warning: Reset Account</h3>
              <p className="text-[#3f3f3f] font-bold mb-6">
                Are you sure you want to reset your account? All your emeralds, portfolio, and history will be cleared and reset to 1,000 Emeralds.
              </p>
              <div className="flex gap-4">
                <button onClick={handleResetAccount} className="flex-1 bg-[#c6c6c6] text-[#aa0000] py-2 font-bold border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                  Confirm Reset
                </button>
                <button onClick={() => setShowResetConfirm(false)} className="flex-1 bg-[#c6c6c6] text-black py-2 font-bold border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'market' && (
            <>
              {/* Stock List */}
              <div className="w-80 border-r-4 border-[#555] flex flex-col bg-[#c6c6c6]">
                <div className="p-3 border-b-4 border-[#555] text-sm font-bold text-[#3f3f3f] flex justify-between bg-[#8b8b8b] text-white">
                  <span>Item / ID</span>
                  <span>Price</span>
                </div>
                <div className="flex-1 overflow-y-auto bg-[#8b8b8b] p-2">
                  {stocks.map(stock => {
                    const prevPrice = stock.history.length > 1 ? stock.history[stock.history.length - 2].price : stock.price;
                    const isUp = stock.price >= prevPrice;
                    return (
                      <div 
                        key={stock.symbol}
                        onClick={() => setSelectedStock(stock)}
                        className={`p-3 mb-2 border-2 cursor-pointer flex justify-between items-center ${selectedStock?.symbol === stock.symbol ? 'bg-[#c6c6c6] border-t-white border-l-white border-b-[#555] border-r-[#555]' : 'bg-[#a0a0a0] border-t-[#555] border-l-[#555] border-b-white border-r-white hover:bg-[#b0b0b0]'}`}
                      >
                        <div>
                          <div className="font-bold text-black">{stock.name}</div>
                          <div className="text-xs text-[#3f3f3f]">{stock.symbol}</div>
                        </div>
                        <div className={`font-mono font-bold ${isUp ? 'text-[#00aa00]' : 'text-[#aa0000]'}`}>
                          {stock.price.toFixed(2)} E
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart & Trading */}
              <div className="flex-1 flex flex-col bg-[#8b8b8b] p-4">
                {selectedStock ? (
                  <div className="h-full flex flex-col border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white bg-[#c6c6c6]">
                    <div className="p-6 border-b-4 border-[#555] flex justify-between items-end">
                      <div>
                        <h2 className="text-3xl font-bold text-[#3f3f3f]" style={{ textShadow: '2px 2px 0px #fff' }}>{selectedStock.name}</h2>
                        <div className="text-[#555] font-bold">{selectedStock.symbol}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-4xl font-mono font-bold text-[#00aa00]">{selectedStock.price.toFixed(2)} Emeralds</div>
                      </div>
                    </div>
                    
                    <div className="flex-1 p-6 bg-black m-4 border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={selectedStock.history}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                          <XAxis dataKey="time" stroke="#aaa" tick={{fill: '#aaa', fontSize: 12}} />
                          <YAxis domain={['auto', 'auto']} stroke="#aaa" tick={{fill: '#aaa', fontSize: 12}} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#c6c6c6', borderColor: '#555', color: '#000', borderWidth: 4 }}
                            itemStyle={{ color: '#00aa00', fontWeight: 'bold' }}
                          />
                          <Line type="stepAfter" dataKey="price" stroke="#55FF55" strokeWidth={3} dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="h-24 border-t-4 border-[#555] p-4 flex items-center justify-center gap-8">
                      <div className="flex items-center gap-4">
                        <label className="text-[#3f3f3f] font-bold">Amount:</label>
                        <input 
                          type="number" 
                          value={tradeShares}
                          onChange={e => setTradeShares(Math.max(1, parseInt(e.target.value) || 0))}
                          step={10}
                          className="bg-black text-white px-4 py-2 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white w-32 outline-none font-mono"
                        />
                      </div>
                      <button onClick={() => handleTrade('buy')} className="bg-[#c6c6c6] text-[#00aa00] px-8 py-2 font-bold text-lg flex items-center gap-2 border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                        <TrendingUp size={20} /> Buy
                      </button>
                      <button onClick={() => handleTrade('sell')} className="bg-[#c6c6c6] text-[#aa0000] px-8 py-2 font-bold text-lg flex items-center gap-2 border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                        <TrendingDown size={20} /> Sell
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-white font-bold text-xl">
                    Select an item to trade
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'materials' && (
            <div className="flex-1 p-8 bg-[#8b8b8b] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {materials.map(mat => (
                  <div key={mat.id} className="bg-[#c6c6c6] p-6 border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] flex flex-col items-center">
                    <h3 className="font-bold text-2xl text-[#3f3f3f] mb-2" style={{ textShadow: '1px 1px 0px #fff' }}>{mat.name}</h3>
                    <div className="text-[#00aa00] font-mono font-bold text-lg mb-4 text-center">
                      Buy: {mat.price} E<br/>
                      Sell: {Math.max(1, Math.floor(mat.price / 2))} E
                    </div>
                    <div className="flex gap-2 w-full">
                      <button onClick={() => handleBuyMaterial(mat)} className="flex-1 bg-[#c6c6c6] text-black py-2 font-bold text-lg border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                        Buy 1
                      </button>
                      <button onClick={() => handleSellMaterial(mat)} className="flex-1 bg-[#c6c6c6] text-black py-2 font-bold text-lg border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                        Sell 1
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="flex-1 p-8 bg-[#8b8b8b] overflow-y-auto">
              <div className="bg-[#c6c6c6] border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] p-1">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#8b8b8b] text-white">
                    <tr>
                      <th className="p-3 border-2 border-[#555]">Item</th>
                      <th className="p-3 border-2 border-[#555] text-right">Amount</th>
                      <th className="p-3 border-2 border-[#555] text-right">Avg Price</th>
                      <th className="p-3 border-2 border-[#555] text-right">Current Price</th>
                      <th className="p-3 border-2 border-[#555] text-right">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="bg-[#c6c6c6] text-black font-bold">
                    {portfolio.map(item => {
                      const stock = stocks.find(s => s.symbol === item.symbol);
                      const currentPrice = stock?.price || 0;
                      const profit = (currentPrice - item.avg_price) * item.shares;
                      const isProfit = profit >= 0;
                      return (
                        <tr key={item.id} className="hover:bg-[#d6d6d6]">
                          <td className="p-3 border-2 border-[#8b8b8b]">
                            <div>{stock?.name || item.symbol}</div>
                            <div className="text-xs text-[#555]">{item.symbol}</div>
                          </td>
                          <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{item.shares}</td>
                          <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{item.avg_price.toFixed(2)} E</td>
                          <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{currentPrice.toFixed(2)} E</td>
                          <td className={`p-3 border-2 border-[#8b8b8b] text-right font-mono ${isProfit ? 'text-[#00aa00]' : 'text-[#aa0000]'}`}>
                            {isProfit ? '+' : ''}{profit.toFixed(2)} E
                          </td>
                        </tr>
                      );
                    })}
                    {portfolio.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-[#555]">No items in portfolio</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="flex-1 p-8 bg-[#8b8b8b] overflow-y-auto">
              <div className="bg-[#c6c6c6] border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] p-1">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#8b8b8b] text-white">
                    <tr>
                      <th className="p-3 border-2 border-[#555]">Time</th>
                      <th className="p-3 border-2 border-[#555]">Item</th>
                      <th className="p-3 border-2 border-[#555]">Action</th>
                      <th className="p-3 border-2 border-[#555] text-right">Price</th>
                      <th className="p-3 border-2 border-[#555] text-right">Amount</th>
                      <th className="p-3 border-2 border-[#555] text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="bg-[#c6c6c6] text-black font-bold">
                    {transactions.map(tx => (
                      <tr key={tx.id} className="hover:bg-[#d6d6d6]">
                        <td className="p-3 border-2 border-[#8b8b8b] text-[#555] text-sm">{new Date(tx.timestamp).toLocaleString()}</td>
                        <td className="p-3 border-2 border-[#8b8b8b]">{tx.symbol}</td>
                        <td className={`p-3 border-2 border-[#8b8b8b] ${tx.type === 'buy' ? 'text-[#00aa00]' : 'text-[#aa0000]'}`}>
                          {tx.type === 'buy' ? 'Buy' : 'Sell'}
                        </td>
                        <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{tx.price.toFixed(2)} E</td>
                        <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{tx.shares}</td>
                        <td className="p-3 border-2 border-[#8b8b8b] text-right font-mono">{(tx.price * tx.shares).toFixed(2)} E</td>
                      </tr>
                    ))}
                    {transactions.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-[#555]">No transaction history</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
