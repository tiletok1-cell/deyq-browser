# Deyq Browser (Test Build v0.2)

## Lokal starten
1) Node.js (LTS) installieren
2) ZIP entpacken
3) Im Ordner `deyq-browser`:
   npm install
4) Start:
   npm start

## Optional: API Key Hook
macOS/Linux:
  DEYQ_API_KEY="abc123" npm start
Windows PowerShell:
  $env:DEYQ_API_KEY="abc123"; npm start

## Windows Installer bauen (optional)
Im Projektordner:
  npm run dist
Output:
  release/
