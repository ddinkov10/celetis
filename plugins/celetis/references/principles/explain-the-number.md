# Explain the number

## Applies when

A task reports or uses a measured performance or quality result, or plans a change to improve one.

## Rule

Define what the measurement includes and excludes. Report the sample size, the spread of the
results, and the factors that limit the conclusion. Check that the measured work ran and that
cached results, skipped work, or a different workload did not produce a misleading result.

Treat an insufficient sample as a limitation. Match the strength of the claim to the evidence.

Measure the noise before you compare results. Run the same measurement two or more times on each
side that you compare. The sides are the base and the change. Use the same content and the same
workload for each repeat. The spread of a side is the range from its lowest to its highest repeat.
The noise floor is the largest spread of the sides that you compare. A deterministic measurement,
for example a size or a count, has a spread of 0, so each nonzero difference is real. With fewer
than two repeats on a side, the noise is unmeasured. Then claim no difference, and report the
missing repeats as a limitation.

These repeats apply to a measurement that you run. A result that you only read, for example from a
paper or an earlier report, takes the noise that its source reports. When the source reports no
noise, the noise of the result is unmeasured. You can use the figure, but claim no difference from
it, and report the missing noise as a limitation.

A difference between the medians that is not larger than the noise floor is no difference. Report
it as no measured difference, not as a gain or a loss.

Choose the number of runs before you measure. Do not add runs until a difference appears.

Report the median of the repeats as the result, with the spread. Never report the best run, or the
best value seen, as the result.

Before you improve a measured result, estimate the share w of the measured total in the part to
change. Get w from a profile or a measurement. State the largest possible gain of the total:
1 / (1 - w). When this ceiling is smaller than the gain that the task needs, say so before the work
starts. A report of the change states w, its source, and the ceiling. This gain ceiling applies to a
total that is the sum of the costs of its parts: time, cost, memory, or size. For another result,
for example an accuracy score, the share w has no meaning. Then report that the gain ceiling does
not apply, and why.

## Check

Report the measurement scope, sample size, spread, limiting factors, and evidence against
misleading results. Mark an insufficient sample as a limitation.

Report the noise floor and the repeats that it came from, or mark the noise as unmeasured. Show that
each claimed difference is larger than the noise floor. Report the median and the spread, and no
best run. For an improvement, report w, its source, and the ceiling, or why the ceiling does not
apply.
