---
name: ac-performance
description: Measure latency, throughput, memory or CPU and improve a named metric.
metadata:
  category: engineering
  version: "1.0.0"
---
# performance

Define the workload, metric, target and maximum acceptable regression on adjacent metrics. Capture a baseline with fixed inputs, warmup, sample count and environment. Separate cold and steady state measurements.

Use profiles to select a bottleneck. Predict the expected change, alter one factor and repeat under comparable load. Compare distributions and noise across multiple runs. Stop at the agreed target or experiment budget.

Verify correctness and report raw measurements, trade-offs and limits of the sample. Reject improvements that move the cost outside the measured path.
