import {
	type ChangeEvent,
	type DragEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

type Inspection = {
	width: number;
	height: number;
	metadata: Record<string, boolean>;
};
type Metrics = {
	ssim: number;
	psnr: number | null;
	mae: number;
	changed_pixel_fraction?: number;
};
type Engine = { ready: boolean; device: string | null; revision: string };
type Result = {
	bytes: number;
	metrics: Metrics;
	seconds: string;
	dimensions: string;
};
type InstallEvent = Event & { prompt: () => Promise<void> };

async function send(action: string, file: File, signal: AbortSignal) {
	const response = await fetch(`/api/${action}`, {
		method: "POST",
		headers: { "Content-Type": "application/octet-stream" },
		body: file,
		signal,
	});
	if (!response.ok) {
		const error = await response.json().catch(() => ({}));
		throw new Error(
			error.detail || "The local host could not process this image.",
		);
	}
	return response;
}

function useObjectUrl(blob: Blob | undefined) {
	const [url, setUrl] = useState("");
	useEffect(() => {
		const next = blob ? URL.createObjectURL(blob) : "";
		setUrl(next);
		return () => {
			if (next) URL.revokeObjectURL(next);
		};
	}, [blob]);
	return url;
}

function Comparison({
	original,
	output,
	width,
	height,
}: {
	original: string;
	output?: string;
	width: number;
	height: number;
}) {
	const [split, setSplit] = useState(50);
	const [side, setSide] = useState(false);
	const [difference, setDifference] = useState(false);
	const [differenceError, setDifferenceError] = useState(false);
	const [zoom, setZoom] = useState<"fit" | "actual" | "double">("fit");
	const scroller = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const drag = useRef<{
		x: number;
		y: number;
		left: number;
		top: number;
	} | null>(null);
	const pixelWidth = Math.round(width * (zoom === "double" ? 2 : 1));
	const imageSize = { width, height };
	const panels = side && output && !difference ? 2 : 1;
	const fittedWidth = `min(100%, ${(60 * width * panels) / height}vh)`;
	useEffect(() => {
		const target = canvas.current;
		if (!difference || !target || !output) return;
		let cancelled = false;
		const load = async (src: string) => {
			const image = new Image();
			image.src = src;
			await image.decode();
			return image;
		};
		Promise.all([load(original), load(output)])
			.then(([before, after]) => {
				if (cancelled) return;
				target.width = after.naturalWidth;
				target.height = after.naturalHeight;
				const context = target.getContext("2d", { willReadFrequently: true });
				if (!context) throw new Error("Canvas unavailable");
				context.drawImage(before, 0, 0, target.width, target.height);
				const a = context.getImageData(0, 0, target.width, target.height);
				context.drawImage(after, 0, 0);
				const b = context.getImageData(0, 0, target.width, target.height);
				for (let pixel = 0; pixel < a.data.length; pixel += 4) {
					for (let channel = 0; channel < 3; channel++) {
						const index = pixel + channel;
						a.data[index] = Math.abs(a.data[index] - b.data[index]) * 16;
					}
				}
				context.putImageData(a, 0, 0);
			})
			.catch(() => {
				if (!cancelled) setDifferenceError(true);
			});
		return () => {
			cancelled = true;
		};
	}, [difference, original, output]);
	function changeZoom(next: typeof zoom) {
		setZoom(next);
		scroller.current?.scrollTo(0, 0);
	}
	return (
		<div className="comparison">
			<fieldset className="viewer-tools" aria-label="Image inspection">
				<button
					type="button"
					aria-pressed={zoom === "fit"}
					onClick={() => changeZoom("fit")}
				>
					Fit
				</button>
				<button
					type="button"
					aria-pressed={zoom === "actual"}
					onClick={() => changeZoom("actual")}
				>
					Actual size
				</button>
				<button
					type="button"
					aria-pressed={zoom === "double"}
					onClick={() => changeZoom("double")}
				>
					2×
				</button>
				{output && (
					<>
						<button
							type="button"
							aria-pressed={side && !difference}
							onClick={() => {
								setSide(difference || !side);
								setDifference(false);
							}}
						>
							{side && !difference ? "Show slider" : "Side by side"}
						</button>
						<button
							type="button"
							aria-pressed={difference}
							onClick={() => {
								setDifferenceError(false);
								setDifference(!difference);
							}}
						>
							{difference ? "Hide difference" : "Show difference"}
						</button>
					</>
				)}
			</fieldset>
			<div
				className="viewport"
				ref={scroller}
				onPointerDown={(event) => {
					if (zoom === "fit" || event.pointerType === "touch") return;
					const node = event.currentTarget;
					drag.current = {
						x: event.clientX,
						y: event.clientY,
						left: node.scrollLeft,
						top: node.scrollTop,
					};
					node.setPointerCapture(event.pointerId);
				}}
				onPointerMove={(event) => {
					const start = drag.current;
					if (start)
						event.currentTarget.scrollTo(
							start.left + start.x - event.clientX,
							start.top + start.y - event.clientY,
						);
				}}
				onPointerUp={() => {
					drag.current = null;
				}}
				onPointerCancel={() => {
					drag.current = null;
				}}
			>
				<div
					className={side && output && !difference ? "images side" : "images"}
					style={{ width: zoom === "fit" ? fittedWidth : pixelWidth * panels }}
				>
					{output && difference ? (
						<canvas
							ref={canvas}
							{...imageSize}
							role="img"
							aria-label="Amplified RGB differences"
						>
							Pixel differences amplified 16 times
						</canvas>
					) : output && !side ? (
						<>
							<img
								src={output}
								alt="DiffVax output"
								{...imageSize}
								draggable={false}
							/>
							<img
								className="clipped"
								src={original}
								alt="Original"
								{...imageSize}
								draggable={false}
								style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
							/>
							<span
								className="divider"
								style={{ left: `${split}%` }}
								aria-hidden="true"
							/>
						</>
					) : (
						<>
							<img
								src={original}
								alt="Original"
								{...imageSize}
								draggable={false}
							/>
							{output && (
								<img
									src={output}
									alt="DiffVax output"
									{...imageSize}
									draggable={false}
								/>
							)}
						</>
					)}
				</div>
			</div>
			{difference && (
				<p>
					{differenceError
						? "The difference view could not be generated."
						: "Absolute RGB differences amplified 16×. The browser resamples the original for this view."}
				</p>
			)}
			{output && !difference && (
				<div className="comparison-labels">
					<span>Original</span>
					<span>DiffVax output</span>
				</div>
			)}
			{output && !side && !difference && (
				<label className="range">
					Compare images
					<input
						type="range"
						min="0"
						max="100"
						value={split}
						onChange={(event) => setSplit(Number(event.target.value))}
					/>
				</label>
			)}
		</div>
	);
}

function App() {
	const [engine, setEngine] = useState<Engine | null>(null);
	const [healthError, setHealthError] = useState(false);
	const [file, setFile] = useState<File>();
	const [info, setInfo] = useState<Inspection>();
	const [rendered, setRendered] = useState<Blob>();
	const [result, setResult] = useState<Result>();
	const [busy, setBusy] = useState("");
	const [error, setError] = useState("");
	const [dragging, setDragging] = useState(false);
	const [install, setInstall] = useState<InstallEvent | null>(null);
	const [installed, setInstalled] = useState(
		() => matchMedia("(display-mode: standalone)").matches,
	);
	const [showInstall, setShowInstall] = useState(false);
	const [largeType, setLargeType] = useState(
		() => localStorage.getItem("veil-large-type") === "1",
	);
	const active = useRef<AbortController | null>(null);
	const picker = useRef<HTMLInputElement>(null);
	const originalUrl = useObjectUrl(file);
	const outputUrl = useObjectUrl(rendered);
	const name = (
		file?.name.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N}._-]/gu, "_") ||
		"image"
	).slice(0, 100);
	useEffect(() => {
		document.documentElement.classList.toggle("larger-type", largeType);
		localStorage.setItem("veil-large-type", largeType ? "1" : "0");
	}, [largeType]);
	useEffect(() => {
		fetch("/api/health", { cache: "no-store" })
			.then((response) => {
				if (!response.ok) throw new Error("Unavailable");
				return response.json();
			})
			.then(setEngine)
			.catch(() => setHealthError(true));
		const handler = (event: Event) => {
			event.preventDefault();
			setInstall(event as InstallEvent);
			if (
				matchMedia("(pointer: coarse)").matches &&
				!localStorage.getItem("veil-install-dismissed")
			)
				setShowInstall(true);
		};
		const complete = () => {
			setInstalled(true);
			setInstall(null);
		};
		window.addEventListener("beforeinstallprompt", handler);
		window.addEventListener("appinstalled", complete);
		return () => {
			window.removeEventListener("beforeinstallprompt", handler);
			window.removeEventListener("appinstalled", complete);
		};
	}, []);

	function clear() {
		active.current?.abort();
		active.current = null;
		setFile(undefined);
		setInfo(undefined);
		setRendered(undefined);
		setResult(undefined);
		setBusy("");
		setError("");
		if (picker.current) picker.current.value = "";
	}

	async function choose(next?: File) {
		if (!next) return;
		clear();
		if (next.size > 12 * 1024 * 1024) {
			setError("The file exceeds 12 MiB.");
			return;
		}
		const controller = new AbortController();
		active.current = controller;
		setBusy("Checking image…");
		try {
			const response = await send("inspect", next, controller.signal);
			const inspection = (await response.json()) as Inspection;
			if (!controller.signal.aborted) {
				setInfo(inspection);
				setFile(next);
			}
		} catch (failure) {
			if (!controller.signal.aborted) setError((failure as Error).message);
		} finally {
			if (!controller.signal.aborted) setBusy("");
		}
	}

	async function process(action: "protect" | "clean" | "reference") {
		if (!file) return;
		const controller = new AbortController();
		active.current = controller;
		setBusy(action === "protect" ? "Running DiffVax…" : "Preparing PNG…");
		setError("");
		try {
			const response = await send(action, file, controller.signal);
			const data = await response.blob();
			if (controller.signal.aborted) return;
			if (action === "protect") {
				setRendered(data);
				setResult({
					bytes: data.size,
					metrics: JSON.parse(response.headers.get("X-Veil-Metrics") ?? "{}"),
					seconds: response.headers.get("X-Veil-Seconds") ?? "",
					dimensions: (response.headers.get("X-Veil-Size") ?? "").replace(
						"x",
						" × ",
					),
				});
			} else {
				const url = URL.createObjectURL(data);
				const link = document.createElement("a");
				link.href = url;
				link.download = `${name}.${action}.png`;
				link.click();
				window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
			}
		} catch (failure) {
			if (!controller.signal.aborted) setError((failure as Error).message);
		} finally {
			if (!controller.signal.aborted) setBusy("");
		}
	}

	function drop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		setDragging(false);
		void choose(event.dataTransfer.files[0]);
	}

	function dismissInstall() {
		setShowInstall(false);
		localStorage.setItem("veil-install-dismissed", "1");
	}

	async function installApp() {
		if (!install) return;
		dismissInstall();
		setInstall(null);
		await install.prompt().catch(() => {});
	}

	return (
		<>
			<header className="masthead shell">
				<a className="wordmark" href="#headline" aria-label="VEIL home">
					<img src="/veil.svg" width="34" height="34" alt="" />
					VEIL
				</a>
				<nav aria-label="Main navigation">
					<a href="#workspace">Workspace</a>
					<a href="#lab">Protection Lab</a>
					<a href="#privacy">Privacy</a>
				</nav>
			</header>
			<main>
				<section className="hero shell" aria-labelledby="headline">
					<h1 id="headline">
						Your image.
						<br />
						<em>Your consent.</em>
						<br />
						Your control.
					</h1>
					<div className="hero-note">
						<span className="rule" aria-hidden="true" />
						<p>
							Try an experimental method for limiting unwanted AI image editing.
							Inspect the result before you share it.
						</p>
						<a href="#method">Read how it works</a>
					</div>
				</section>

				<section
					id="workspace"
					className="work shell"
					aria-labelledby="workspace-title"
				>
					<div className="section-heading">
						<h2 id="workspace-title">Protection workspace</h2>
						<p className="engine" role="status">
							{healthError
								? "Local host unavailable"
								: !engine
									? "Checking local engine…"
									: engine.ready
										? `DiffVax ready · ${engine.device?.toUpperCase()}`
										: "DiffVax unavailable"}
						</p>
					</div>
					<div className="work-grid">
						<section
							aria-label="Image upload and preview"
							className={dragging ? "image-stage dragging" : "image-stage"}
							onDragOver={(event) => {
								event.preventDefault();
								setDragging(true);
							}}
							onDragLeave={() => setDragging(false)}
							onDrop={drop}
						>
							<input
								ref={picker}
								id="image-picker"
								aria-label="Image file"
								className="file-input"
								type="file"
								accept="image/jpeg,image/png,image/webp"
								onChange={(event: ChangeEvent<HTMLInputElement>) =>
									void choose(event.target.files?.[0])
								}
							/>
							{file && info && originalUrl ? (
								<Comparison
									key={originalUrl}
									original={originalUrl}
									output={outputUrl || undefined}
									width={info.width}
									height={info.height}
								/>
							) : (
								<div className="upload">
									<svg
										aria-hidden="true"
										width="66"
										height="58"
										viewBox="0 0 66 58"
										fill="none"
									>
										<path
											d="M24 2H2v19M42 2h22v19M64 37v19H42M2 37v19h22M33 42V17m-10 10 10-10 10 10"
											stroke="currentColor"
											strokeWidth="1.5"
										/>
									</svg>
									<h3>Drop an image here</h3>
									<label className="primary file-label" htmlFor="image-picker">
										Choose image
									</label>
									<p>JPEG, PNG or WebP · Up to 12 MiB / 16 MP</p>
								</div>
							)}
						</section>
						<aside className="control-panel" aria-label="Processing controls">
							<h3>{file ? file.name : "Before you begin"}</h3>
							{file && info ? (
								<>
									<p>
										{info.width} × {info.height} px ·{" "}
										{(file.size / 1024).toFixed(1)} KiB
									</p>
									<div className="file-actions">
										<label htmlFor="image-picker">Replace image</label>
										<button type="button" onClick={clear}>
											Remove
										</button>
									</div>
								</>
							) : (
								<p>Choose an image you own or have permission to protect.</p>
							)}
							<hr />
							<h3>DiffVax</h3>
							<p>
								One experimental mode. Opaque images are fitted within 512 × 512
								px and exported as PNG. Outputs omit embedded metadata,
								including possible copyright and provenance data.
							</p>
							<p>
								<strong>Gemini replaced the background in both versions in our test.</strong>{" "}
								Treat this as an experiment when deciding what to share.
							</p>
							<p><a href="#lab">See the editing results.</a></p>
							<button
								type="button"
								className="primary"
								disabled={!file || !engine?.ready || !!busy}
								onClick={() => void process("protect")}
							>
								Run DiffVax experiment
							</button>
							{busy && (
								<p role="status" className="status">
									{busy}
								</p>
							)}
							{error && (
								<p role="alert" className="error">
									{error}
								</p>
							)}
							{result && outputUrl && (
								<>
									<hr />
									<h3>Inspect the result</h3>
									<p>
										{result.dimensions} px · {(result.bytes / 1024).toFixed(1)}{" "}
										KiB · {result.seconds} s inference
									</p>
									<dl className="metrics">
										<div>
											<dt>SSIM</dt>
											<dd>{result.metrics.ssim.toFixed(4)}</dd>
										</div>
										<div>
											<dt>PSNR</dt>
											<dd>{result.metrics.psnr?.toFixed(2) ?? "∞"} dB</dd>
										</div>
										<div>
											<dt>MAE</dt>
											<dd>{result.metrics.mae.toFixed(3)}</dd>
										</div>
									</dl>
									<p>
										These scores compare pixel appearance at the output size.
										Editing resistance is evaluated separately.
									</p>
									{result.metrics.changed_pixel_fraction === 0 ? (
										<p className="error">DiffVax made no change to the exported RGB pixels.</p>
									) : result.metrics.changed_pixel_fraction !== undefined && (
										<p>
											DiffVax changed {(result.metrics.changed_pixel_fraction * 100).toFixed(2)}%
											of pixels at the output size.
										</p>
									)}
									{result.metrics.ssim < 0.9 && (
										<p className="error">
											The structural similarity score is below 0.90. Inspect the
											visible changes before downloading.
										</p>
									)}
									<a
										className="primary"
										href={outputUrl}
										download={`${name}.veil.png`}
									>
										Download PNG
									</a>
									<details>
										<summary>Test in an AI editor</summary>
										<p>Use the same prompt on the two PNGs in separate edits. The control PNG uses the same dimensions and colour processing, without DiffVax.</p>
										<button type="button" disabled={!!busy} onClick={() => void process("reference")}>Download control PNG</button>
									</details>
								</>
							)}
							{info && (
								<details>
									<summary>Review and clean metadata</summary>
									<ul>
										{Object.entries(info.metadata).map(([key, value]) => (
											<li key={key}>
												{key}: {value ? "detected" : "none detected"}
											</li>
										))}
									</ul>
									<p>
										Clean export keeps the oriented dimensions and transparency.
										PNG re-encoding can remove embedded copyright and
										provenance, even when the inventory cannot detect them.
									</p>
									<button
										type="button"
										disabled={!!busy}
										onClick={() => void process("clean")}
									>
										Download clean copy
									</button>
								</details>
							)}
						</aside>
					</div>
					<p className="workspace-foot">
						Processing runs on the computer hosting VEIL. Keep the PNG when
						possible. Recompression and resizing may weaken the modification.
					</p>
				</section>

				<div className="editorial shell">
					<section id="lab">
						<h2>Protection Lab</h2>
						<p>
							Review a synthetic test image and its real DiffVax output. The
							experiment measures visual fidelity. Controlled editing results
							are reported separately when available.
						</p>
						<a href="/lab/report.json">Open the measured proof of concept</a>
						<p>
							<a href="/lab/robustness.json">
								See what changed after recompression and resizing
							</a>
						</p>
						<details>
							<summary>Compare the test images</summary>
							<Comparison
								original="/lab/original.png"
								output="/lab/protected.png"
								width={512}
								height={512}
							/>
						</details>
						<details>
							<summary>See the controlled inpainting result</summary>
							<p>
								Stable Diffusion Inpainting was asked to make the mug cobalt
								blue. Both inputs yielded a blue mug. The textures and shapes
								differed, and the requested edit still worked after DiffVax.
							</p>
							<div className="lab-pair">
								<figure>
									<img
										src="/lab/edited-original.png"
										width="512"
										height="512"
										alt="A cobalt blue mug generated from the original illustration"
										loading="lazy"
									/>
									<figcaption>Edit from original</figcaption>
								</figure>
								<figure>
									<img
										src="/lab/edited-protected.png"
										width="512"
										height="512"
										alt="A cobalt blue mug with a wider rim generated from the DiffVax output"
										loading="lazy"
									/>
									<figcaption>Edit from DiffVax output</figcaption>
								</figure>
							</div>
							<p>
								Same prompt, mask and seed 29. This experiment used one
								synthetic image and one editor.
							</p>
							<a href="/lab/editing.json">
								View editor configuration and measurements
							</a>
						</details>
					</section>
					<section id="method">
						<h2>How it works</h2>
						<p>
							DiffVax uses a trained neural network to predict small changes to
							an image. VEIL applies those changes locally and lets you compare
							the resulting pixels. This whole-image adaptation has unverified
							resistance to external editors.
						</p>
						<p>
							SSIM compares local structure. PSNR compares average squared pixel
							error on a decibel scale. MAE is the mean absolute RGB channel
							difference on a 0–255 scale.
						</p>
						<a href="https://diffvax.github.io/">Read the DiffVax research</a>
					</section>
					<section id="privacy">
						<h2>Privacy</h2>
						<p>
							Your browser sends image bytes to the host running VEIL. Images
							are processed in memory. VEIL has no accounts, analytics,
							database, or third-party upload service. Use Remove to clear the
							current workspace.
						</p>
						<p>
							Phone access over ordinary LAN HTTP is unencrypted. Use a trusted
							network or run the HTTPS hosting option.
						</p>
					</section>
					<section id="making">
						<h2>The Making of VEIL</h2>
						<p>
							The project started with the real DiffVax checkpoint and a
							synthetic image. The first proof measured local inference and
							pixel fidelity before the browser workflow was built.
						</p>
						<video
							className="making-video"
							controls
							preload="none"
							width="1440"
							height="1080"
							poster="/making-media/desktop-result.png"
						>
							<source
								src="/making-media/desktop-workspace.mp4"
								type="video/mp4"
							/>
							<track
								kind="captions"
								src="/making-media/desktop-workspace.vtt"
								srcLang="en"
								label="English"
							/>
						</video>
						<a href="https://github.com/ArRafi1175/veil/tree/main/docs/the-making-of-veil">
							Read the development journal
						</a>
					</section>
					<section id="settings">
						<h2>Settings</h2>
						<button
							type="button"
							aria-pressed={largeType}
							onClick={() => setLargeType(!largeType)}
						>
							Larger text
						</button>
						<p>Processing uses one fixed experimental DiffVax configuration.</p>
						<p>
							{installed
								? "VEIL is running in its installed window."
								: "Use your browser’s install or Add to Home Screen command on localhost or trusted HTTPS."}
						</p>
						{install && (
							<button
								type="button"
								className="primary"
								onClick={() => void installApp()}
							>
								Install VEIL
							</button>
						)}
						{engine && (
							<p>
								DiffVax revision <code>{engine.revision.slice(0, 12)}</code> ·{" "}
								{engine.device ?? "unavailable"}
							</p>
						)}
					</section>
				</div>
			</main>
			{showInstall && install && !installed && (
				<aside className="install-notice" aria-label="Install VEIL">
					<p>Keep VEIL on your home screen.</p>
					<button
						type="button"
						className="primary"
						onClick={() => void installApp()}
					>
						Install VEIL
					</button>
					<button type="button" onClick={dismissInstall}>
						Later
					</button>
				</aside>
			)}
			<footer className="shell footer">
				<span>VEIL · Experimental image protection</span>
				<div>
					<a href="#making">The Making of VEIL</a>
					<a href="#settings">Settings</a>
				</div>
			</footer>
		</>
	);
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		void navigator.serviceWorker.register("/sw.js").catch(() => {});
	});
}
