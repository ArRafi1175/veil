import json
from pathlib import Path
from threading import Event, Thread
from time import perf_counter

from PIL import Image
import psutil

from veil.engine import DiffVax
from veil.images import png
from veil.server import process


def main():
    source = Image.open("public/lab/original.png").convert("RGB")
    host = psutil.Process()
    samples = []
    done = Event()

    def sample():
        while not done.wait(0.02):
            samples.append(host.memory_info().rss)

    sampler = Thread(target=sample)
    baseline = host.memory_info().rss
    sampler.start()
    try:
        start = perf_counter()
        model = DiffVax()
        initialisation = perf_counter() - start
        model.protect(source)
        rows = []
        for size in [(256, 256), (512, 512), (1920, 1080), (4000, 3000)]:
            payload = png(source.resize(size))
            start = perf_counter()
            response = process(payload, "protect", model)
            rows.append({
                "input_dimensions": size,
                "output_dimensions": [int(value) for value in response.headers["x-veil-size"].split("x")],
                "pipeline_seconds": round(perf_counter() - start, 4),
                "inference_seconds": float(response.headers["x-veil-seconds"]),
            })
    finally:
        done.set()
        sampler.join()
    report = {
        "device": str(model.device),
        "description": "Single synthetic fixture resized at each input size; one warm run per row, no HTTP transport.",
        "initialisation_seconds": round(initialisation, 4),
        "process_rss_before_model_mib": round(baseline / 2**20, 1),
        "process_rss_sampled_peak_mib": round(max([baseline, *samples]) / 2**20, 1),
        "rows": rows,
    }
    output = Path("public/lab/performance.json")
    output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(output.read_text(encoding="utf-8"))


if __name__ == "__main__":
    main()
