# Research notes

Vosk small US English was chosen because the CPU-only setup had a compatible Windows wheel and a modest model download. The Python launcher exposed 3.14 even though the python alias failed. A faster-whisper comparison was not run. Vosk reloads on every request, so consider a bounded persistent worker and compare memory with cold latency.

The current grammar cannot resolve pronouns or arbitrary quoted paths. Improve clarification on a new development set. Collect independently labelled requests and consented speech across noise conditions. Include ranking prompts with many plausible alternatives and compare static order, frequency order and weighted exploration. Repeat microbenchmarks after warm-up and report intervals.

Engineering priorities include Linux CI, stronger filesystem isolation, bounded backup size, authenticated local sessions, graceful interruption of long demo operations, job history limits and explicit resume controls.
