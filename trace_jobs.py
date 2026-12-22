from concurrent.futures import ThreadPoolExecutor
from contextvars import copy_context

from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter


def run_demo():
    exporter = InMemorySpanExporter()
    provider = TracerProvider()
    provider.add_span_processor(SimpleSpanProcessor(exporter))
    tracer = provider.get_tracer("example.jobs")

    def process():
        with tracer.start_as_current_span("render-report"):
            return "report ready"

    with ThreadPoolExecutor(max_workers=1) as pool:
        with tracer.start_as_current_span("submit-report"):
            # Each submission needs its own captured context.
            context = copy_context()
            result = pool.submit(context.run, process).result()

    spans = {span.name: span for span in exporter.get_finished_spans()}
    parent, child = spans["submit-report"], spans["render-report"]
    assert child.context.trace_id == parent.context.trace_id
    assert child.parent.span_id == parent.context.span_id
    provider.shutdown()
    return result


if __name__ == "__main__":
    print(run_demo())
