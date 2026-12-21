import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import type { SkinViewer } from "skinview3d";
import WallpaperCanvas, {
	nudgeCameraPan,
	type InteractionMode,
	type PlayerSlotData,
	type WorldMeta,
} from "../components/WallpaperCanvas";
import {
	CAMERA_PRESETS,
	TIME_OF_DAY_PRESETS,
	WORLD_PRESETS,
	type BackEquipmentMode,
	type CameraPresetId,
	type SkinModelPreference,
	type TimeOfDayId,
	type WorldId,
} from "../wallpaper/DioramaPresets";
import {
	POSE_PRESETS,
	ZERO_LIMB_OFFSETS,
	type LimbRotationOffsets,
} from "../wallpaper/poses";
import {
	MAIN_HAND_ITEMS,
	OFF_HAND_ITEMS,
	type MainHandItemId,
	type OffHandItemId,
} from "../wallpaper/weaponMesh";

const MAX_FILE_SIZE = 32 * 1024 * 1024;
const MAX_PLAYERS = 4;

const EXPORT_SIZES = {
	"1080p": { width: 1920, height: 1080, label: "1080p · 1920 × 1080 (16:9)" },
	"1440p": { width: 2560, height: 1440, label: "1440p · 2560 × 1440 (16:9)" },
	"4k": { width: 3840, height: 2160, label: "4K · 3840 × 2160 (16:9)" },
	uw1080: { width: 2560, height: 1080, label: "Ultrawide · 2560 × 1080 (21:9)" },
	uw1440: { width: 3440, height: 1440, label: "Ultrawide · 3440 × 1440 (21:9)" },
} as const;

type ExportResolution = keyof typeof EXPORT_SIZES;
type LimbKey = keyof LimbRotationOffsets;

const LIMB_GROUPS: ReadonlyArray<{
	group: string;
	controls: ReadonlyArray<{ id: LimbKey; label: string; min: number; max: number }>;
}> = [
	{
		group: "Kepala & Badan",
		controls: [
			{ id: "headX", label: "Kepala atas/bawah", min: -70, max: 70 },
			{ id: "headY", label: "Kepala kiri/kanan", min: -85, max: 85 },
			{ id: "torsoX", label: "Badan condong", min: -45, max: 45 },
			{ id: "torsoY", label: "Badan putar", min: -60, max: 60 },
		],
	},
	{
		group: "Lengan",
		controls: [
			{ id: "leftArmX", label: "Lengan kiri X", min: -160, max: 160 },
			{ id: "leftArmZ", label: "Lengan kiri Z", min: -90, max: 90 },
			{ id: "rightArmX", label: "Lengan kanan X", min: -160, max: 160 },
			{ id: "rightArmZ", label: "Lengan kanan Z", min: -90, max: 90 },
		],
	},
	{
		group: "Kaki",
		controls: [
			{ id: "leftLegX", label: "Kaki kiri", min: -110, max: 110 },
			{ id: "rightLegX", label: "Kaki kanan", min: -110, max: 110 },
		],
	},
];

const INITIAL_META: WorldMeta = {
	defaultSpawn: { x: 0, z: 48, yaw: 24 },
	bounds: { minX: -320, maxX: 320, minZ: -320, maxZ: 320 },
};

const SPAWN_OFFSETS: ReadonlyArray<readonly [number, number]> = [
	[0, 0],
	[28, -8],
	[-28, -8],
	[0, -28],
];

function createPlayerSlot(index: number, meta: WorldMeta, idSuffix: number): PlayerSlotData {
	const [ox, oz] = SPAWN_OFFSETS[index % SPAWN_OFFSETS.length];
	return {
		id: `player-${idSuffix}`,
		label: `Pemain ${index + 1}`,
		skinUrl: "",
		fileName: "",
		modelPreference: "auto",
		detectedModel: null,
		pose: "idle",
		limbRotations: { ...ZERO_LIMB_OFFSETS },
		mainHand: "none",
		offHand: "none",
		backEquipment: "none",
		placement: {
			x: Math.max(meta.bounds.minX, Math.min(meta.bounds.maxX, meta.defaultSpawn.x + ox)),
			z: Math.max(meta.bounds.minZ, Math.min(meta.bounds.maxZ, meta.defaultSpawn.z + oz)),
			yOffset: 0,
			yaw: Math.round((meta.defaultSpawn.yaw * 180) / Math.PI),
		},
	};
}

export default function SkinWallpaperPage() {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const previewSectionRef = useRef<HTMLElement>(null);
	const fileReadRef = useRef(0);
	const nextSlotSeqRef = useRef(2);
	const viewerRef = useRef<SkinViewer | null>(null);
	const worldMetaRef = useRef<WorldMeta>(INITIAL_META);
	const blobUrlsRef = useRef<Set<string>>(new Set());

	const [players, setPlayers] = useState<PlayerSlotData[]>(() => [
		createPlayerSlot(0, INITIAL_META, 1),
	]);
	const [selectedPlayerId, setSelectedPlayerId] = useState("player-1");

	const [world, setWorld] = useState<WorldId>("plains");
	const [timeOfDay, setTimeOfDay] = useState<TimeOfDayId>("day");
	const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("hero");
	const [showLimbSliders, setShowLimbSliders] = useState(false);

	const [interactionMode, setInteractionMode] = useState<InteractionMode>("camera");
	const [orbitFollowPlayer, setOrbitFollowPlayer] = useState(true);
	const [isFullscreen, setIsFullscreen] = useState(false);
	const [worldMeta, setWorldMeta] = useState<WorldMeta>(INITIAL_META);

	const [resolution, setResolution] = useState<ExportResolution>("1080p");
	const [exporting, setExporting] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const selectedPlayer =
		players.find((player) => player.id === selectedPlayerId) ?? players[0];
	const anySkinLoaded = players.some((player) => Boolean(player.skinUrl));

	useEffect(() => {
		const urls = blobUrlsRef.current;
		return () => {
			for (const url of urls) URL.revokeObjectURL(url);
			urls.clear();
		};
	}, []);

	useEffect(() => {
		const onFullscreenChange = () => {
			setIsFullscreen(Boolean(document.fullscreenElement));
		};
		document.addEventListener("fullscreenchange", onFullscreenChange);
		return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
	}, []);

	const updatePlayer = useCallback(
		(playerId: string, updater: (slot: PlayerSlotData) => PlayerSlotData) => {
			setPlayers((current) =>
				current.map((slot) => (slot.id === playerId ? updater(slot) : slot)),
			);
		},
		[],
	);

	async function handleToggleFullscreen() {
		const target = previewSectionRef.current;
		if (!target) return;
		try {
			if (document.fullscreenElement) {
				await document.exitFullscreen();
			} else if (target.requestFullscreen) {
				await target.requestFullscreen();
			}
		} catch {
			setIsFullscreen((current) => !current);
		}
	}

	const handleViewerReady = useCallback((viewer: SkinViewer | null) => {
		viewerRef.current = viewer;
	}, []);

	const handleSkinLoaded = useCallback((playerId: string) => {
		setError("");
		setNotice(`Skin ${playerId === "player-1" ? "" : "pemain "}siap di studio.`);
	}, []);

	const handleModelDetected = useCallback(
		(playerId: string, model: "steve" | "alex") => {
			updatePlayer(playerId, (slot) => ({ ...slot, detectedModel: model }));
		},
		[updatePlayer],
	);

	const handleLoadError = useCallback((message: string) => {
		setError(message);
	}, []);

	const handleWorldMeta = useCallback((meta: WorldMeta) => {
		worldMetaRef.current = meta;
		setWorldMeta(meta);
		setPlayers((current) =>
			current.map((slot, index) => {
				const [ox, oz] = SPAWN_OFFSETS[index % SPAWN_OFFSETS.length];
				return {
					...slot,
					placement: {
						x: Math.max(meta.bounds.minX, Math.min(meta.bounds.maxX, meta.defaultSpawn.x + ox)),
						z: Math.max(meta.bounds.minZ, Math.min(meta.bounds.maxZ, meta.defaultSpawn.z + oz)),
						yOffset: 0,
						yaw: Math.round((meta.defaultSpawn.yaw * 180) / Math.PI),
					},
				};
			}),
		);
	}, []);

	const handlePlayerMove = useCallback(
		(playerId: string, coords: { x: number; z: number }) => {
			updatePlayer(playerId, (slot) => ({
				...slot,
				placement: { ...slot.placement, x: coords.x, z: coords.z },
			}));
		},
		[updatePlayer],
	);

	function handleAddPlayer() {
		if (players.length >= MAX_PLAYERS) return;
		const newSlot = createPlayerSlot(
			players.length,
			worldMetaRef.current,
			nextSlotSeqRef.current++,
		);
		setPlayers((current) => [...current, newSlot]);
		setSelectedPlayerId(newSlot.id);
		setNotice(`${newSlot.label} ditambahkan. Impor skin PNG untuk menampilkannya.`);
	}

	function handleRemovePlayer(playerId: string) {
		if (players.length <= 1) return;
		const target = players.find((p) => p.id === playerId);
		if (target?.skinUrl && blobUrlsRef.current.has(target.skinUrl)) {
			URL.revokeObjectURL(target.skinUrl);
			blobUrlsRef.current.delete(target.skinUrl);
		}
		const remaining = players
			.filter((p) => p.id !== playerId)
			.map((p, idx) => ({ ...p, label: `Pemain ${idx + 1}` }));
		setPlayers(remaining);
		if (selectedPlayerId === playerId) {
			setSelectedPlayerId(remaining[0].id);
		}
	}

	function handleFaceCamera() {
		const viewer = viewerRef.current;
		if (!viewer || !selectedPlayer) return;
		const dx = viewer.camera.position.x - selectedPlayer.placement.x;
		const dz = viewer.camera.position.z - selectedPlayer.placement.z;
		const yawDeg = Math.round((Math.atan2(dx, dz) * 180) / Math.PI);
		updatePlayer(selectedPlayer.id, (slot) => ({
			...slot,
			placement: { ...slot.placement, yaw: yawDeg },
		}));
	}

	function handleResetPosition() {
		if (!selectedPlayer) return;
		const meta = worldMetaRef.current;
		const index = Math.max(
			0,
			players.findIndex((p) => p.id === selectedPlayer.id),
		);
		const [ox, oz] = SPAWN_OFFSETS[index % SPAWN_OFFSETS.length];
		updatePlayer(selectedPlayer.id, (slot) => ({
			...slot,
			placement: {
				x: Math.max(meta.bounds.minX, Math.min(meta.bounds.maxX, meta.defaultSpawn.x + ox)),
				z: Math.max(meta.bounds.minZ, Math.min(meta.bounds.maxZ, meta.defaultSpawn.z + oz)),
				yOffset: 0,
				yaw: Math.round((meta.defaultSpawn.yaw * 180) / Math.PI),
			},
		}));
	}

	function handleResetPose() {
		if (!selectedPlayer) return;
		updatePlayer(selectedPlayer.id, (slot) => ({
			...slot,
			pose: "idle",
			limbRotations: { ...ZERO_LIMB_OFFSETS },
		}));
	}

	async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = "";
		if (!file || !selectedPlayer) return;

		const targetId = selectedPlayer.id;
		const operation = ++fileReadRef.current;
		setError("");
		setNotice("");
		if (file.type !== "image/png") {
			setError("Pilih skin dalam format PNG.");
			return;
		}
		if (file.size > MAX_FILE_SIZE) {
			setError("Ukuran file maksimal 32 MB.");
			return;
		}

		let bitmap: ImageBitmap | undefined;
		try {
			bitmap = await createImageBitmap(file);
			if (operation !== fileReadRef.current) return;
			const validDimensions =
				bitmap.width === 64 && (bitmap.height === 64 || bitmap.height === 32);
			if (!validDimensions) {
				setError("Ukuran skin harus 64 × 64 atau 64 × 32 piksel.");
				return;
			}

			const nextUrl = URL.createObjectURL(file);
			blobUrlsRef.current.add(nextUrl);
			updatePlayer(targetId, (slot) => {
				if (slot.skinUrl && blobUrlsRef.current.has(slot.skinUrl)) {
					URL.revokeObjectURL(slot.skinUrl);
					blobUrlsRef.current.delete(slot.skinUrl);
				}
				return {
					...slot,
					skinUrl: nextUrl,
					fileName: file.name,
					detectedModel: null,
				};
			});
		} catch {
			if (operation === fileReadRef.current) {
				setError("PNG tidak dapat dibuka. Coba pilih file skin lain.");
			}
		} finally {
			bitmap?.close();
		}
	}

	async function handleExport() {
		const viewer = viewerRef.current;
		if (!viewer || !anySkinLoaded) {
			setError("Impor minimal satu skin terlebih dahulu sebelum mengekspor wallpaper.");
			return;
		}

		const target = EXPORT_SIZES[resolution];
		const originalWidth = viewer.width;
		const originalHeight = viewer.height;
		const originalPixelRatio = viewer.pixelRatio;
		const originalPaused = viewer.renderPaused;
		setExporting(true);
		setError("");
		setNotice("");

		try {
			viewer.renderPaused = true;
			viewer.pixelRatio = 1;
			viewer.setSize(target.width, target.height);
			viewer.controls.update();
			viewer.render();

			const blob = await new Promise<Blob>((resolve, reject) => {
				viewer.canvas.toBlob((result) => {
					if (result) resolve(result);
					else reject(new Error("Canvas export did not return a PNG."));
				}, "image/png");
			});
			const downloadUrl = URL.createObjectURL(blob);
			const anchor = document.createElement("a");
			anchor.href = downloadUrl;
			anchor.download = `alzskinz-wallpaper-${world}-${timeOfDay}-${resolution}.png`;
			document.body.appendChild(anchor);
			anchor.click();
			anchor.remove();
			window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
			setNotice(`Wallpaper ${EXPORT_SIZES[resolution].label} berhasil dibuat.`);
		} catch {
			setError("Ekspor gagal. Coba resolusi lebih rendah atau muat ulang halaman.");
		} finally {
			if (!viewer.disposed) {
				viewer.pixelRatio = originalPixelRatio;
				viewer.setSize(originalWidth, originalHeight);
				viewer.renderPaused = originalPaused;
				viewer.controls.update();
			}
			setExporting(false);
		}
	}

	const selectedWorld = WORLD_PRESETS[world];
	const detectedLabel =
		selectedPlayer?.detectedModel === "alex" ? "Alex · slim" : "Steve · classic";

	return (
		<div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
			<header className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
				<div className="min-w-0">
					<p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">
						Studio kreasi
					</p>
					<h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
						Wallpaper 3D
					</h1>
				</div>
				<div className="flex flex-wrap items-end gap-2">
					<label className="grid gap-1 text-[11px] font-semibold text-slate-600">
						<span className="sr-only sm:not-sr-only">Ekspor landscape</span>
						<select
							value={resolution}
							onChange={(event) => setResolution(event.target.value as ExportResolution)}
							className="min-h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
						>
							{Object.entries(EXPORT_SIZES).map(([id, size]) => (
								<option key={id} value={id}>
									{size.label}
								</option>
							))}
						</select>
					</label>
					<button
						type="button"
						onClick={handleExport}
						disabled={!anySkinLoaded || exporting}
						className="inline-flex min-h-10 items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
					>
						{exporting ? "Membuat PNG…" : "Unduh wallpaper"}
					</button>
				</div>
			</header>

			{error && (
				<p role="alert" className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 sm:text-sm">
					{error}
				</p>
			)}
			{notice && (
				<p role="status" className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 sm:text-sm">
					{notice}
				</p>
			)}

			<div className="grid min-h-0 flex-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_348px]">
				<section
					ref={previewSectionRef}
					aria-label="Pratinjau wallpaper"
					className={`flex min-h-0 min-w-0 flex-col overflow-hidden bg-slate-950 shadow-sm ${
						isFullscreen
							? "fixed inset-0 z-50 rounded-none border-0"
							: "rounded-2xl border border-slate-200"
					}`}
				>
					<div
						className={`relative w-full ${
							isFullscreen
								? "min-h-0 flex-1"
								: "aspect-[4/3] sm:aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1"
						}`}
					>
						<WallpaperCanvas
							players={players}
							selectedPlayerId={selectedPlayer.id}
							world={world}
							timeOfDay={timeOfDay}
							cameraPreset={cameraPreset}
							interactionMode={interactionMode}
							orbitFollowPlayer={orbitFollowPlayer}
							onPlayerMove={handlePlayerMove}
							onWorldMeta={handleWorldMeta}
							onViewerReady={handleViewerReady}
							onSkinLoaded={handleSkinLoaded}
							onModelDetected={handleModelDetected}
							onLoadError={handleLoadError}
						/>

						{/* Mode & Fullscreen Overlays (excluded from PNG export) */}
						<div className="pointer-events-auto absolute top-3 left-3 flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/75 p-1 backdrop-blur-md">
							<button
								type="button"
								aria-pressed={interactionMode === "camera"}
								onClick={() => setInteractionMode("camera")}
								className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
									interactionMode === "camera"
										? "bg-white text-slate-950"
										: "text-slate-200 hover:bg-white/10"
								}`}
							>
								Orbit
							</button>
							<button
								type="button"
								aria-pressed={interactionMode === "pan"}
								onClick={() => setInteractionMode("pan")}
								className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
									interactionMode === "pan"
										? "bg-emerald-500 text-white"
										: "text-slate-200 hover:bg-white/10"
								}`}
							>
								Kamera bebas
							</button>
							<button
								type="button"
								aria-pressed={interactionMode === "move"}
								onClick={() => setInteractionMode("move")}
								className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
									interactionMode === "move"
										? "bg-blue-600 text-white"
										: "text-slate-200 hover:bg-white/10"
								}`}
							>
								Geser {selectedPlayer.label}
							</button>
						</div>

						<button
							type="button"
							onClick={handleToggleFullscreen}
							aria-label={isFullscreen ? "Keluar dari layar penuh" : "Layar penuh"}
							title={isFullscreen ? "Keluar dari layar penuh" : "Lihat layar penuh"}
							className="pointer-events-auto absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-slate-900"
						>
							{isFullscreen ? (
								<>
									<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden="true">
										<path strokeLinecap="round" strokeLinejoin="round" d="M7 3v4H3m14 0h-4V3M3 13h4v4m10-4h-4v4" />
									</svg>
									<span>Keluar</span>
								</>
							) : (
								<>
									<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5" aria-hidden="true">
										<path strokeLinecap="round" strokeLinejoin="round" d="M3 7V3h4m6 0h4v4m0 6v4h-4M7 17H3v-4" />
									</svg>
									<span>Layar penuh</span>
								</>
							)}
						</button>

						{!anySkinLoaded && (
							<div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 px-5 text-center backdrop-blur-[2px]">
								<p className="text-base font-semibold text-white">Impor skin untuk mulai</p>
								<p className="mt-1 max-w-sm text-xs text-slate-200 sm:text-sm">
									Mendukung PNG 64 × 64 dan 64 × 32 · hingga 4 pemain sekaligus.
								</p>
								<button
									type="button"
									onClick={() => fileInputRef.current?.click()}
									className="mt-4 min-h-10 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-100 active:scale-[0.98]"
								>
									Pilih skin PNG
								</button>
							</div>
						)}
					</div>
					<div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/10 bg-slate-950 px-3 py-2 text-[11px] text-slate-300 sm:px-4 sm:text-xs">
						<span className="font-medium text-white">
							{selectedWorld.label} ·{" "}
							<span className="font-normal text-slate-300">{selectedWorld.description}</span>
						</span>
						<span className="max-w-full truncate text-slate-400">
							{interactionMode === "move"
								? `Klik/drag terrain untuk menggeser ${selectedPlayer.label}`
								: interactionMode === "pan"
									? "Drag kiri/kanan/atas/bawah untuk geser kamera · scroll zoom"
									: selectedPlayer.fileName || "Drag orbit · scroll zoom · klik kanan geser"}
						</span>
					</div>
				</section>

				{/* Scrollable Right Settings Sidebar */}
				<aside
					aria-label="Pengaturan studio"
					className="h-auto space-y-3 pb-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-1 lg:pb-2"
				>
					{/* 1. Slot Pemain (Max 4) & Skin */}
					<section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
						<div className="flex items-center justify-between gap-2">
							<h2 className="text-sm font-bold text-slate-900">
								Pemain ({players.length}/{MAX_PLAYERS})
							</h2>
							{players.length < MAX_PLAYERS && (
								<button
									type="button"
									onClick={handleAddPlayer}
									className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.98]"
								>
									+ Tambah pemain
								</button>
							)}
						</div>

						<div className="mt-2.5 grid grid-cols-2 gap-1.5">
							{players.map((slot) => {
								const active = slot.id === selectedPlayer.id;
								return (
									<div
										key={slot.id}
										className={`flex items-center rounded-xl border transition ${
											active
												? "border-blue-600 bg-blue-50 shadow-xs"
												: "border-slate-200 bg-white hover:border-slate-300"
										}`}
									>
										<button
											type="button"
											aria-pressed={active}
											onClick={() => setSelectedPlayerId(slot.id)}
											className={`min-h-9 min-w-0 flex-1 truncate px-2.5 text-left text-xs font-semibold ${
												active ? "text-blue-800" : "text-slate-700"
											}`}
										>
											{slot.label}
											{!slot.skinUrl && (
												<span className="ml-1 text-[10px] font-normal text-slate-400">
													· kosong
												</span>
											)}
										</button>
										{players.length > 1 && (
											<button
												type="button"
												aria-label={`Hapus ${slot.label}`}
												title={`Hapus ${slot.label}`}
												onClick={() => handleRemovePlayer(slot.id)}
												className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
											>
												×
											</button>
										)}
									</div>
								);
							})}
						</div>

						<div className="mt-3 border-t border-slate-100 pt-3">
							<div className="flex items-start justify-between gap-2">
								<div>
									<p className="text-xs font-bold text-slate-800">
										Skin · {selectedPlayer.label}
									</p>
									<p className="mt-0.5 text-[11px] leading-4 text-slate-500">
										{selectedPlayer.fileName || "64 × 64 / legacy 64 × 32 PNG"}
									</p>
								</div>
								{selectedPlayer.detectedModel && (
									<span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
										{detectedLabel}
									</span>
								)}
							</div>
							<input
								ref={fileInputRef}
								id="wallpaper-skin-file"
								type="file"
								accept="image/png,.png"
								onChange={handleFileChange}
								aria-label="Pilih file skin PNG"
								className="hidden"
							/>
							<button
								type="button"
								onClick={() => fileInputRef.current?.click()}
								className="mt-2.5 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50 active:scale-[0.98] sm:text-sm"
							>
								{selectedPlayer.skinUrl
									? `Ganti skin ${selectedPlayer.label}`
									: `Impor skin ${selectedPlayer.label}`}
							</button>
							<label className="mt-2.5 grid gap-1 text-[11px] font-semibold text-slate-600">
								Model lengan
								<select
									value={selectedPlayer.modelPreference}
									onChange={(event) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											modelPreference: event.target.value as SkinModelPreference,
										}))
									}
									className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
								>
									<option value="auto">
										Deteksi otomatis
										{selectedPlayer.detectedModel ? ` · ${detectedLabel}` : ""}
									</option>
									<option value="steve">Steve · classic 4 px</option>
									<option value="alex">Alex · slim 3 px</option>
								</select>
							</label>
						</div>
					</section>

					{/* 2. Diorama, Waktu & Kamera */}
					<section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
						<h2 className="text-sm font-bold text-slate-900">Diorama, waktu & kamera</h2>
						<div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
							{Object.values(WORLD_PRESETS).map((preset) => (
								<button
									key={preset.id}
									type="button"
									aria-pressed={world === preset.id}
									onClick={() => setWorld(preset.id)}
									className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
										world === preset.id
											? "border-blue-600 bg-blue-50 text-blue-800 shadow-xs"
											: "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
									}`}
								>
									{preset.label}
								</button>
							))}
						</div>

						<p className="mt-3 text-[11px] font-semibold text-slate-500">Waktu (Time of Day)</p>
						<div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
							{TIME_OF_DAY_PRESETS.map((preset) => (
								<button
									key={preset.id}
									type="button"
									aria-pressed={timeOfDay === preset.id}
									onClick={() => setTimeOfDay(preset.id)}
									className={`min-h-9 rounded-lg px-2 text-xs font-semibold transition active:scale-[0.98] ${
										timeOfDay === preset.id
											? "bg-white text-slate-950 shadow-xs"
											: "text-slate-600 hover:text-slate-900"
									}`}
								>
									{preset.label}
								</button>
							))}
						</div>

						<p className="mt-3 text-[11px] font-semibold text-slate-500">Sudut kamera</p>
						<div className="mt-1.5 grid grid-cols-2 gap-2">
							{Object.values(CAMERA_PRESETS).map((preset) => (
								<button
									key={preset.id}
									type="button"
									aria-pressed={cameraPreset === preset.id}
									onClick={() => setCameraPreset(preset.id)}
									className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-medium transition active:scale-[0.98] ${
										cameraPreset === preset.id
											? "border-slate-900 bg-slate-900 text-white shadow-xs"
											: "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
									}`}
								>
									{preset.label}
								</button>
							))}
						</div>

						<p className="mt-3 text-[11px] font-semibold text-slate-500">Fokus orbit kamera</p>
						<div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
							<button
								type="button"
								aria-pressed={orbitFollowPlayer}
								onClick={() => setOrbitFollowPlayer(true)}
								className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
									orbitFollowPlayer
										? "bg-blue-600 text-white shadow-xs"
										: "text-slate-600 hover:text-slate-900"
								}`}
							>
								Ikuti {selectedPlayer.label}
							</button>
							<button
								type="button"
								aria-pressed={!orbitFollowPlayer}
								onClick={() => setOrbitFollowPlayer(false)}
								className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
									!orbitFollowPlayer
										? "bg-white text-slate-950 shadow-xs"
										: "text-slate-600 hover:text-slate-900"
								}`}
							>
								Tengah map
							</button>
						</div>

						<div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
							<div className="flex items-center justify-between gap-2">
								<span className="text-[11px] font-semibold text-slate-600">
									Kamera bebas (geser)
								</span>
								<button
									type="button"
									aria-pressed={interactionMode === "pan"}
									onClick={() =>
										setInteractionMode((mode) => (mode === "pan" ? "camera" : "pan"))
									}
									className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-semibold transition active:scale-[0.98] ${
										interactionMode === "pan"
											? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
											: "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
									}`}
								>
									{interactionMode === "pan" ? "Aktif" : "Mode geser"}
								</button>
							</div>
							<div className="mt-2 grid grid-cols-4 gap-1.5">
								<button
									type="button"
									disabled={!anySkinLoaded}
									aria-label="Geser kamera ke kiri"
									onClick={() => nudgeCameraPan(viewerRef.current, -1, 0)}
									className="min-h-9 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45"
								>
									← Kiri
								</button>
								<button
									type="button"
									disabled={!anySkinLoaded}
									aria-label="Geser kamera ke atas"
									onClick={() => nudgeCameraPan(viewerRef.current, 0, 1)}
									className="min-h-9 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45"
								>
									↑ Atas
								</button>
								<button
									type="button"
									disabled={!anySkinLoaded}
									aria-label="Geser kamera ke bawah"
									onClick={() => nudgeCameraPan(viewerRef.current, 0, -1)}
									className="min-h-9 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45"
								>
									↓ Bawah
								</button>
								<button
									type="button"
									disabled={!anySkinLoaded}
									aria-label="Geser kamera ke kanan"
									onClick={() => nudgeCameraPan(viewerRef.current, 1, 0)}
									className="min-h-9 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45"
								>
									Kanan →
								</button>
							</div>
						</div>
					</section>

					{/* 3. Posisi & Arah Karakter */}
					<section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
						<div className="flex items-center justify-between gap-2">
							<h2 className="text-sm font-bold text-slate-900">
								Posisi · {selectedPlayer.label}
							</h2>
							<button
								type="button"
								onClick={handleResetPosition}
								className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98]"
							>
								Reset posisi
							</button>
						</div>
						<div className="mt-2.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
							<button
								type="button"
								aria-pressed={interactionMode === "camera"}
								onClick={() => setInteractionMode("camera")}
								className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
									interactionMode === "camera"
										? "bg-white text-slate-950 shadow-xs"
										: "text-slate-600 hover:text-slate-900"
								}`}
							>
								Orbit kamera
							</button>
							<button
								type="button"
								aria-pressed={interactionMode === "move"}
								onClick={() => setInteractionMode("move")}
								className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition active:scale-[0.98] ${
									interactionMode === "move"
										? "bg-blue-600 text-white shadow-xs"
										: "text-slate-600 hover:text-slate-900"
								}`}
							>
								Klik terrain
							</button>
						</div>
						<div className="mt-3 space-y-2">
							<label className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-600">
								<span>Geser X</span>
								<span className="tabular-nums">{selectedPlayer.placement.x}</span>
								<input
									type="range"
									min={worldMeta.bounds.minX}
									max={worldMeta.bounds.maxX}
									step={1}
									value={selectedPlayer.placement.x}
									onChange={(e) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											placement: { ...slot.placement, x: Number(e.target.value) },
										}))
									}
									className="col-span-2 h-1.5 w-full accent-blue-700"
								/>
							</label>
							<label className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-600">
								<span>Geser Z</span>
								<span className="tabular-nums">{selectedPlayer.placement.z}</span>
								<input
									type="range"
									min={worldMeta.bounds.minZ}
									max={worldMeta.bounds.maxZ}
									step={1}
									value={selectedPlayer.placement.z}
									onChange={(e) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											placement: { ...slot.placement, z: Number(e.target.value) },
										}))
									}
									className="col-span-2 h-1.5 w-full accent-blue-700"
								/>
							</label>
							<label className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-600">
								<span>Tinggi (Y offset)</span>
								<span className="tabular-nums">{selectedPlayer.placement.yOffset}</span>
								<input
									type="range"
									min={-16}
									max={64}
									step={1}
									value={selectedPlayer.placement.yOffset}
									onChange={(e) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											placement: { ...slot.placement, yOffset: Number(e.target.value) },
										}))
									}
									className="col-span-2 h-1.5 w-full accent-blue-700"
								/>
							</label>
							<label className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-600">
								<span>Arah hadap (yaw)</span>
								<span className="tabular-nums">{selectedPlayer.placement.yaw}°</span>
								<input
									type="range"
									min={-180}
									max={180}
									step={1}
									value={selectedPlayer.placement.yaw}
									onChange={(e) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											placement: { ...slot.placement, yaw: Number(e.target.value) },
										}))
									}
									className="col-span-2 h-1.5 w-full accent-blue-700"
								/>
							</label>
						</div>
						<div className="mt-3 grid grid-cols-2 gap-2">
							<button
								type="button"
								onClick={handleFaceCamera}
								disabled={!selectedPlayer.skinUrl}
								className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
							>
								Hadap kamera
							</button>
							<button
								type="button"
								onClick={handleResetPosition}
								className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98]"
							>
								Reset posisi
							</button>
						</div>
					</section>

					{/* 4. Senjata, Off-Hand & Cape/Elytra */}
					<section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
						<h2 className="text-sm font-bold text-slate-900">
							Peralatan · {selectedPlayer.label}
						</h2>
						<div className="mt-2.5">
							<p className="text-[11px] font-semibold text-slate-600">
								Peralatan punggung (Cape / Elytra)
							</p>
							<div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
								{(
									[
										{ id: "none", label: "Mati" },
										{ id: "cape", label: "Cape" },
										{ id: "elytra", label: "Elytra" },
									] as ReadonlyArray<{ id: BackEquipmentMode; label: string }>
								).map((opt) => (
									<button
										key={opt.id}
										type="button"
										aria-pressed={selectedPlayer.backEquipment === opt.id}
										onClick={() =>
											updatePlayer(selectedPlayer.id, (slot) => ({
												...slot,
												backEquipment: opt.id,
											}))
										}
										className={`min-h-9 rounded-lg px-2 text-xs font-semibold transition active:scale-[0.98] ${
											selectedPlayer.backEquipment === opt.id
												? "bg-white text-slate-950 shadow-xs"
												: "text-slate-600 hover:text-slate-900"
										}`}
									>
										{opt.label}
									</button>
								))}
							</div>
						</div>
						<div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
							<label className="grid gap-1 text-[11px] font-semibold text-slate-600">
								Tangan utama (kanan)
								<select
									value={selectedPlayer.mainHand}
									onChange={(event) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											mainHand: event.target.value as MainHandItemId,
										}))
									}
									className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
								>
									{MAIN_HAND_ITEMS.map((item) => (
										<option key={item.id} value={item.id}>
											{item.label}
										</option>
									))}
								</select>
							</label>
							<label className="grid gap-1 text-[11px] font-semibold text-slate-600">
								Off-hand (kiri)
								<select
									value={selectedPlayer.offHand}
									onChange={(event) =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											offHand: event.target.value as OffHandItemId,
										}))
									}
									className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
								>
									{OFF_HAND_ITEMS.map((item) => (
										<option key={item.id} value={item.id}>
											{item.label}
										</option>
									))}
								</select>
							</label>
						</div>
					</section>

					{/* 5. Pose & Rotasi Halus */}
					<section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
						<div className="flex items-center justify-between gap-2">
							<h2 className="text-sm font-bold text-slate-900">
								Pose · {selectedPlayer.label}
							</h2>
							<button
								type="button"
								onClick={handleResetPose}
								className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98]"
							>
								Reset pose
							</button>
						</div>
						<div className="mt-2.5 grid grid-cols-2 gap-2">
							{POSE_PRESETS.map((preset) => (
								<button
									key={preset.id}
									type="button"
									aria-pressed={selectedPlayer.pose === preset.id}
									onClick={() =>
										updatePlayer(selectedPlayer.id, (slot) => ({
											...slot,
											pose: preset.id,
											limbRotations: { ...ZERO_LIMB_OFFSETS },
										}))
									}
									className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
										selectedPlayer.pose === preset.id
											? "border-blue-600 bg-blue-50 text-blue-800 shadow-xs"
											: "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
									}`}
								>
									{preset.label}
								</button>
							))}
						</div>

						<button
							type="button"
							aria-expanded={showLimbSliders}
							onClick={() => setShowLimbSliders((open) => !open)}
							className="mt-3 flex min-h-10 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
						>
							<span>Atur sudut anggota tubuh</span>
							<span className="text-sm text-slate-400">{showLimbSliders ? "−" : "+"}</span>
						</button>

						{showLimbSliders && (
							<div className="mt-3 space-y-3">
								{LIMB_GROUPS.map((section) => (
									<div key={section.group} className="space-y-2 border-t border-slate-100 pt-2 first:border-t-0 first:pt-0">
										<p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
											{section.group}
										</p>
										{section.controls.map((control) => (
											<label
												key={control.id}
												className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-600"
											>
												<span>{control.label}</span>
												<span className="tabular-nums">
													{selectedPlayer.limbRotations[control.id]}°
												</span>
												<input
													id={`limb-${control.id}`}
													type="range"
													min={control.min}
													max={control.max}
													step={1}
													value={selectedPlayer.limbRotations[control.id]}
													onChange={(event) =>
														updatePlayer(selectedPlayer.id, (slot) => ({
															...slot,
															limbRotations: {
																...slot.limbRotations,
																[control.id]: Number(event.target.value),
															},
														}))
													}
													className="col-span-2 h-1.5 w-full accent-blue-700"
												/>
											</label>
										))}
									</div>
								))}
							</div>
						)}
					</section>
				</aside>
			</div>
		</div>
	);
}
