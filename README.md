# Python observability examples

Two AI-assisted, executable tutorial samples prepared for Akash Jadon. The examples use local, synthetic data and do not contact a telemetry service. They are teaching examples, not a production deployment.

- [Trace a report across a thread pool](trace-a-report.md)
- [Measure job latency with bounded labels](measure-job-latency.md)

## Run the examples

Create an isolated environment and install the pinned OpenTelemetry SDK.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest -v
python trace_jobs.py
python latency_metrics.py
```

The tests check span parentage and histogram aggregation. No account, API key or collector is required. The SDK version is pinned for reproducibility.
