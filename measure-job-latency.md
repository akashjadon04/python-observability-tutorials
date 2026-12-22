# Measure job latency with bounded metric labels

A background worker needs more than a count of completed jobs. A slow tail can affect users even when the average looks healthy. A histogram records a distribution of observations, while a small set of labels lets you compare meaningful job categories. This tutorial builds and tests a local OpenTelemetry histogram using synthetic durations.

## Choose a measurement and dimensions

Record elapsed time in seconds. Use a stable job type such as `report` as a dimension, and keep individual job IDs out of metric labels. A label per job would create a new time series for each execution and make aggregation expensive. If a particular job needs investigation, use an appropriately protected trace or log instead.

The example records 0.12, 0.18 and 0.43 seconds for the same job type. These values are deliberately fixed so that a test can check the count and sum. They are not measurements from a deployed application.

## Prepare the environment

Create an isolated Python environment.

```sh
python3 -m venv .venv
```

Activate it in a POSIX shell.

```sh
. .venv/bin/activate
```

Install the pinned OpenTelemetry SDK.

```sh
python -m pip install -r requirements.txt
```

## Record observations

Open `latency_metrics.py`. The program creates a `MeterProvider` with an in-memory reader, then obtains a meter and creates a histogram named `job.duration`. The unit `s` makes the value's scale explicit. The reader provides a local way to inspect the SDK's aggregation.

```python
latency = meter.create_histogram("job.duration", unit="s")
for duration in (0.12, 0.18, 0.43):
    latency.record(duration, {"job.type": "report"})
```

All three observations use the same attributes, so they belong to one data point. If the job type changes, the SDK can aggregate the values separately. Pick categories from a controlled list rather than copying arbitrary input into the attributes.

In a real worker, measure elapsed time using a monotonic clock around the work. Decide whether failures should contribute to the same histogram or be separated using a bounded outcome attribute. Record the outcome consistently so that changes in error rates do not make latency comparisons misleading.

## Inspect the aggregation

The reader returns resource metrics containing scopes and individual metrics. The example selects the histogram by name and checks its data point. The expected count is three and the expected sum is 0.73 seconds. Floating-point values may have small representation differences, so the test uses a tolerance for the sum.

Run the test suite to check the aggregation.

```sh
python -m unittest -v
```

Run the example to print the count and sum.

```sh
python latency_metrics.py
```

The expected output is `(3, 0.73)`. A count of zero would suggest the reader did not collect the intended instrument, while multiple data points may indicate inconsistent attributes.

## Interpret a distribution carefully

The count and sum can give an average, but they cannot tell you the 95th percentile. A histogram includes bucket information that a compatible backend can use to estimate quantiles. Bucket boundaries affect the precision of that estimate. Choose boundaries around the latency ranges that matter to your service and verify the resulting series in your backend.

This local example does not export metrics to SigNoz. For a deployed service, configure the OpenTelemetry metric exporter and collector using the instructions for your environment. Confirm that the metric arrives with the expected unit and attributes before creating alerts. Test alert behavior against representative traffic rather than the three synthetic observations here.

The [OpenTelemetry Python instrumentation guide](https://opentelemetry.io/docs/languages/python/instrumentation/) describes the metrics API and other instrument types.
