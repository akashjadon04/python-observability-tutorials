from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import InMemoryMetricReader


def run_demo():
    reader = InMemoryMetricReader()
    provider = MeterProvider(metric_readers=[reader])
    meter = provider.get_meter("example.jobs")
    latency = meter.create_histogram("job.duration", unit="s")
    for duration in (0.12, 0.18, 0.43):
        latency.record(duration, {"job.type": "report"})

    data = reader.get_metrics_data()
    points = [
        point
        for resource in data.resource_metrics
        for scope in resource.scope_metrics
        for metric in scope.metrics
        if metric.name == "job.duration"
        for point in metric.data.data_points
    ]
    assert len(points) == 1
    assert points[0].count == 3
    assert abs(points[0].sum - 0.73) < 1e-9
    provider.shutdown()
    return points[0].count, points[0].sum


if __name__ == "__main__":
    print(run_demo())
