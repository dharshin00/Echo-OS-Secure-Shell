# Echo OS: A Security-Aware Natural Language Linux Shell with Adaptive Command Ranking and Intelligent Job Scheduling

## Reproduction

Use the locked npm dependencies, Python requirements and US English Vosk small 0.15. Run npm test and npm run evaluate from the project root. Run node component.js, npm run browser and .\speech-test.ps1 against a default Windows demo, then .\relevance.ps1. These browser actions create real local usage and job records. The laboratory uses freshly generated project-local temporary directories. No external targets are queried.

## Measurements

- Grammar development examples are in development.json. The separate heldout.json file was authored after the grammar and evaluated without tuning on the misses. Both sets have the same author and related templates. They are a synthetic regression check with possible design bias. Never tune on these labels and report them as unseen again.
- Report accuracy over all 20 labels, including rejection. Count precision, recall and F1 per reference class with zero for undefined denominators, then average classes equally. Rows of the sparse confusion matrix are reference labels. Exact argv and extracted operand comparisons use the 15 supported cases. Matching the reference intent is a limited proxy for semantics.
- The security laboratory compares actual allow/deny or termination results to expected values. The validation timing measures one safe listing request. It does not measure the distribution of unsafe requests.
- For each catalogue size, start with unit counts and use deterministic modular steps of 7919. Time 5000 operations per series. Compare the Fenwick tree against an unsorted array with direct increments, prefix loops and subtractive selection. Timings include runtime overhead and JIT effects. No statistical significance is inferred.
- Browser relevance uses ten labelled partial requests and the current demo history. Hit@3 counts the target anywhere in the first three suggestions. Record actual suggestions in relevance-results.json. No user study or comparison to an unpersonalised control was performed.
- Simulate one non-preemptive worker with 2000 simultaneous arrivals. Job i has duration 1 + i mod 13 ms and priority (7i + 2) mod 3. Compare FIFO and heap dispatch on the same IDs. Waiting time equals simulated start time. Turnaround adds service time. Wall-clock dispatch includes heap construction. This simulation abstracts away polling, persistence and real machine contention.
- Measure 100 sequential safe listings including parsing, preflight and the execution adapter, which revalidates. Browser transport, rendering, user confirmation and database logging are excluded.
- Speech uses Windows Microsoft David Desktop, three clean synthetic utterances, 16 kHz mono PCM. WER is total word substitutions, deletions and insertions divided by reference words. Report request latency including model load. The separate WAV upload check uses browser decoding.
