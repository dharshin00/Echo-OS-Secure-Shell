# Portfolio

## Project description

Echo OS is a local shell interaction prototype that translates voice and text into constrained operations. A review step makes the proposed arguments and risk visible. The Windows demonstration uses real workspace operations and local telemetry. The Linux execution path awaits platform verification.

## Resume bullets

- Built a 19-intent shell prototype with React, TypeScript, Node.js, SQLite, Python, Vosk and psutil, including editable offline speech input and a restricted Windows demo.
- Implemented Fenwick-tree weighted suggestions and a persistent binary-heap scheduler. Compared cumulative selection against linear scans and priority scheduling against FIFO.
- Verified 26 automated tests and Edge workflows covering workspace boundaries, expiring confirmation, scheduling, redaction and local audio upload.

## Three-minute demonstration

| Time | Action |
|---|---|
| 0:00–0:30 | Identify restricted demo mode. Inspect CPU and memory. |
| 0:30–1:00 | Type or speak “list files”, inspect the preview, then run it. |
| 1:00–1:30 | Find txt files and confirm a fresh directory. Show rejection of an unknown command. |
| 1:30–2:00 | Schedule a listing in five seconds and inspect its final state. |
| 2:00–2:30 | Select a Fenwick node and explain the cumulative weight. |
| 2:30–3:00 | Show the laboratory results. Explain the two grammar misses and Linux limitation. |

## Interview questions

**Why use a Fenwick tree?** It gives logarithmic updates and cumulative lookups. Small catalogues can favor a linear scan.

**How do you prevent accidental execution?** A full grammar match, explicit operand checks, a preview ticket and fresh validation precede execution. Destructive operations require confirmation.

**What did priority scheduling improve?** Simulated high-priority waiting time fell while overall mean waiting time rose slightly.

## Research abstract

We evaluated a constrained voice and text interface using synthetic requests, local execution controls and matched scheduling workloads. The grammar classified 18 of 20 prompts correctly. The policy laboratory matched all 16 expected outcomes. Weighted selection benefited from larger catalogues, while priority scheduling redistributed waiting time. These preliminary Windows results motivate independent speech, Linux and usability evaluations.

[Command centre](docs/screenshots/centre.png) · [Adaptive intelligence](docs/screenshots/tree.png)
