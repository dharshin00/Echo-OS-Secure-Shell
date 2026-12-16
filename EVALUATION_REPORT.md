# Evaluation report

Recorded 16 December 2026 on Windows 11 Home, build 10.0.26300, Core i5-13450HX, Intel UHD Graphics, Node 24.16.0, Python 3.14, psutil 7.2.2 and Vosk 0.3.45. This was the Windows restricted demo. See [raw results](results.json), [speech](speech-results.json), [ranking](relevance-results.json) and [methods](METHODOLOGY.md). Re-running the lab updates the JSON. Numbers below describe the recorded run.

| Measure | Result |
|---|---|
| Intent accuracy | 18/20 (90%) |
| Macro precision / recall / F1 | 0.9714 / 0.9167 / 0.9300 |
| Exact argv and correct operands | 13/15 each |
| Unsupported or incomplete rejected | 5/5, including two incomplete prompts |
| Supported intent matches | 13/15 |
| Security outcomes | 16/16 expected, 11/11 invalid or expired requests denied, 3/3 valid accepted, 2/2 resource limits triggered |
| Synthetic speech | 0 errors in 8 words, 0% WER on this sample |
| Speech request times | 5303, 2344 and 2182 ms, mean 3276 ms |
| Recommendation Hit@3 | 10/10, at most three matches per prompt |
| Mean listing timings | NLP 0.0062 ms, validation 0.0143 ms, execution 0.2075 ms, total 0.2297 ms |

The grammar rejected “what files are here” and “how full is the disk”. No unsupported prompt was executed. False positives in the three safe laboratory cases were 0/3. The grammar misses illustrate why that small safety check cannot establish general reliability.

### Microseconds per operation

| n | Tree update | Array update | Tree prefix | Array prefix | Tree select | Array select |
|---|---:|---:|---:|---:|---:|---:|
| 32 | 0.4662 | 0.0902 | 0.1024 | 0.1033 | 0.4172 | 0.1562 |
| 512 | 0.1210 | 0.1453 | 0.1035 | 0.9060 | 0.2779 | 0.9763 |
| 8192 | 0.0721 | 0.0145 | 0.0392 | 6.6226 | 0.3604 | 3.7171 |

At 8192 entries selection took roughly one tenth of the linear scan time. Array selection was faster at 32 entries. The actual catalogue contains only 19 entries.

| Scheduler | Mean wait ms | High-priority wait ms | Turnaround ms | Dispatch wall ms |
|---|---:|---:|---:|---:|
| FIFO | 6982.49 | 6985.99 | 6989.49 | 0.181 |
| Heap | 6989.50 | 2325.01 | 6996.49 | 2.348 |

Throughput was 142.97 simulated jobs/s for both policies. Prioritisation redistributed waiting time and incurred extra scheduling overhead. These results do not establish faster Linux execution.
