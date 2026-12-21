import { useCallback, useEffect, useRef, useState } from "react";

const TEXTURE_SIZE = 64;

function colorToHex(data) {
	return `#${[data[0], data[1], data[2]]
		.map((channel) => channel.toString(16).padStart(2, "0"))
		.join("")}`;
}

export default function SkinTextureViewport({
	sourceCanvasRef,
	textureUrl,
	tool,
	color,
	onColorPick,
	onEditStart,
	onEditComplete,
	onPixelsChange,
}) {
	const canvasRef = useRef(null);
	const transformRef = useRef({ scale: 1, x: 0, y: 0 });
	const hoverRef = useRef(null);
	const drawingRef = useRef(false);
	const lastPixelRef = useRef(null);
	const panningRef = useRef(null);
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });

	const drawTexture = useCallback(() => {
		const canvas = canvasRef.current;
		const source = sourceCanvasRef.current;
		if (!canvas) return;

		const bounds = canvas.getBoundingClientRect();
		if (!bounds.width || !bounds.height) return;
		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		const width = Math.round(bounds.width * ratio);
		const height = Math.round(bounds.height * ratio);
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}

		const context = canvas.getContext("2d");
		if (!context) return;
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		context.clearRect(0, 0, bounds.width, bounds.height);
		context.fillStyle = "#202833";
		context.fillRect(0, 0, bounds.width, bounds.height);

		const scale = (Math.min(bounds.width, bounds.height) * 0.84 * zoom) / TEXTURE_SIZE;
		const x = (bounds.width - TEXTURE_SIZE * scale) / 2 + pan.x;
		const y = (bounds.height - TEXTURE_SIZE * scale) / 2 + pan.y;
		transformRef.current = { scale, x, y };

		const checkerSize = scale * 8;
		for (let row = 0; row < 8; row += 1) {
			for (let column = 0; column < 8; column += 1) {
				if ((row + column) % 2 === 0) continue;
				context.fillStyle = "#293440";
				context.fillRect(
					x + column * checkerSize,
					y + row * checkerSize,
					checkerSize,
					checkerSize,
				);
			}
		}

		if (source) {
			context.imageSmoothingEnabled = false;
			context.drawImage(source, x, y, TEXTURE_SIZE * scale, TEXTURE_SIZE * scale);
		}

		if (scale >= 3) {
			context.beginPath();
			for (let line = 0; line <= TEXTURE_SIZE; line += 1) {
				const lineX = x + line * scale;
				const lineY = y + line * scale;
				context.moveTo(lineX, y);
				context.lineTo(lineX, y + TEXTURE_SIZE * scale);
				context.moveTo(x, lineY);
				context.lineTo(x + TEXTURE_SIZE * scale, lineY);
			}
			context.strokeStyle = "rgb(15 23 42 / 28%)";
			context.lineWidth = 1 / ratio;
			context.stroke();
		}

		if (hoverRef.current) {
			context.strokeStyle = "#60a5fa";
			context.lineWidth = Math.max(1.5 / ratio, 0.15);
			context.strokeRect(
				x + hoverRef.current.x * scale,
				y + hoverRef.current.y * scale,
				scale,
				scale,
			);
		}
	}, [pan, sourceCanvasRef, zoom]);

	useEffect(() => {
		drawTexture();
		const canvas = canvasRef.current;
		if (!canvas || typeof ResizeObserver === "undefined") return undefined;
		const observer = new ResizeObserver(drawTexture);
		observer.observe(canvas);
		return () => observer.disconnect();
	}, [drawTexture, textureUrl]);

	function getTexturePixel(event) {
		const bounds = canvasRef.current.getBoundingClientRect();
		const transform = transformRef.current;
		const x = Math.floor((event.clientX - bounds.left - transform.x) / transform.scale);
		const y = Math.floor((event.clientY - bounds.top - transform.y) / transform.scale);
		if (x < 0 || y < 0 || x >= TEXTURE_SIZE || y >= TEXTURE_SIZE) return null;
		return { x, y };
	}

	function paintPixel(pixel) {
		const source = sourceCanvasRef.current;
		const context = source?.getContext("2d");
		if (!source || !context) return;
		if (tool === "eraser") {
			context.clearRect(pixel.x, pixel.y, 1, 1);
		} else {
			context.fillStyle = color;
			context.fillRect(pixel.x, pixel.y, 1, 1);
		}
	}

	function paintLine(start, end) {
		const steps = Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y));
		for (let step = 0; step <= steps; step += 1) {
			const progress = steps === 0 ? 0 : step / steps;
			paintPixel({
				x: Math.round(start.x + (end.x - start.x) * progress),
				y: Math.round(start.y + (end.y - start.y) * progress),
			});
		}
		drawTexture();
		onPixelsChange?.();
	}

	function handlePointerDown(event) {
		const canvas = canvasRef.current;
		if (tool === "pan" || event.button === 1) {
			event.preventDefault();
			canvas.setPointerCapture(event.pointerId);
			panningRef.current = {
				pointerId: event.pointerId,
				startX: event.clientX,
				startY: event.clientY,
				startPan: pan,
			};
			return;
		}

		const pixel = getTexturePixel(event);
		if (!pixel) return;
		event.preventDefault();
		if (tool === "picker") {
			const data = sourceCanvasRef.current?.getContext("2d")?.getImageData(pixel.x, pixel.y, 1, 1).data;
			if (data && data[3] > 0) onColorPick(colorToHex(data));
			return;
		}
		if (tool === "block") {
			onEditStart();
			paintPixel(pixel);
			drawTexture();
			onPixelsChange?.();
			const context = sourceCanvasRef.current?.getContext("2d");
			if (context) onEditComplete(context.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE));
			return;
		}
		if (tool !== "brush" && tool !== "eraser") return;

		canvas.setPointerCapture(event.pointerId);
		onEditStart();
		drawingRef.current = true;
		lastPixelRef.current = pixel;
		paintLine(pixel, pixel);
	}

	function handlePointerMove(event) {
		const panGesture = panningRef.current;
		if (panGesture?.pointerId === event.pointerId) {
			setPan({
				x: panGesture.startPan.x + event.clientX - panGesture.startX,
				y: panGesture.startPan.y + event.clientY - panGesture.startY,
			});
			return;
		}

		const pixel = getTexturePixel(event);
		hoverRef.current = pixel;
		if (drawingRef.current && pixel) {
			paintLine(lastPixelRef.current || pixel, pixel);
			lastPixelRef.current = pixel;
		}
		else drawTexture();
	}

	function handlePointerUp(event) {
		if (panningRef.current?.pointerId === event.pointerId) {
			panningRef.current = null;
		}
		if (!drawingRef.current) return;
		drawingRef.current = false;
		lastPixelRef.current = null;
		const context = sourceCanvasRef.current?.getContext("2d");
		if (context) onEditComplete(context.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE));
	}

	function handlePointerLeave() {
		if (drawingRef.current || panningRef.current) return;
		hoverRef.current = null;
		drawTexture();
	}

	function handleWheel(event) {
		event.preventDefault();
		setZoom((current) => Math.min(8, Math.max(0.5, current * (event.deltaY < 0 ? 1.15 : 0.87))));
	}

	function adjustZoom(amount) {
		setZoom((current) => Math.min(8, Math.max(0.5, current + amount)));
	}

	return (
		<div className="absolute inset-0 overflow-hidden">
			<canvas
				ref={canvasRef}
				aria-label="Tekstur 2D Minecraft, bisa diedit per piksel"
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerUp}
				onPointerLeave={handlePointerLeave}
				onWheel={handleWheel}
				className={`h-full w-full touch-none ${
					tool === "pan" ? "cursor-grab active:cursor-grabbing" : tool === "picker" ? "cursor-copy" : "cursor-crosshair"
				}`}
			/>

			<div className="absolute right-3 top-12 z-10 flex items-center gap-1 rounded-full border border-slate-600 bg-slate-900/90 p-1 text-white shadow-lg">
				<button
					type="button"
					aria-label="Perkecil tekstur"
					onClick={() => adjustZoom(-0.25)}
					className="flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-slate-700"
				>
					−
				</button>
				<span className="min-w-10 text-center text-[11px] font-medium">{Math.round(zoom * 100)}%</span>
				<button
					type="button"
					aria-label="Perbesar tekstur"
					onClick={() => adjustZoom(0.25)}
					className="flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-slate-700"
				>
					+
				</button>
				<button
					type="button"
					aria-label="Atur ulang tampilan tekstur"
					onClick={() => {
						setZoom(1);
						setPan({ x: 0, y: 0 });
					}}
					className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold hover:bg-slate-700"
				>
					1:1
				</button>
			</div>

			<p className="pointer-events-none absolute bottom-4 left-4 text-[11px] text-slate-300">
				{tool === "pan"
					? "Seret untuk menggeser · Scroll atau tombol untuk zoom"
					: tool === "picker"
						? "Pilih piksel untuk mengambil warnanya"
						: "Klik/seret untuk mengedit piksel"}
			</p>
		</div>
	);
}
