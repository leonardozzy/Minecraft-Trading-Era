# Minecraft: Trading Era

A browser-based voxel sandbox that mixes Minecraft-style exploration, mining, and block building with a stock trading sim, villager negotiation, and AI-assisted market automation.

Built with React, Three.js, TypeScript, Express, and SQLite.

## Key Features

- 3D voxel world with procedural terrain, chunks, caves, ores, trees, water, and placeable blocks.
- Survival sandbox mechanics including mining, building, inventory management, hotbar selection, hunger, health, sanity, and debug coordinates.
- Living world entities including animals, villagers, dropped items, combat, and basic NPC interactions.
- In-game stock market with user accounts, login/register flow, portfolio tracking, transaction history, and simulated Minecraft-themed equities mapped from real-world symbols.
- AI villager negotiation system where players can right-click villagers and bargain over prices through a chat interface.
- AI auto-trading license that unlocks automated buy/sell decisions once the player earns enough Emeralds.
- Achievement system covering exploration, combat, wealth, trading, and AI progression milestones.

## Tech Stack

- Frontend: React 19, TypeScript, Zustand, Tailwind CSS, Recharts, Lucide React.
- Rendering: Three.js with a custom voxel engine, chunk management, raycasting, physics, pointer lock, and world interaction logic.
- Backend: Node.js, Express, SQLite, JWT authentication, bcrypt password hashing.
- Market Data: `yahoo-finance2` for quote data used to drive in-game stock behavior.
- AI: Google GenAI SDK for quant decisions and document helpers, plus an OpenRouter-backed villager negotiation endpoint.

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- A Gemini API key for the Gemini-powered features

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/leonardozzy/Minecraft-Trading-Era.git
   cd Minecraft-Trading-Era
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a local environment file from the example:
   ```bash
   cp .env.example .env
   ```

4. Set your `GEMINI_API_KEY` in `.env`.

5. Start the development server:
   ```bash
   npm run dev
   ```

6. Open the game in your browser:
   ```text
   http://localhost:3000
   ```

## Controls

- `W`, `A`, `S`, `D`: Move
- `Left Click`: Break blocks or attack entities
- `Right Click`: Place blocks or interact with villagers
- `Space`: Jump
- `Double-tap Space`: Toggle flying
- `Shift`: Sneak, and descend while flying
- `Double-tap W`: Sprint
- `1` to `9`: Select hotbar slot
- `E`: Open or close inventory
- `T`: Open or close stock market
- `F3`: Toggle debug overlay
- `Esc`: Release pointer lock and open pause menu

## Gameplay Loop

- Gather materials by mining blocks and defeating animals.
- Sell, trade, and manage Emeralds as your core currency.
- Register or log in through the stock market terminal to unlock portfolio features.
- Buy and sell stocks, review holdings, and monitor transaction history.
- Negotiate with villagers for better item prices.
- Save up 5,000 Emeralds to purchase the AI Auto Trading license.
- Unlock achievements as you progress through combat, building, wealth, and trading milestones.

## Project Structure

- `src/game/`: Core voxel engine, world generation, entities, textures, audio, and player interaction.
- `src/components/ui/`: HUD, menus, inventory, tutorial, achievements, and stock market interface.
- `src/components/VillagerChat.tsx`: Villager negotiation overlay and interaction flow.
- `src/store/`: Zustand state store connecting game state and UI.
- `src/services/`: AI helpers and document-related utilities.
- `server.ts`: Express server, auth routes, stock data, trading APIs, SQLite setup, and villager chat endpoint.

## Notes

- The app runs through `tsx server.ts`, which serves both the API and the Vite-powered frontend in development.
- The SQLite database file is created locally at runtime and is ignored by Git.
- Some AI features depend on external services and valid keys, so they will not work correctly without environment setup.

## License

This project is open source. Add a license file if you want to publish it under a specific license.
