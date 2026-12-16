# Security policy

Single-user local prototype. Keep it on 127.0.0.1 under an ordinary account. Do not put secrets or user documents in the synthetic workspace.

- Default deny. Only catalogue entries and fixed options are generated. Direct mode follows the same policy. Linux starts absolute executables with argument arrays, a minimal environment and shell disabled.
- Every operand passes component checks. Absolute operands, dot segments, hidden names, reserved device names, links and selected credential filenames are refused. The navigation token / maps to the workspace. Only regular files may be copied, moved or deleted. Text previews read at most 4096 bytes. Existing targets are refused.
- Preview tickets are random, session-local, single use and expire after 30 seconds. They bind the argument vector and working directory. Revalidation precedes execution. Every modifying command requires affirmative confirmation. Scheduling accepts only argument-free inspections.
- Linux commands have a five-second timer, 64 KiB combined output cap and managed process-group termination. Demo file operations are synchronous and cannot be interrupted mid-operation. Python helper limits differ. There is no arbitrary PID termination.
- Host and Origin checks, a restrictive content security policy, React text rendering, no permissive CORS, bound SQL parameters, 2 KiB WebSocket frames and per-connection message limits reduce exposure. Local processes can forge equivalent requests. There is no independent login.
- No raw requests, file contents, recordings, tickets or stdout are persisted in audit rows. Only categorical metadata is recorded. Old audit rows are pruned on new events after RETENTION_DAYS, default 30. Aggregate preferences and job records persist independently. Logs are editable by the account owner. Browser clipboard and downloaded exports are user-managed.

See THREAT_MODEL.md for residual risk.
