# Echo OS · Intelligent Voice-Controlled Secure Linux Shell

**Speak naturally. Execute securely. Control intelligently.**

Echo OS is a local shell interface for reviewing and running a limited set of voice or text commands. It combines offline speech recognition, a fixed command catalogue, adaptive suggestions and a priority scheduler. This research prototype builds on the ideas in [the earlier Python accessibility project](https://github.com/dharshin00/ECHO-OS).

> **Platform status** — Verified on Windows in restricted demonstration mode using real workspace files and host telemetry. The native Linux and WSL2 execution adapter has not been verified. Use disposable data under an ordinary account. See [security limits](SECURITY.md).

![Echo OS command centre showing live resource usage and a workspace listing](docs/screenshots/centre.png)

## What you can do

- Speak, upload a short audio file or type a request. Edit the transcript before execution. Vosk processes audio locally.
- Review the intent, working directory, command and risk. Changes require a single-use confirmation that expires after 30 seconds.
- Explore files, monitor processes, schedule recurring inspections and search redacted activity.
- Inspect Fenwick prefix sums and weighted recommendations, then compare heap scheduling with FIFO in the research lab.

## Quick start

```sh
git clone https://github.com/dharshin00/Echo-OS-Secure-Shell.git
cd Echo-OS-Secure-Shell
```

**Stack** — React, TypeScript, Node.js, SQLite, WebSockets, Python, psutil and Vosk. Git and the platform prerequisites below are required. No paid API or cloud speech service is needed.


### Run locally

Use Node 24, npm and Python 3 with venv. Setup installs project dependencies and optionally downloads the 39 MiB US English Vosk model. Scripts never enable WSL or install system packages.

Windows PowerShell, from the project directory

    .\setup.ps1 -Speech
    .\start.ps1 -Demo

Native Linux or an existing WSL2 Ubuntu distribution, in a separate Linux filesystem checkout under your regular user

    sh setup.sh --speech
    sh start.sh --demo

Open http://127.0.0.1:4173 and stop with Ctrl+C. Omit the demo flag to skip adding missing sample entries. The current machine already has dependencies and the model. Run only the start script after stopping an existing instance. Windows uses Node filesystem APIs and host telemetry in **restricted demo mode**. Linux uses fixed /usr/bin executables and application services. Linux compatibility remains unverified. Never share node_modules, .venv or live databases across platforms.

### Try it

1. Type or record “list files”. Check the preview, then execute.
2. Inspect memory usage and the host label.
3. Search with “find txt files”.
4. Try “create folder reports” and confirm after checking the target.
5. Repeat a listing and inspect Adaptive intelligence.
6. Type “schedule list files in 5 seconds”. Review the delay and click Queue job.
7. Watch Job scheduler for completion. Use Cancel on pending work.
8. Try “launch browser” to observe a rejection.
9. Confirm “create file draft.txt”, then preview “delete draft.txt”. Only confirm removal of the disposable file.
10. Run the Research lab. It replaces results.json with fresh measurements.

Settings & docs lists the full catalogue. Examples include go to projects, go to /, read welcome.txt, copy welcome.txt to other.txt, move other.txt to final.txt, backup workspace, show processes, network interfaces, show logs and help. Direct mode takes the executable and operands without flags. Use forward slashes and simple ASCII names without spaces.

### Verification and troubleshooting

Run node diagnose.js, npm test, npm run evaluate and, with a running demo and Edge installed, npm run browser. On Windows run .\speech-test.ps1 against the default port. Rebuild after UI changes with npm run build. If PowerShell blocks a script, run node server.js --demo after setup. If CPU is blank check the virtual environment. If audio fails, check browser permission, use a short audio file, and confirm diagnose.js detects the model. A missing Linux binary produces an error. Use an ordinary Linux account with GNU coreutils, findutils and procps available. The Docker Desktop appliance is unsupported.

Copy .env.example to .env for custom settings. Keep .data private. The explorer is only for disposable synthetic data. Read [security limits](SECURITY.md) before use.

## Measured results

| Check | Recorded result |
|---|---|
| Node automated suite | 26 passed, including 16 security laboratory checks |
| Synthetic intent classification | 18/20 correct · macro F1 0.93 |
| Exact command arrays | 13/15 supported requests |
| Offline transcription | 8/8 words across three clean synthetic phrases |
| Priority scheduling | Mean high-priority wait fell from 6986 to 2325 simulated ms. Overall mean wait rose slightly. |

These are small Windows prototype experiments. Microphone quality, noisy speech, Linux behavior and accessibility with real users remain unverified. See the [methodology](METHODOLOGY.md) and [evaluation report](EVALUATION_REPORT.md) for scope and trade-offs.

![Adaptive intelligence dashboard showing Fenwick nodes and command frequencies](docs/screenshots/tree.png)

## Deliverables

| Area | Files |
|---|---|
| Design and API | [Architecture](ARCHITECTURE.md) · [Algorithms](ALGORITHMS.md) · [Command catalogue](core.js) |
| Safety | [Security policy](SECURITY.md) · [Threat model](THREAT_MODEL.md) · [Local lab](lab.js) |
| Research | [Methods](METHODOLOGY.md) · [Evaluation](EVALUATION_REPORT.md) · [Research notes](RESEARCH_NOTES.md) · [Benchmark runner](research.js) |
| Datasets | [Development](development.json) · [Held-out](heldout.json) |
| Measurements | [Benchmarks](results.json) · [Speech](speech-results.json) · [Recommendations](relevance-results.json) |
| Verification | [Test report](TEST_REPORT.md) · [Automated tests](test.js) · [Browser workflows](browser.js) · [Component checks](component.js) |
| Portfolio | [Resume bullets, abstract, interview questions and three-minute demo](PORTFOLIO.md) · [Screenshots](docs/screenshots/) |
| Development | [Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md) · [Configuration](.env.example) |

The repository includes source, setup scripts, lockfile and research evidence. Setup generates the frontend bundle and installs dependencies. The optional speech model, local databases, workspace contents and recordings are excluded.
