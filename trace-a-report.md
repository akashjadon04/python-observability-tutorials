# Trace a report across a Python thread pool

A request can finish one part of its work on a different thread. When the worker creates a span without the caller's context, the resulting trace may appear as two unrelated operations. This example shows how to carry the active OpenTelemetry context into a thread pool and verify the relationship without running a telemetry backend.

## What the trace should contain

The submission span represents the caller's work. The rendering span represents execution in the worker. Both should have the same trace ID, and the worker's parent span ID should match the submission span ID. These are separate checks. Two spans can share a trace ID while still having the wrong parent.

```text
submit-report
  └── render-report (worker thread)
```

This example waits for the worker before closing the parent. In a real application, decide whether the parent should describe enqueueing or the entire job. A queued job can outlive the request that created it, so the timing and relationship should reflect the actual workflow.

## Set up the SDK

Create a virtual environment so the tutorial's dependencies do not change your system Python.

```sh
python3 -m venv .venv
```

Activate the environment in a POSIX shell. On Windows, use the activation command appropriate to your shell.

```sh
. .venv/bin/activate
```

Install the pinned dependency from this repository.

```sh
python -m pip install -r requirements.txt
```

## Capture context at submission time

Open `trace_jobs.py`. The program creates a local `TracerProvider` and registers an in-memory exporter through a simple span processor. This makes the finished spans available to the test immediately. It also avoids requiring a running collector.

The caller starts `submit-report`, then calls `copy_context()` while that span is current. It passes the captured context's `run` method to the executor. The worker starts `render-report` inside that context, which supplies the active parent.

```python
with tracer.start_as_current_span("submit-report"):
    context = copy_context()
    result = pool.submit(context.run, process).result()
```

Capture a fresh context for each submission. Reusing the same Python context concurrently can fail, and capturing it when the pool is created can retain the wrong request's context. The executor's `result()` also propagates worker exceptions back to the caller. In a service, handle those exceptions at the point where the request or job outcome is known.

## Verify the parent relationship

After the span scopes close, the example retrieves the finished spans from the exporter. It checks both the trace ID and the parent span ID. Run the tests to verify those properties.

```sh
python -m unittest -v
```

The trace test fails if the worker becomes a separate root or attaches to the wrong parent. Run the example itself to see the report result.

```sh
python trace_jobs.py
```

The expected output is `report ready`. The test is the stronger signal because a successful job result alone says nothing about trace structure.

## Move beyond the local example

For a service, configure an exporter and collector according to the deployment's OpenTelemetry setup. The in-memory exporter here is for testing and does not send data to SigNoz. Verify that the service name and exporter endpoint are configured before looking for traces in a backend.

For a process boundary or message queue, use the OpenTelemetry propagation API to inject context into the message carrier and extract it in the consumer. A Python context object is local to a process and cannot be serialized as a substitute for the propagation format. Avoid placing private payloads or credentials in span attributes.

See the [OpenTelemetry Python instrumentation guide](https://opentelemetry.io/docs/languages/python/instrumentation/) and [propagation cookbook](https://opentelemetry.io/docs/languages/python/cookbook/) for API details.
