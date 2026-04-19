import express from 'express';
import { createServer as createViteServer } from 'vite';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import YahooFinance from 'yahoo-finance2';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

const JWT_SECRET = 'super-secret-key-for-stock-market';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize SQLite database
  const db = await open({
    filename: './database.sqlite',
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT,
      balance REAL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS portfolio (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      symbol TEXT,
      shares INTEGER,
      avg_price REAL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      symbol TEXT,
      type TEXT,
      shares INTEGER,
      price REAL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  try {
    await db.exec('ALTER TABLE users ADD COLUMN has_ai_license BOOLEAN DEFAULT 0');
  } catch (e) {
    // Column might already exist
  }

  // Reset existing users with 1000000 balance to 0, and give everyone at least 1000
  await db.exec('UPDATE users SET balance = 1000 WHERE balance = 1000000 OR balance < 1000');

  // Real US Stock Market Data mapped to Minecraft themes
  const realCompanies = [
    { symbol: 'NEM', name: 'Diamond Pickaxe Co. (NEM)' },
    { symbol: 'AMZN', name: 'Villager Trading LLC (AMZN)' },
    { symbol: 'LMT', name: 'Iron Golem Security (LMT)' },
    { symbol: 'GOLD', name: 'Nether Gold Mining (GOLD)' },
    { symbol: 'NVDA', name: 'Redstone Engineering (NVDA)' },
    { symbol: 'WY', name: 'Oak Wood Timbers (WY)' },
    { symbol: 'VMC', name: 'Cobblestone Builders (VMC)' },
    { symbol: 'FDX', name: 'Obsidian Logistics (FDX)' },
    { symbol: 'RTX', name: 'Creeper Explosives (RTX)' },
    { symbol: 'TSLA', name: 'Ender Pearl Transport (TSLA)' },
    { symbol: 'DOW', name: 'Slimeball Bouncing Inc. (DOW)' },
    { symbol: 'NTR', name: 'Skeleton Bone Meal (NTR)' },
    { symbol: 'TSN', name: 'Porkchop Farms (TSN)' },
    { symbol: 'AAPL', name: 'Golden Apple Orchards (AAPL)' },
    { symbol: 'PFE', name: 'Brewing Stand Potions (PFE)' },
    { symbol: 'MSFT', name: 'Enchanted Booksellers (MSFT)' },
    { symbol: 'NUE', name: 'Netherite Forging (NUE)' },
    { symbol: 'DAL', name: 'Ender Dragon Airways (DAL)' }
  ];

  const stocks = realCompanies.map(company => ({
    symbol: company.symbol,
    name: company.name,
    price: 100, // Default before fetch
    history: [] as { time: string; price: number }[]
  }));

  const symbols = realCompanies.map(c => c.symbol);

  const updatePrices = async () => {
    try {
      const quotes = await yahooFinance.quote(symbols);
      const now = new Date().toLocaleTimeString();

      quotes.forEach(quote => {
        const stock = stocks.find(s => s.symbol === quote.symbol);
        if (stock && quote.regularMarketPrice) {
          const realPrice = quote.regularMarketPrice;
          if (stock.history.length === 0) {
            stock.price = realPrice;
          } else {
            // Add significant volatility (+/- 3%) to make the game fun
            const volatility = 0.06;
            const randomChange = 1 + (Math.random() - 0.5) * volatility;
            
            // Apply random change to current price for a cumulative trend
            let newPrice = stock.price * randomChange;
            
            // Add a slight gravity towards the real stock price (10% correction per tick)
            // so it doesn't drift infinitely away from reality
            newPrice += (realPrice - newPrice) * 0.1;
            
            // Prevent price from dropping below 1
            stock.price = Math.max(1, newPrice);
          }
          
          stock.history.push({ time: now, price: stock.price });
          if (stock.history.length > 50) stock.history.shift(); // Keep last 50 points
        }
      });
    } catch (err) {
      console.error('Failed to fetch stock prices:', err);
    }
  };

  // Initial fetch
  updatePrices();

  // Update stock prices every 10 seconds to avoid API rate limits
  setInterval(updatePrices, 10000);

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // API Routes
  app.post('/api/register', async (req, res) => {
    const { username, password, initialBalance } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const balance = Math.max(1000, initialBalance ? Number(initialBalance) : 0);
      await db.run('INSERT INTO users (username, password, balance) VALUES (?, ?, ?)', [username, hashedPassword, balance]);
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ error: 'Username already exists' });
    }
  });

  app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
    if (user && await bcrypt.compare(password, user.password)) {
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
      res.json({ token, user: { id: user.id, username: user.username, balance: user.balance, has_ai_license: user.has_ai_license } });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  app.get('/api/user', authenticate, async (req: any, res) => {
    const user = await db.get('SELECT id, username, balance, has_ai_license FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });

  app.post('/api/buy-ai', authenticate, async (req: any, res) => {
    try {
      await db.run('BEGIN TRANSACTION');
      const user = await db.get('SELECT balance, has_ai_license FROM users WHERE id = ?', [req.user.id]);
      if (!user) {
        await db.run('ROLLBACK');
        return res.status(404).json({ error: 'User not found' });
      }
      if (user.has_ai_license) {
        await db.run('ROLLBACK');
        return res.status(400).json({ error: 'Already purchased AI License' });
      }
      if (user.balance < 5000) {
        await db.run('ROLLBACK');
        return res.status(400).json({ error: 'Insufficient balance (Need 5000 Emeralds)' });
      }
      
      await db.run('UPDATE users SET balance = balance - 5000, has_ai_license = 1 WHERE id = ?', [req.user.id]);
      await db.run('COMMIT');
      res.json({ success: true });
    } catch (err: any) {
      await db.run('ROLLBACK');
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/add-funds', authenticate, async (req: any, res) => {
    try {
      await db.run('UPDATE users SET balance = balance + 10000 WHERE id = ?', [req.user.id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/stocks', (req, res) => {
    res.json(stocks);
  });

  app.get('/api/portfolio', authenticate, async (req: any, res) => {
    const portfolio = await db.all('SELECT * FROM portfolio WHERE user_id = ? AND shares > 0', [req.user.id]);
    res.json(portfolio);
  });

  app.get('/api/transactions', authenticate, async (req: any, res) => {
    const transactions = await db.all('SELECT * FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50', [req.user.id]);
    res.json(transactions);
  });

  app.post('/api/trade', authenticate, async (req: any, res) => {
    const { symbol, type } = req.body; // type: 'buy' or 'sell'
    const shares = Number(req.body.shares);
    if (isNaN(shares) || shares <= 0) return res.status(400).json({ error: 'Invalid shares amount' });

    const stock = stocks.find(s => s.symbol === symbol);
    if (!stock) return res.status(404).json({ error: 'Stock not found' });

    const price = stock.price;
    const totalCost = price * shares;

    try {
      await db.run('BEGIN TRANSACTION');
      const user = await db.get('SELECT balance FROM users WHERE id = ?', [req.user.id]);
      if (!user) {
        await db.run('ROLLBACK');
        return res.status(404).json({ error: 'User not found' });
      }
      
      const position = await db.get('SELECT * FROM portfolio WHERE user_id = ? AND symbol = ?', [req.user.id, symbol]);

      if (type === 'buy') {
        if (user.balance < totalCost) throw new Error('Insufficient balance');
        await db.run('UPDATE users SET balance = balance - ? WHERE id = ?', [totalCost, req.user.id]);
        
        if (position) {
          const newShares = position.shares + shares;
          const newAvgPrice = ((position.shares * position.avg_price) + totalCost) / newShares;
          await db.run('UPDATE portfolio SET shares = ?, avg_price = ? WHERE id = ?', [newShares, newAvgPrice, position.id]);
        } else {
          await db.run('INSERT INTO portfolio (user_id, symbol, shares, avg_price) VALUES (?, ?, ?, ?)', [req.user.id, symbol, shares, price]);
        }
      } else if (type === 'sell') {
        if (!position || position.shares < shares) throw new Error('Insufficient shares');
        await db.run('UPDATE users SET balance = balance + ? WHERE id = ?', [totalCost, req.user.id]);
        await db.run('UPDATE portfolio SET shares = shares - ? WHERE id = ?', [shares, position.id]);
      }

      await db.run('INSERT INTO transactions (user_id, symbol, type, shares, price) VALUES (?, ?, ?, ?, ?)', [req.user.id, symbol, type, shares, price]);
      await db.run('COMMIT');
      res.json({ success: true });
    } catch (err: any) {
      await db.run('ROLLBACK');
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/reset', authenticate, async (req: any, res) => {
    try {
      await db.run('BEGIN TRANSACTION');
      await db.run('DELETE FROM portfolio WHERE user_id = ?', [req.user.id]);
      await db.run('DELETE FROM transactions WHERE user_id = ?', [req.user.id]);
      await db.run('UPDATE users SET balance = 1000 WHERE id = ?', [req.user.id]);
      await db.run('COMMIT');
      res.json({ success: true });
    } catch (err: any) {
      await db.run('ROLLBACK');
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/add-balance', authenticate, async (req: any, res) => {
    const { amount } = req.body;
    try {
      if (amount < 0) {
        const user = await db.get('SELECT balance FROM users WHERE id = ?', [req.user.id]);
        if (user.balance + amount < 0) {
          return res.status(400).json({ error: 'Insufficient balance' });
        }
      }
      await db.run('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, req.user.id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/villager-chat', authenticate, async (req: any, res) => {
    const { message, history, item, currentPrice } = req.body;
    
    try {
      const systemInstruction = `You are a Minecraft villager selling a ${item}. The current price is ${currentPrice} Emeralds.
You are a bit greedy but can be persuaded if the player is polite, uses good arguments, or flatters you.
If the player is rude, you get angry and might refuse to trade.
The minimum price you will accept is ${Math.floor(currentPrice * 0.5)} Emeralds.
Respond in character (e.g., "Hmm", "Hrmm").

You must respond in JSON format with the following schema:
{
  "reply": "Your response to the player",
  "newPrice": <number, the updated price, or the same price if no discount>,
  "status": "negotiating" | "agreed" | "refused"
}

If you agree to the trade, set status to "agreed".
If you are too angry to trade, set status to "refused".
Otherwise, keep status as "negotiating".`;

      const formattedHistory = history.map((msg: any) => ({
        role: msg.role === 'villager' ? 'assistant' : 'user',
        content: msg.text
      }));

      const messages = [
        { role: 'system', content: systemInstruction },
        ...formattedHistory,
        { role: 'user', content: message }
      ];

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer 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`,
          'HTTP-Referer': 'https://ai.studio',
          'X-Title': 'Minecraft Clone'
        },
        body: JSON.stringify({
          model: 'deepseek/deepseek-chat',
          messages: messages,
          response_format: { type: 'json_object' },
          temperature: 0.7,
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (response.status === 429) {
          throw new Error('The villager is thinking too hard right now (Rate Limited). Please try again in a few seconds.');
        }
        throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const responseText = data.choices[0].message.content;
      
      if (!responseText) throw new Error("No response from OpenRouter");
      
      const parsed = JSON.parse(responseText);
      res.json(parsed);
    } catch (err: any) {
      console.error('Villager chat error:', err);
      res.status(500).json({ error: 'Failed to communicate with villager' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
