# Architecture

```mermaid
flowchart LR
 UI[React console] -->|PCM POST| V[Vosk helper]
 V -->|text for review| UI
 UI -->|same-origin WebSocket| API[Node service]
 API --> P[Grammar and catalogue]
 P --> S[Path and confirmation checks]
 S --> E[Execution adapter]
 API --> Q[Due jobs and priority heap]
 Q --> S
 E --> DB[(SQLite)]
 DB --> R[Fenwick weights]
 R --> UI
 API --> M[psutil and OS metrics]
```

Node 24 provides HTTP, child process control and SQLite. Python runs isolated helper processes for psutil and Vosk. React TSX is bundled with esbuild. The UI uses authored CSS and Lucide icons. No hosted services or API keys are required.

## Local protocol

GET /health returns linux and active. GET /api/catalog, /api/jobs and /api/metrics require X-Echo-Client set to local. POST /speech requires the exact local Origin and accepts at most 960000 bytes of signed little-endian mono PCM at 16 kHz. The response is editable plain text.

Connect to /ws from the application origin. Send JSON with action state to retrieve the workspace, history, catalogue, metrics and usage. Send preview with text and source (text, direct, voice or file). Return the same text, source and ticket with action run, adding confirm true for modifications. Output events carry stdout or stderr and completion carries done and state. Other actions are stop, benchmark, reset and schedule. Schedule takes text, priority 0–2, delay 0–86400 seconds and repeat 0, 60 or 3600 seconds. Job cancellation is a confirmed command. Each connection owns its working directory and foreground process.

SQLite stores successful frequencies, audit metadata and job state in .data/echo.db. Workspace and backup snapshots live separately under .data. Jobs store intent IDs without user arguments. History exports contain up to 1000 recent rows. The browser holds typed commands in memory for arrow navigation.
