import { EdgesGeometry, LineBasicMaterial, LineSegments, Raycaster, Vector2 } from "three";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import SkinEditor from "../components/SkinEditor";
import SkinViewer3D from "../components/SkinViewer3D";
import SkinTextureViewport from "../components/SkinTextureViewport";
import { skinService } from "../service/service";

const MAX_UNDO_STEPS = 50;
const EDITOR_TOOLS = [
	{ id: "rotate", label: "Putar", icon: "↻" },
	{ id: "pan", label: "Geser", icon: "✥" },
	{ id: "brush", label: "Kuas", icon: "✎" },
	{ id: "eraser", label: "Penghapus", icon: "▱" },
	{ id: "picker", label: "Pipet warna", icon: "⌖" },
];

function createNewSkin() {
	return {
		id: "imported-skin",
		username: "Skin baru",
		category: "Custom",
		model: "Classic",
		skinUrl: "",
		skinUrls: [],
	};
}

function haveSamePixels(left, right) {
	if (!left || !right || left.data.length !== right.data.length) return false;
	for (let index = 0; index < left.data.length; index += 1) {
		if (left.data[index] !== right.data[index]) return false;
	}
	return true;
}

export default function SkinEditorPage() {
	const { username } = useParams();
	const location = useLocation();
	const navigate = useNavigate();
	const [skin, setSkin] = useState(() => location.state?.skin || (username ? null : createNewSkin()));
	const [editedTextureUrl, setEditedTextureUrl] = useState(location.state?.editedTextureUrl || "");
	const [loading, setLoading] = useState(Boolean(username && !location.state?.skin));
	const [error, setError] = useState("");
	const [viewMode, setViewMode] = useState("3d");
	const [layoutVersion, setLayoutVersion] = useState("2");
	const [filePanelOpen, setFilePanelOpen] = useState(false);
	const [autoRotate, setAutoRotate] = useState(false);
	const [modelTool, setModelTool] = useState("rotate");
	const [modelZoom, setModelZoom] = useState(0.9);
	const [twoDTool, setTwoDTool] = useState("brush");
	const [modelLayer, setModelLayer] = useState("base");
	const [outlinesEnabled, setOutlinesEnabled] = useState(true);
	const [visibleLayers, setVisibleLayers] = useState({ base: true, outer: true });
	const [visibleParts, setVisibleParts] = useState({
		head: true,
		body: true,
		rightArm: true,
		leftArm: true,
		rightLeg: true,
		leftLeg: true,
	});
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [paintTool, setPaintTool] = useState("brush");
	const [color, setColor] = useState("#2563eb");
	const [viewer, setViewer] = useState(null);
	const [historyAvailability, setHistoryAvailability] = useState({ canUndo: false, canRedo: false });
	const editorCanvasRef = useRef(null);
	const viewerRef = useRef(null);
	const raycasterRef = useRef(new Raycaster());
	const paintingRef = useRef(false);
	const historyRef = useRef({ undo: [], redo: [], current: null });
	const pendingEditRef = useRef(null);
	const previewSkin = useMemo(() => {
		if (!skin || !editedTextureUrl) return skin;
		return { ...skin, skinUrl: editedTextureUrl, skinUrls: [editedTextureUrl] };
	}, [skin, editedTextureUrl]);
	const handleViewerReady = useCallback((instance) => {
		viewerRef.current = instance;
		setViewer(instance);
	}, []);
	const handleEditorCanvasReady = useCallback((canvas) => {
		editorCanvasRef.current = canvas;
	}, []);
	const updateHistoryAvailability = useCallback((history) => {
		setHistoryAvailability({
			canUndo: history.undo.length > 0,
			canRedo: history.redo.length > 0,
		});
	}, []);
	const resetHistory = useCallback((snapshot) => {
		const history = { undo: [], redo: [], current: snapshot };
		historyRef.current = history;
		pendingEditRef.current = null;
		updateHistoryAvailability(history);
	}, [updateHistoryAvailability]);
	const beginHistoryEdit = useCallback(() => {
		const context = editorCanvasRef.current?.getContext("2d");
		if (!context) return;
		pendingEditRef.current = context.getImageData(0, 0, 64, 64);
	}, []);
	const commitHistoryEdit = useCallback((snapshot) => {
		const context = editorCanvasRef.current?.getContext("2d");
		const nextSnapshot = snapshot || context?.getImageData(0, 0, 64, 64);
		const before = pendingEditRef.current;
		pendingEditRef.current = null;
		if (!context || !nextSnapshot || !before || haveSamePixels(before, nextSnapshot)) return;

		const history = historyRef.current;
		const undo = [...history.undo, before].slice(-MAX_UNDO_STEPS);
		const nextHistory = { undo, redo: [], current: nextSnapshot };
		historyRef.current = nextHistory;
		updateHistoryAvailability(nextHistory);
		setEditedTextureUrl(editorCanvasRef.current.toDataURL("image/png"));
	}, [updateHistoryAvailability]);
	const restoreHistorySnapshot = useCallback((snapshot) => {
		const editorCanvas = editorCanvasRef.current;
		const editorContext = editorCanvas?.getContext("2d");
		if (!editorCanvas || !editorContext) return false;
		editorContext.putImageData(snapshot, 0, 0);

		const viewerInstance = viewerRef.current;
		if (viewerInstance) {
			const viewerContext = viewerInstance.skinCanvas.getContext("2d");
			if (viewerContext) {
				viewerContext.putImageData(snapshot, 0, 0);
				if (viewerInstance.playerObject.skin.map) {
					viewerInstance.playerObject.skin.map.needsUpdate = true;
				}
			}
		}

		setEditedTextureUrl(editorCanvas.toDataURL("image/png"));
		return true;
	}, []);
	const undo = useCallback(() => {
		const history = historyRef.current;
		if (!history.undo.length) return;
		const previous = history.undo[history.undo.length - 1];
		if (!restoreHistorySnapshot(previous)) return;
		const nextHistory = {
			undo: history.undo.slice(0, -1),
			redo: [...history.redo, history.current],
			current: previous,
		};
		historyRef.current = nextHistory;
		updateHistoryAvailability(nextHistory);
	}, [restoreHistorySnapshot, updateHistoryAvailability]);
	const redo = useCallback(() => {
		const history = historyRef.current;
		if (!history.redo.length) return;
		const next = history.redo[history.redo.length - 1];
		if (!restoreHistorySnapshot(next)) return;
		const nextHistory = {
			undo: [...history.undo, history.current].slice(-MAX_UNDO_STEPS),
			redo: history.redo.slice(0, -1),
			current: next,
		};
		historyRef.current = nextHistory;
		updateHistoryAvailability(nextHistory);
	}, [restoreHistorySnapshot, updateHistoryAvailability]);
	function selectTool(tool) {
		if (tool === "rotate") {
			setModelTool("rotate");
			return;
		}
		if (tool === "pan") {
			setTwoDTool("pan");
			return;
		}
		setPaintTool(tool);
		setModelTool(tool);
		setTwoDTool(tool);
	}

	function isToolActive(tool) {
		if (tool === "rotate") return viewMode === "3d" && modelTool === "rotate";
		if (tool === "pan") return viewMode === "2d" && twoDTool === "pan";
		return viewMode === "2d" ? twoDTool === tool : modelTool === tool;
	}

	function selectColor(nextColor) {
		setColor(nextColor);
		setPaintTool("brush");
		setModelTool("brush");
		setTwoDTool("brush");
	}

	useEffect(() => {
		let active = true;
		if (location.state?.skin) {
			setSkin(location.state.skin);
			setLoading(false);
			return () => {
				active = false;
			};
		}
		if (!username) {
			setSkin(createNewSkin());
			setLoading(false);
			return () => {
				active = false;
			};
		}

		async function loadSkin() {
			setLoading(true);
			setError("");
			try {
				const result = await skinService.lookup(username);
				if (active) setSkin(result);
			} catch (loadError) {
				if (active) setError(loadError.message || "Gagal memuat skin untuk diedit.");
			} finally {
				if (active) setLoading(false);
			}
		}

		loadSkin();
		return () => {
			active = false;
		};
	}, [location.state, username]);

	useEffect(() => {
		function handleHistoryShortcut(event) {
			if (!(event.ctrlKey || event.metaKey)) return;
			if (
				event.target instanceof Element &&
				event.target.closest("input, textarea, select, [contenteditable='true']")
			) {
				return;
			}

			const key = event.key.toLowerCase();
			if (key === "z") {
				event.preventDefault();
				if (event.shiftKey) redo();
				else undo();
			} else if (key === "y" && !event.shiftKey) {
				event.preventDefault();
				redo();
			}
		}

		window.addEventListener("keydown", handleHistoryShortcut);
		return () => window.removeEventListener("keydown", handleHistoryShortcut);
	}, [redo, undo]);

	function returnToDetails() {
		if (!skin) return;
		if (!username) {
			navigate("/");
			return;
		}
		navigate(`/skin/${encodeURIComponent(skin.username)}`, {
			state: { skin, editedTextureUrl },
		});
	}

	useEffect(() => {
		if (!viewer) return;
		viewer.controls.enabled = viewMode === "3d" && modelTool === "rotate";
	}, [modelTool, viewMode, viewer]);

	useEffect(() => {
		if (!viewer) return undefined;
		const skinObject = viewer.playerObject.skin;
		const parts = [
			["head", skinObject.head],
			["body", skinObject.body],
			["rightArm", skinObject.rightArm],
			["leftArm", skinObject.leftArm],
			["rightLeg", skinObject.rightLeg],
			["leftLeg", skinObject.leftLeg],
		];
		const material = new LineBasicMaterial({
			color: 0x0f172a,
			transparent: true,
			opacity: 0.8,
			depthWrite: false,
		});
		const outlines = [];

		for (const [partName, part] of parts) {
			for (const [layer, layerObject] of [["base", part.innerLayer], ["outer", part.outerLayer]]) {
				layerObject.traverse((object) => {
					if (!object.isMesh) return;
					object.userData.skinLayer = layer;
					object.userData.skinPart = partName;
					const outline = new LineSegments(new EdgesGeometry(object.geometry, 1), material);
					outline.userData.skinLayer = layer;
					outline.userData.skinPart = partName;
					outline.userData.isSkinOutline = true;
					outline.renderOrder = 2;
					outline.scale.setScalar(1.003);
					object.add(outline);
					outlines.push(outline);
				});
			}
		}

		return () => {
			for (const outline of outlines) {
				outline.parent?.remove(outline);
				outline.geometry.dispose();
			}
			material.dispose();
		};
	}, [viewer]);

	useEffect(() => {
		if (!viewer) return;
		const skinObject = viewer.playerObject.skin;
		skinObject.setInnerLayerVisible(visibleLayers.base);
		skinObject.setOuterLayerVisible(visibleLayers.outer);
		for (const [partName, part] of [
			["head", skinObject.head],
			["body", skinObject.body],
			["rightArm", skinObject.rightArm],
			["leftArm", skinObject.leftArm],
			["rightLeg", skinObject.rightLeg],
			["leftLeg", skinObject.leftLeg],
		]) {
			part.visible = visibleParts[partName];
		}
		skinObject.traverse((object) => {
			if (object.userData.isSkinOutline) {
				object.visible =
					outlinesEnabled &&
					visibleLayers[object.userData.skinLayer] &&
					visibleParts[object.userData.skinPart] &&
					(modelLayer === "all" || object.userData.skinLayer === modelLayer);
			}
		});
	}, [modelLayer, outlinesEnabled, viewer, visibleLayers, visibleParts]);

	function paintModelPixel(event) {
		const canvas = editorCanvasRef.current;
		const viewerInstance = viewerRef.current;
		if (!viewerInstance || !canvas || viewMode !== "3d") return false;
		const bounds = viewerInstance.canvas.getBoundingClientRect();
		if (!bounds.width || !bounds.height) return false;

		const pointer = new Vector2(
			((event.clientX - bounds.left) / bounds.width) * 2 - 1,
			-((event.clientY - bounds.top) / bounds.height) * 2 + 1,
		);
		const raycaster = raycasterRef.current;
		raycaster.setFromCamera(pointer, viewerInstance.camera);
		const hit = raycaster
			.intersectObject(viewerInstance.playerObject.skin, true)
			.find((intersection) => {
				const layer = intersection.object.userData.skinLayer;
				const part = intersection.object.userData.skinPart;
				return (
					intersection.uv &&
					visibleLayers[layer] &&
					visibleParts[part] &&
					(modelLayer === "all" || layer === modelLayer)
				);
			});
		if (!hit?.uv) return false;

		const x = Math.max(0, Math.min(63, Math.floor(hit.uv.x * 64)));
		const y = Math.max(0, Math.min(63, Math.floor((1 - hit.uv.y) * 64)));
		if (paintTool === "picker") {
			const [red, green, blue, alpha] = canvas.getContext("2d").getImageData(x, y, 1, 1).data;
			if (alpha > 0) {
				selectColor(`#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`);
			}
			event.preventDefault();
			return false;
		}

		for (const target of [canvas, viewerInstance.skinCanvas]) {
			const context = target.getContext("2d");
			if (!context) continue;
			if (paintTool === "eraser") {
				context.clearRect(x, y, 1, 1);
			} else {
				context.fillStyle = color;
				context.fillRect(x, y, 1, 1);
			}
		}
		const skinTexture = viewerInstance.playerObject.skin.map;
		if (skinTexture) skinTexture.needsUpdate = true;
		event.preventDefault();
		return true;
	}

	function handleModelPointerDown(event) {
		if (viewMode !== "3d" || modelTool === "rotate") return;
		beginHistoryEdit();
		if (!paintModelPixel(event)) {
			pendingEditRef.current = null;
			return;
		}
		event.stopPropagation();
		paintingRef.current = true;
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function handleModelPointerMove(event) {
		if (viewMode === "3d" && paintingRef.current) paintModelPixel(event);
	}

	function handleModelPointerUp() {
		if (viewMode !== "3d" || !paintingRef.current) return;
		paintingRef.current = false;
		commitHistoryEdit();
	}

	const hasTexture = Boolean(previewSkin?.skinUrl || previewSkin?.skinUrls?.some(Boolean));

	if (loading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 text-sm text-slate-500">
				Memuat workspace skin...
			</div>
		);
	}

	if (error || !skin || !previewSkin) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
				<div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6">
					<h1 className="text-lg font-semibold text-slate-900">Skin tidak dapat dibuka</h1>
					<p className="mt-2 text-sm text-slate-600">{error || "Data skin tidak tersedia."}</p>
					<Link to="/" className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-800">
						Kembali ke katalog
					</Link>
				</div>
			</div>
		);
	}

	const emptyViewport = (
		<div className="max-w-xs px-5 text-center">
			<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-xl text-slate-300">
				+
			</div>
			<h2 className="mt-4 text-sm font-semibold text-white">Mulai dari file skin PNG</h2>
			<p className="mt-1 text-xs leading-5 text-slate-400">
				Import skin 64 × 64 dari panel editor untuk melihat dan mengedit model 2D maupun 3D.
			</p>
		</div>
	);

	return (
		<div className={`flex min-h-screen flex-col bg-slate-100 text-slate-900 ${
			layoutVersion === "2"
				? "h-[100dvh] min-h-[560px] overflow-hidden"
				: "md:h-screen md:min-h-[640px] md:overflow-hidden"
		}`}>
			<header className="z-10 flex min-h-14 flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-3 py-2.5 sm:min-h-16 sm:px-6">
				<div className="flex min-w-0 items-center gap-3">
					<button
						type="button"
						onClick={returnToDetails}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 text-lg text-slate-600 transition hover:bg-slate-50"
						aria-label="Kembali ke detail skin"
					>
						←
					</button>
					<div className="min-w-0">
						<p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
							AlzSkinz / Editor
						</p>
						<h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
							{skin.username}
						</h1>
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					<div aria-label="Versi layout editor" className="inline-flex rounded-md border border-slate-300 p-0.5">
						{[
							{ id: "1", label: "V1" },
							{ id: "2", label: "V2" },
						].map((item) => (
							<button
								key={item.id}
								type="button"
								aria-label={`Tampilan ${item.id}`}
								aria-pressed={layoutVersion === item.id}
								title={`Tampilan ${item.id}`}
								onClick={() => setLayoutVersion(item.id)}
								className={`min-h-9 rounded px-2 text-[11px] font-semibold ${
									layoutVersion === item.id
										? "bg-slate-900 text-white"
										: "text-slate-600 hover:bg-slate-100"
								}`}
							>
								{item.label}
							</button>
						))}
					</div>
					{layoutVersion === "2" && (
						<button
							type="button"
							aria-label="Buka kontrol file skin"
							onClick={() => setFilePanelOpen(true)}
							className="min-h-10 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
						>
							File skin
						</button>
					)}
					<span className="hidden max-w-36 truncate text-xs text-slate-500 sm:inline">
						{editedTextureUrl ? "Perubahan siap diunduh" : hasTexture ? "Skin original" : "Import PNG untuk mulai"}
					</span>
					<button
						type="button"
						onClick={returnToDetails}
						className="min-h-10 rounded-md bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 sm:px-3.5 sm:text-sm"
					>
						{username ? "Selesai" : "Kembali ke katalog"}
					</button>
				</div>
			</header>

			<main className={layoutVersion === "2"
				? "relative flex min-h-0 flex-1 flex-col"
				: "flex flex-1 flex-col md:min-h-0 md:flex-row"}>
				<section className={layoutVersion === "2"
					? "relative flex min-h-0 min-w-0 flex-1 flex-col p-2 sm:p-3"
					: "flex min-w-0 flex-1 flex-col p-3 sm:p-4 md:min-h-0"}>
					<div className="mb-3 space-y-2">
						<div className="horizontal-filter-scroll flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
							<div className="inline-flex shrink-0 rounded-md border border-slate-300 bg-white p-1">
								{[
									{ id: "3d", label: "Perspektif 3D" },
									{ id: "2d", label: "2D Pixel" },
								].map((item) => (
									<button
										key={item.id}
										type="button"
										aria-pressed={viewMode === item.id}
										onClick={() => setViewMode(item.id)}
										className={`min-h-10 rounded px-3 py-1.5 text-xs font-semibold transition ${
											viewMode === item.id
												? "bg-slate-900 text-white"
												: "text-slate-600 hover:bg-slate-100"
										}`}
									>
										{item.label}
									</button>
								))}
							</div>
							{layoutVersion === "1" && (
								<div className="horizontal-filter-scroll inline-flex shrink-0 gap-1 overflow-x-auto rounded-md border border-slate-300 bg-white p-1">
									{EDITOR_TOOLS.map((item) => {
										const disabled = !hasTexture
											|| (item.id === "rotate" && viewMode === "2d")
											|| (item.id === "pan" && viewMode === "3d");
										return (
											<button
												key={item.id}
												type="button"
												aria-pressed={isToolActive(item.id)}
												disabled={disabled}
												onClick={() => selectTool(item.id)}
												className={`min-h-10 shrink-0 rounded px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
													isToolActive(item.id)
														? "bg-slate-900 text-white"
														: "text-slate-600 hover:bg-slate-100"
												}`}
											>
												{item.label}
											</button>
										);
									})}
								</div>
							)}
						</div>

						{(layoutVersion === "1" || viewMode === "3d") && (
							<div className="horizontal-filter-scroll flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
								{layoutVersion === "1" && (
									<>
										<button
											type="button"
											disabled={!historyAvailability.canUndo}
											onClick={undo}
											title="Undo: Ctrl/⌘+Z"
											className="min-h-10 shrink-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
										>
											Undo <kbd className="ml-1 hidden font-normal text-slate-400 sm:inline">Ctrl/⌘ Z</kbd>
										</button>
										<button
											type="button"
											disabled={!historyAvailability.canRedo}
											onClick={redo}
											title="Redo: Ctrl/⌘+Y atau Ctrl/⌘+Shift+Z"
											className="min-h-10 shrink-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
										>
											Redo <kbd className="ml-1 hidden font-normal text-slate-400 sm:inline">Ctrl/⌘ Y</kbd>
										</button>
									</>
								)}
							{viewMode === "3d" && (
								<>
									<button
										type="button"
										disabled={!hasTexture}
										onClick={() => setSettingsOpen(true)}
										className="min-h-10 shrink-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
									>
										Bagian &amp; layer
									</button>
									<button
										type="button"
										aria-pressed={outlinesEnabled}
										disabled={!hasTexture}
										onClick={() => setOutlinesEnabled((enabled) => !enabled)}
										className={`min-h-10 shrink-0 rounded-md border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
											outlinesEnabled
												? "border-blue-700 bg-blue-50 text-blue-800"
												: "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
										}`}
									>
										Outline {outlinesEnabled ? "aktif" : "mati"}
									</button>
									<button
										type="button"
										aria-pressed={autoRotate}
										disabled={!hasTexture}
										onClick={() => setAutoRotate((current) => !current)}
										className={`min-h-10 shrink-0 rounded-md border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
											autoRotate
												? "border-blue-700 bg-blue-50 text-blue-800"
												: "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
										}`}
									>
										Rotasi {autoRotate ? "aktif" : "mati"}
									</button>
								</>
							)}
						</div>
						)}
					</div>

					<div
						onPointerDown={handleModelPointerDown}
						onPointerMove={handleModelPointerMove}
						onPointerUp={handleModelPointerUp}
						onPointerCancel={handleModelPointerUp}
						className={`relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-700 p-3 sm:min-h-[400px] sm:p-4 lg:min-h-0 ${
							layoutVersion === "2" ? "bg-[#315a93]" : "bg-[#202833]"
						} ${
							viewMode === "2d" && twoDTool === "pan"
								? ""
								: viewMode === "3d" && modelTool === "rotate"
									? ""
									: "cursor-crosshair"
						}`}
						style={layoutVersion === "2" ? {
							backgroundImage: "linear-gradient(rgb(255 255 255 / 8%) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 8%) 1px, transparent 1px)",
							backgroundSize: "28px 28px",
						} : undefined}
					>
						<div className="pointer-events-none absolute left-4 top-4 z-10 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
							{viewMode === "3d"
								? `Viewport · ${modelLayer === "outer" ? "Layer 3D" : modelLayer === "base" ? "Skin asli" : "Semua layer"}`
								: "UV Texture · 64 × 64"}
						</div>

						{!hasTexture ? emptyViewport : viewMode === "3d" ? (
							<SkinViewer3D
								skinUrl={previewSkin.skinUrl}
								skinUrls={previewSkin.skinUrls}
								width={460}
								height={560}
								animation="none"
								autoRotate={autoRotate && modelTool === "rotate"}
								zoom={modelZoom}
								className={`mt-6 ${modelTool === "rotate" ? "" : "[&>canvas]:cursor-crosshair"}`}
								onViewerReady={handleViewerReady}
							/>
						) : (
							<SkinTextureViewport
								sourceCanvasRef={editorCanvasRef}
								textureUrl={editedTextureUrl}
								tool={twoDTool}
								color={color}
								onColorPick={selectColor}
								onEditStart={beginHistoryEdit}
								onEditComplete={commitHistoryEdit}
							/>
						)}

						{layoutVersion === "2" && hasTexture && (
							<>
								<div
									role="toolbar"
									aria-label="Alat kiri"
									onPointerDown={(event) => event.stopPropagation()}
									className="pointer-events-none absolute inset-y-3 left-2 z-20 flex flex-col items-center justify-center gap-2 sm:left-4 sm:gap-3"
								>
									<button
										type="button"
										aria-label="Kuas"
										aria-pressed={isToolActive("brush")}
										title="Kuas"
										onClick={() => selectTool("brush")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
											isToolActive("brush") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										✎
									</button>
									<button
										type="button"
										aria-label="Pipet warna"
										aria-pressed={isToolActive("picker")}
										title="Pipet warna"
										onClick={() => selectTool("picker")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
											isToolActive("picker") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										⌖
									</button>
									<label
										title="Pilih warna kuas"
										className="pointer-events-auto relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white shadow-md ring-1 ring-slate-300 sm:h-12 sm:w-12"
										style={{ backgroundColor: color }}
									>
										<span className="sr-only">Pilih warna kuas</span>
										<input
											type="color"
											value={color}
											onChange={(event) => selectColor(event.target.value)}
											aria-label="Pilih warna kuas"
											disabled={!hasTexture}
											className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
										/>
									</label>
									<button
										type="button"
										aria-label="Undo"
										title="Undo: Ctrl/⌘+Z"
										disabled={!historyAvailability.canUndo}
										onClick={undo}
										className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:w-12"
									>
										<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
											<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
										</svg>
									</button>
								</div>

								<div
									role="toolbar"
									aria-label="Alat kanan"
									onPointerDown={(event) => event.stopPropagation()}
									className="pointer-events-none absolute inset-y-3 right-2 z-20 flex flex-col items-center justify-center gap-2 sm:right-4 sm:gap-3"
								>
									<button
										type="button"
										aria-label="Penghapus"
										aria-pressed={isToolActive("eraser")}
										title="Penghapus"
										onClick={() => selectTool("eraser")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
											isToolActive("eraser") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										▱
									</button>
									<button
										type="button"
										aria-label={viewMode === "3d" ? "Putar model" : "Geser tekstur"}
										aria-pressed={viewMode === "3d" ? isToolActive("rotate") : isToolActive("pan")}
										title={viewMode === "3d" ? "Putar model" : "Geser tekstur"}
										onClick={() => selectTool(viewMode === "3d" ? "rotate" : "pan")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
											(viewMode === "3d" ? isToolActive("rotate") : isToolActive("pan"))
												? "border-blue-600 bg-blue-600 text-white"
												: "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										{viewMode === "3d" ? "↻" : "✥"}
									</button>
									{viewMode === "3d" && (
										<>
											<button
												type="button"
												aria-label="Perbesar model"
												title="Perbesar model"
												onClick={() => setModelZoom((value) => Math.min(1.6, value + 0.1))}
												className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-700 shadow-md transition hover:bg-slate-50 sm:h-12 sm:w-12"
											>
												+
											</button>
											<button
												type="button"
												aria-label="Perkecil model"
												title="Perkecil model"
												onClick={() => setModelZoom((value) => Math.max(0.4, value - 0.1))}
												className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-xl text-slate-700 shadow-md transition hover:bg-slate-50 sm:h-12 sm:w-12"
											>
												−
											</button>
										</>
									)}
									<button
										type="button"
										aria-label="Redo"
										title="Redo: Ctrl/⌘+Y"
										disabled={!historyAvailability.canRedo}
										onClick={redo}
										className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:w-12"
									>
										<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
											<path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
										</svg>
									</button>
								</div>
							</>
						)}

						<div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
							<span>{skin.model || "Classic"} model · Minecraft skin</span>
							<span>
								{viewMode === "3d"
									? modelTool === "rotate"
										? "Drag untuk memutar · Scroll untuk zoom"
										: "Klik atau seret model untuk mewarnai piksel"
									: twoDTool === "pan"
										? "Seret untuk menggeser · Scroll atau tombol untuk zoom"
										: "Tekstur 64 × 64 · Grid menunjukkan area piksel"}
							</span>
						</div>
					</div>
				</section>

				{layoutVersion === "2" && filePanelOpen && (
					<button
						type="button"
						aria-label="Tutup kontrol file skin"
						onClick={() => setFilePanelOpen(false)}
						className="fixed inset-0 z-40 cursor-default bg-slate-950/45"
					/>
				)}
				<aside
					aria-label="Kontrol file skin"
					className={layoutVersion === "2"
						? filePanelOpen
							? "fixed inset-x-3 bottom-3 top-16 z-50 overflow-y-auto rounded-xl border border-slate-200 bg-slate-100 p-3 shadow-2xl sm:left-auto sm:right-6 sm:w-[360px] sm:p-4"
							: "hidden"
						: "w-full shrink-0 border-t border-slate-200 bg-white p-3 sm:p-4 md:max-h-full md:w-[360px] md:overflow-y-auto md:border-l md:border-t-0"}
				>
					{layoutVersion === "2" && (
						<button
							type="button"
							onClick={() => setFilePanelOpen(false)}
							className="mb-2 min-h-10 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
						>
							Tutup
						</button>
					)}
					<SkinEditor
						skin={skin}
						initialTextureUrl={editedTextureUrl}
						onTextureChange={setEditedTextureUrl}
						onHistoryReset={resetHistory}
						onEditStart={beginHistoryEdit}
						onEditComplete={commitHistoryEdit}
						color={color}
						onColorChange={selectColor}
						tool={viewMode === "2d" ? twoDTool : paintTool}
						onCanvasReady={handleEditorCanvasReady}
						showPalette={layoutVersion === "1"}
					/>
					<div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
						<h2 className="text-xs font-semibold text-slate-800">Preview langsung</h2>
						<p className="mt-1 text-[11px] leading-5 text-slate-500">
							Perubahan tekstur akan diterapkan ke model 3D dan bisa diunduh sebagai PNG.
						</p>
					</div>
				</aside>
			</main>

			{settingsOpen && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 sm:p-6"
					onClick={(event) => {
						if (event.target === event.currentTarget) setSettingsOpen(false);
					}}
				>
					<section
						role="dialog"
						aria-modal="true"
						aria-labelledby="model-settings-title"
						className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
					>
						<header className="flex items-start justify-between gap-4">
							<div>
								<h2 id="model-settings-title" className="text-lg font-semibold text-slate-900">
									Pengaturan bagian &amp; layer
								</h2>
								<p className="mt-1 text-xs leading-5 text-slate-500">
									Pilih bagian yang terlihat dan layer yang boleh menerima edit.
								</p>
							</div>
							<button
								type="button"
								onClick={() => setSettingsOpen(false)}
								aria-label="Tutup pengaturan model"
								className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 text-lg text-slate-500 hover:bg-slate-50"
							>
								×
							</button>
						</header>

						<div className="mt-5 space-y-5">
							<section>
								<h3 className="text-sm font-semibold text-slate-800">Layer yang bisa diedit</h3>
								<div className="mt-2 grid gap-2 sm:grid-cols-3">
									{[
										{ id: "base", label: "Skin asli" },
										{ id: "outer", label: "Layer 3D" },
										{ id: "all", label: "Semua layer" },
									].map((item) => (
										<label
											key={item.id}
											className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium ${
												modelLayer === item.id
													? "border-blue-700 bg-blue-50 text-blue-900"
													: "border-slate-200 text-slate-700 hover:bg-slate-50"
											}`}
										>
											<input
												type="radio"
												name="editable-layer"
												value={item.id}
												checked={modelLayer === item.id}
												onChange={() => setModelLayer(item.id)}
												className="accent-blue-700"
											/>
											{item.label}
										</label>
									))}
								</div>
								<p className="mt-2 text-[11px] leading-5 text-slate-500">
									Di model 3D, kuas hanya mengedit target terpilih. Mode 2D tetap membuka seluruh tekstur.
								</p>
							</section>

							<section className="border-t border-slate-200 pt-4">
								<h3 className="text-sm font-semibold text-slate-800">Layer yang terlihat</h3>
								<div className="mt-2 flex flex-wrap gap-3">
									{[
										{ id: "base", label: "Skin asli" },
										{ id: "outer", label: "Layer 3D" },
									].map((item) => (
										<label key={item.id} className="flex items-center gap-2 text-xs text-slate-700">
											<input
												type="checkbox"
												checked={visibleLayers[item.id]}
												onChange={(event) =>
													setVisibleLayers((current) => ({
														...current,
														[item.id]: event.target.checked,
													}))
												}
												className="h-4 w-4 accent-blue-700"
											/>
											{item.label}
											{modelLayer !== "all" && modelLayer !== item.id && (
												<span className="text-[10px] text-slate-400">terkunci</span>
											)}
										</label>
									))}
								</div>
							</section>

							<section className="border-t border-slate-200 pt-4">
								<div className="flex items-center justify-between gap-3">
									<h3 className="text-sm font-semibold text-slate-800">Bagian model</h3>
									<button
										type="button"
										onClick={() =>
											setVisibleParts({
												head: true,
												body: true,
												rightArm: true,
												leftArm: true,
												rightLeg: true,
												leftLeg: true,
											})
										}
										className="min-h-10 rounded px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:text-blue-800"
									>
										Aktifkan semua
									</button>
								</div>
								<div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
									{[
										{ id: "head", label: "Kepala" },
										{ id: "body", label: "Badan" },
										{ id: "rightArm", label: "Lengan kanan" },
										{ id: "leftArm", label: "Lengan kiri" },
										{ id: "rightLeg", label: "Kaki kanan" },
										{ id: "leftLeg", label: "Kaki kiri" },
									].map((item) => (
										<label
											key={item.id}
											className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2.5 text-xs text-slate-700"
										>
											<input
												type="checkbox"
												checked={visibleParts[item.id]}
												onChange={(event) =>
													setVisibleParts((current) => ({
														...current,
														[item.id]: event.target.checked,
													}))
												}
												className="h-4 w-4 accent-blue-700"
											/>
											{item.label}
										</label>
									))}
								</div>
							</section>
						</div>

						<div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
							<button
								type="button"
								onClick={() => setSettingsOpen(false)}
								className="min-h-11 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
							>
								Selesai
							</button>
						</div>
					</section>
				</div>
			)}
		</div>
	);
}
