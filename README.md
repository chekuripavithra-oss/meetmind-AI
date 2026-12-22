# MeetMind AI
1. Install Node.js 22.13 or newer.
2. In this folder run `npm start`, then open http://localhost:3001 in Chrome or Edge.
3. For real AI: copy `.env.example` to `.env`, add your Anthropic API key, restart.

Without a key the app runs in **demo mode**: it shows a fixed sample result, not an analysis of your text.

- Speech recognition uses the browser's Web Speech API (needs internet and microphone permission).
- Data is saved in a SQLite database, `meetmind.db`, in this folder. Copy that file to back it up.
- The API key stays on the server (`server.js`). The server only accepts connections from this computer.
