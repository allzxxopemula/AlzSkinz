import { useEffect, useRef, useState } from "react";
import SKIN_PALETTE from "../constants/skinPalette";

const TEXTURE_SIZE = 64;

async function drawSkinTexture(canvas, blob, isCurrent = () => true) {
	const bitmap = await createImageBitmap(blob);
	if (bitmap.width !== TEXTURE_SIZE || bitmap.height !== TEXTURE_SIZE) {
		bitmap.close();
		throw new Error("Gunakan file skin PNG berukuran 64 × 64 piksel.");
	}
	if (!isCurrent()) {
		bitmap.close();
		return null;
	}

	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) {
		bitmap.close();
		throw new Error("Canvas editor tidak tersedia di browser ini.");
	}
	context.imageSmoothingEnabled = false;
	context.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
	context.drawImage(bitmap, 0, 0);
	bitmap.close();
	return canvas.toDataURL("image/png");
}

export default function SkinEditor({
	skin,
	initialTextureUrl = "",
	onTextureChange,
	onHistoryReset,
	onEditStart,
	onEditComplete,
	color,
	onColorChange,
	tool,
	onCanvasReady,
	importInputRef: externalImportInputRef,
	showPalette = true,
	toolbarOnly = false,
}) {
	const canvasRef = useRef(null);
	const localFileInputRef = useRef(null);
	const fileInputRef = externalImportInputRef || localFileInputRef;
	const drawingRef = useRef(false);
	const textureOperationRef = useRef(0);
	const initialTextureUrlRef = useRef(initialTextureUrl);
	const [loading, setLoading] = useState(true);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		onCanvasReady?.(canvasRef.current);
		return () => onCanvasReady?.(null);
	}, [onCanvasReady]);

	useEffect(() => {
		let active = true;
		const operation = ++textureOperationRef.current;
		const canvas = canvasRef.current;
		if (!canvas) return undefined;

		async function loadTexture() {
			setLoading(true);
			setReady(false);
			setError("");
			const sources = [...new Set([initialTextureUrlRef.current, skin.skinUrl, ...(skin.skinUrls || [])].filter(Boolean))];

			for (const source of sources) {
				if (!active || operation !== textureOperationRef.current) return;
				try {
					const response = await fetch(source);
					if (!response.ok) throw new Error(`Sumber skin merespons ${response.status}.`);
					const blob = await response.blob();
					if (!active || operation !== textureOperationRef.current) return;
					const textureUrl = await drawSkinTexture(
						canvas,
						blob,
						() => active && operation === textureOperationRef.current,
					);
					if (!active || operation !== textureOperationRef.current || !textureUrl) return;
					setReady(true);
					setLoading(false);
					onTextureChange(textureUrl);
					onHistoryReset?.(canvas.getContext("2d").getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE));
					return;
				} catch {
					continue;
				}
			}

			if (!active) return;
			setError("Tekstur belum bisa dibuka. Import skin PNG 64 × 64 untuk mulai mengedit.");
			setLoading(false);
		}

		loadTexture();
		return () => {
			active = false;
			if (operation === textureOperationRef.current) textureOperationRef.current += 1;
		};
	}, [onHistoryReset, onTextureChange, skin.skinUrl, skin.skinUrls]);

	function paintPixel(event) {
		const canvas = canvasRef.current;
		const context = canvas?.getContext("2d");
		if (!canvas || !context) return;
		const bounds = canvas.getBoundingClientRect();
		const x = Math.floor(((event.clientX - bounds.left) / bounds.width) * TEXTURE_SIZE);
		const y = Math.floor(((event.clientY - bounds.top) / bounds.height) * TEXTURE_SIZE);
		if (x < 0 || y < 0 || x >= TEXTURE_SIZE || y >= TEXTURE_SIZE) return;
		if (tool === "picker") {
			const [red, green, blue, alpha] = context.getImageData(x, y, 1, 1).data;
			if (alpha > 0) {
				onColorChange(`#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`);
			}
		} else if (tool === "eraser") {
			context.clearRect(x, y, 1, 1);
		} else if (tool === "brush") {
			context.fillStyle = color;
			context.fillRect(x, y, 1, 1);
		}
	}

	function handlePointerDown(event) {
		if (!ready || loading) return;
		if (tool === "pan") return;
		if (tool === "picker") {
			paintPixel(event);
			return;
		}
		event.preventDefault();
		drawingRef.current = true;
		event.currentTarget.setPointerCapture(event.pointerId);
		onEditStart?.();
		paintPixel(event);
	}

	function handlePointerMove(event) {
		if (drawingRef.current) paintPixel(event);
	}

	function handlePointerUp() {
		if (!drawingRef.current) return;
		drawingRef.current = false;
		const canvas = canvasRef.current;
		const context = canvas?.getContext("2d");
		if (!canvas || !context) return;
		const snapshot = context.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
		if (onEditComplete) onEditComplete(snapshot);
		else onTextureChange(canvas.toDataURL("image/png"));
	}

	async function handleImport(event) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;

		const operation = ++textureOperationRef.current;
		setLoading(true);
		setError("");
		try {
			if (file.type !== "image/png") {
				throw new Error("Pilih file skin berformat PNG.");
			}
			const textureUrl = await drawSkinTexture(
				canvasRef.current,
				file,
				() => operation === textureOperationRef.current,
			);
			if (!textureUrl || operation !== textureOperationRef.current) return;
			setReady(true);
			onTextureChange(textureUrl);
			onHistoryReset?.(canvasRef.current.getContext("2d").getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE));
		} catch (importError) {
			if (operation === textureOperationRef.current) {
				setError(importError.message || "File skin tidak dapat dibuka.");
			}
		} finally {
			if (operation === textureOperationRef.current) setLoading(false);
			input.value = "";
		}
	}

	function handleExport() {
		if (!ready || !canvasRef.current) return;
		const link = document.createElement("a");
		link.href = canvasRef.current.toDataURL("image/png");
		link.download = `${skin.username}-skin.png`;
		link.click();
	}

	if (toolbarOnly) {
		return (
			<div aria-hidden="true" className="fixed -left-[10000px] top-0 h-16 w-16 overflow-hidden opacity-0">
				<canvas ref={canvasRef} width={TEXTURE_SIZE} height={TEXTURE_SIZE} />
				<input
					ref={fileInputRef}
					type="file"
					accept="image/png"
					onChange={handleImport}
					className="sr-only"
				/>
			</div>
		);
	}

	return (
		<section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
			<div className="flex flex-wrap items-start justify-between gap-2">
				<div>
					<h2 className="text-base font-semibold text-slate-900">Edit skin</h2>
					<p className="mt-1 text-xs leading-5 text-slate-500">
						{showPalette
							? "Pilih warna dan gunakan alat aktif untuk menggambar pada tekstur."
							: "Pratinjau tekstur aktif dan kontrol berkas skin."}
					</p>
				</div>
				<div className="flex items-center gap-2">
					<span className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800">
						{tool === "eraser"
							? "Penghapus"
							: tool === "picker"
								? "Pipet"
								: tool === "pan"
									? "Geser"
									: "Kuas"}
					</span>
					<span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
						64 × 64 PNG
					</span>
				</div>
			</div>

			<div className="mt-4 grid gap-4">
				<div className="mx-auto w-full max-w-[280px] rounded-lg border border-slate-200 bg-slate-50 p-2">
					<canvas
						ref={canvasRef}
						width={TEXTURE_SIZE}
						height={TEXTURE_SIZE}
						role="img"
						aria-label="Editor tekstur skin Minecraft"
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerUp}
						onPointerCancel={handlePointerUp}
						className="aspect-square w-full touch-none cursor-crosshair [image-rendering:pixelated]"
					/>
				</div>

				<div className="space-y-4">
					{showPalette && (
						<div className="flex flex-wrap items-center gap-2">
							{SKIN_PALETTE.map((swatch) => (
								<button
									key={swatch}
									type="button"
									onClick={() => onColorChange(swatch)}
									aria-label={`Pilih warna ${swatch}`}
									aria-pressed={color === swatch && tool === "brush"}
									className={`h-9 w-9 rounded-full border border-slate-300 ${
										color === swatch && tool === "brush" ? "ring-2 ring-blue-600 ring-offset-2" : ""
									}`}
									style={{ backgroundColor: swatch }}
								/>
							))}
							<label className="flex items-center gap-2 text-xs font-medium text-slate-600">
								Warna lain
								<input
									type="color"
									value={color}
									onChange={(event) => onColorChange(event.target.value)}
									aria-label="Pilih warna khusus"
									className="h-10 w-11 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
								/>
							</label>
						</div>
					)}

					<div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
						<input
							ref={fileInputRef}
							type="file"
							accept="image/png"
							onChange={handleImport}
							className="sr-only"
						/>
						<button
							type="button"
							onClick={() => fileInputRef.current?.click()}
							className="min-h-11 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
						>
							Import PNG
						</button>
						<button
							type="button"
							onClick={handleExport}
							disabled={!ready || loading}
							className="min-h-11 rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
						>
							Unduh / Export PNG
						</button>
					</div>

					{loading && <p role="status" className="text-xs text-slate-500">Memuat tekstur skin...</p>}
					{error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
				</div>
			</div>
		</section>
	);
}
