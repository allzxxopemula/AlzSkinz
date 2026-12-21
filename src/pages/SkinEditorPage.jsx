import { EdgesGeometry, LineBasicMaterial, LineSegments, Raycaster, Vector2, Vector3 } from "three";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import SkinEditor from "../components/SkinEditor";
import SkinViewer3D from "../components/SkinViewer3D";
import SkinTextureViewport from "../components/SkinTextureViewport";
import { skinService } from "../service/service";

const MAX_UNDO_STEPS = 50;
const EDITOR_DRAFT_PREFIX = "alzskinz_editor_draft_v1:";

function getEditorDraftKey(identity) {
	const normalized = String(identity || "new").trim().toLowerCase();
	return `${EDITOR_DRAFT_PREFIX}${encodeURIComponent(normalized || "new")}`;
}

function readEditorDraft(identity) {
	let raw;
	try {
		raw = localStorage.getItem(getEditorDraftKey(identity));
	} catch {
		return {
			textureUrl: "",
			status: "Penyimpanan lokal tidak tersedia. Unduh PNG sebagai cadangan.",
		};
	}

	if (!raw) {
		return {
			textureUrl: "",
			status: "Draft akan tersimpan otomatis di browser ini setelah skin dimuat.",
		};
	}

	let draft;
	try {
		draft = JSON.parse(raw);
	} catch {
		return {
			textureUrl: "",
			status: "Draft lokal tidak dapat dibaca. Impor skin lagi atau unduh PNG sebagai cadangan.",
		};
	}

	if (
		draft?.version !== 1 ||
		typeof draft.textureUrl !== "string" ||
		!draft.textureUrl.startsWith("data:image/png")
	) {
		return {
			textureUrl: "",
			status: "Draft lokal tidak valid. Impor skin lagi atau unduh PNG sebagai cadangan.",
		};
	}

	return {
		textureUrl: draft.textureUrl,
		status: "Draft terakhir dipulihkan dari browser ini.",
	};
}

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

function SkinTextureLivePreview({ sourceCanvasRef, revision }) {
	const previewCanvasRef = useRef(null);

	useEffect(() => {
		const previewCanvas = previewCanvasRef.current;
		const sourceCanvas = sourceCanvasRef.current;
		const context = previewCanvas?.getContext("2d");
		if (!previewCanvas || !sourceCanvas || !context) return;

		context.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
		context.imageSmoothingEnabled = false;
		context.drawImage(sourceCanvas, 0, 0, previewCanvas.width, previewCanvas.height);
	}, [revision, sourceCanvasRef]);

	return (
		<div className="overflow-hidden rounded-lg border border-slate-200 bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%),linear-gradient(-45deg,#e2e8f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e2e8f0_75%),linear-gradient(-45deg,transparent_75%,#e2e8f0_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]">
			<canvas
				ref={previewCanvasRef}
				width={256}
				height={256}
				aria-label="Preview tekstur skin 2D realtime"
				className="block h-auto w-full [image-rendering:pixelated]"
			/>
		</div>
	);
}

export default function SkinEditorPage() {
	const { username } = useParams();
	const location = useLocation();
	const navigate = useNavigate();
	const draftIdentity = username || location.state?.skin?.username || "new";
	const [storedDraft] = useState(() => readEditorDraft(draftIdentity));
	const [draftStatus, setDraftStatus] = useState(storedDraft.status);
	const [skin, setSkin] = useState(() => location.state?.skin || (username ? null : createNewSkin()));
	const [editedTextureUrl, setEditedTextureUrl] = useState(
		() => location.state?.editedTextureUrl || storedDraft.textureUrl,
	);
	const [loading, setLoading] = useState(Boolean(username && !location.state?.skin));
	const [error, setError] = useState("");
	const [viewMode, setViewMode] = useState("3d");
	const [isCanvasFullscreen, setIsCanvasFullscreen] = useState(false);
	const [fullscreenError, setFullscreenError] = useState("");
	const [autoRotate, setAutoRotate] = useState(false);
	const [modelTool, setModelTool] = useState("rotate");
	const [modelZoom, setModelZoom] = useState(0.9);
	const [twoDTool, setTwoDTool] = useState("brush");
	const [modelLayer, setModelLayer] = useState("base");
	const [outlinesEnabled, setOutlinesEnabled] = useState(true);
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
	const [previewRevision, setPreviewRevision] = useState(0);
	const [blueprintElement, setBlueprintElement] = useState(null);
	const editorCanvasRef = useRef(null);
	const blueprintRef = useRef(null);
	const importInputRef = useRef(null);
	const viewerRef = useRef(null);
	const raycasterRef = useRef(new Raycaster());
	const paintingRef = useRef(false);
	const panningModelRef = useRef(null);
	const historyRef = useRef({ undo: [], redo: [], current: null });
	const pendingEditRef = useRef(null);
	const attachBlueprintRef = useCallback((element) => {
		blueprintRef.current = element;
		setBlueprintElement(element);
	}, []);
	const markPreviewChanged = useCallback(() => {
		setPreviewRevision((revision) => revision + 1);
	}, []);
	const saveEditedTexture = useCallback((textureUrl) => {
		setEditedTextureUrl(textureUrl);
		markPreviewChanged();
		if (!textureUrl) return;

		try {
			localStorage.setItem(
				getEditorDraftKey(draftIdentity),
				JSON.stringify({ version: 1, textureUrl, savedAt: Date.now() }),
			);
			setDraftStatus("Draft tersimpan otomatis di browser ini. Jangan hapus data browser sebelum mengunduh salinan PNG.");
		} catch {
			setDraftStatus("Draft gagal disimpan di browser ini. Unduh PNG sekarang sebagai cadangan.");
		}
	}, [draftIdentity, markPreviewChanged]);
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
		markPreviewChanged();
	}, [markPreviewChanged, updateHistoryAvailability]);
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
		saveEditedTexture(editorCanvasRef.current.toDataURL("image/png"));
	}, [saveEditedTexture, updateHistoryAvailability]);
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

		saveEditedTexture(editorCanvas.toDataURL("image/png"));
		return true;
	}, [saveEditedTexture]);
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
			if (viewMode === "3d") setModelTool("pan");
			else setTwoDTool("pan");
			return;
		}
		setPaintTool(tool);
		setModelTool(tool);
		setTwoDTool(tool);
	}

	function isToolActive(tool) {
		if (tool === "rotate") return viewMode === "3d" && modelTool === "rotate";
		if (tool === "pan") return viewMode === "3d" ? modelTool === "pan" : twoDTool === "pan";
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

	function exportTexture() {
		const canvas = editorCanvasRef.current;
		if (!canvas) return;
		const link = document.createElement("a");
		link.href = canvas.toDataURL("image/png");
		link.download = `${skin.username}-skin.png`;
		link.click();
	}

	useEffect(() => {
		if (!viewer) return;
		const rotateEnabled = viewMode === "3d" && modelTool === "rotate";
		viewer.controls.enabled = rotateEnabled;
		viewer.controls.enableRotate = rotateEnabled;
		viewer.controls.enableZoom = false;
		viewer.controls.enablePan = false;
		viewer.controls.update();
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
		skinObject.setInnerLayerVisible(true);
		skinObject.setOuterLayerVisible(modelLayer === "outer");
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
					visibleParts[object.userData.skinPart] &&
					(object.userData.skinLayer === "base" || modelLayer === "outer");
			}
		});
	}, [modelLayer, outlinesEnabled, viewer, visibleParts]);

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
					visibleParts[part] &&
					layer === modelLayer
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
		markPreviewChanged();
		event.preventDefault();
		return true;
	}

	function panModel(event) {
		const viewerInstance = viewerRef.current;
		const gesture = panningModelRef.current;
		if (!viewerInstance || !gesture) return;

		const deltaX = event.clientX - gesture.x;
		const deltaY = event.clientY - gesture.y;
		gesture.x = event.clientX;
		gesture.y = event.clientY;

		const camera = viewerInstance.camera;
		const controls = viewerInstance.controls;
		const bounds = viewerInstance.canvas.getBoundingClientRect();
		if (!bounds.height || !camera.isPerspectiveCamera) return;
		const distance = camera.position.distanceTo(controls.target);
		const unitsPerPixel = (2 * distance * Math.tan((camera.fov * Math.PI) / 360)) / bounds.height;
		camera.updateMatrixWorld(true);
		const translation = new Vector3()
			.setFromMatrixColumn(camera.matrixWorld, 0)
			.multiplyScalar(-deltaX * unitsPerPixel)
			.add(
				new Vector3()
					.setFromMatrixColumn(camera.matrixWorld, 1)
					.multiplyScalar(deltaY * unitsPerPixel),
			);
		camera.position.add(translation);
		controls.target.add(translation);
		controls.update();
	}

	function resetModelView() {
		const viewerInstance = viewerRef.current;
		setModelZoom(0.9);
		setAutoRotate(false);
		if (!viewerInstance) return;

		viewerInstance.controls.target.set(0, 0, 0);
		viewerInstance.zoom = 0.9;
		viewerInstance.resetCameraPose();
		viewerInstance.controls.update();
	}

	const toggleCanvasFullscreen = useCallback(async () => {
		const blueprint = blueprintRef.current;
		if (!blueprint) return;
		setFullscreenError("");
		try {
			if (document.fullscreenElement === blueprint) {
				await document.exitFullscreen();
			} else {
				await blueprint.requestFullscreen();
			}
		} catch {
			setFullscreenError("Mode layar penuh tidak tersedia di browser ini.");
		}
	}, []);

	useEffect(() => {
		function syncFullscreenState() {
			setIsCanvasFullscreen(document.fullscreenElement === blueprintRef.current);
		}
		document.addEventListener("fullscreenchange", syncFullscreenState);
		return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
	}, []);

	function handleModelPointerDown(event) {
		if (viewMode !== "3d" || modelTool === "rotate") return;
		if (modelTool === "pan") {
			event.preventDefault();
			event.stopPropagation();
			panningModelRef.current = { x: event.clientX, y: event.clientY };
			event.currentTarget.setPointerCapture(event.pointerId);
			return;
		}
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
		if (viewMode !== "3d") return;
		if (modelTool === "pan" && panningModelRef.current) {
			panModel(event);
			return;
		}
		if (paintingRef.current && paintTool !== "block") paintModelPixel(event);
	}

	function handleModelPointerUp() {
		if (panningModelRef.current) {
			panningModelRef.current = null;
			return;
		}
		if (viewMode !== "3d" || !paintingRef.current) return;
		paintingRef.current = false;
		commitHistoryEdit();
	}

	const hasTexture = Boolean(previewSkin?.skinUrl || previewSkin?.skinUrls?.some(Boolean));
	const settingsPortalTarget = isCanvasFullscreen ? blueprintElement : document.body;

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
		<div className="flex h-[100dvh] min-h-[560px] flex-col overflow-hidden bg-slate-100 text-slate-900">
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

			<main className="relative flex min-h-0 flex-1 flex-col">
				<p
					role="status"
					aria-live="polite"
					className={`mx-2 mt-2 rounded-md border px-3 py-2 text-[11px] leading-4 sm:mx-3 ${
						draftStatus.includes("gagal") || draftStatus.includes("tidak")
							? "border-amber-200 bg-amber-50 text-amber-800"
							: "border-emerald-200 bg-emerald-50 text-emerald-800"
					}`}
				>
					{draftStatus}
				</p>
				<section className="relative flex min-h-0 min-w-0 flex-1 gap-3 p-2 sm:p-3">
					<div
						ref={attachBlueprintRef}
						className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${
							isCanvasFullscreen ? "h-[100dvh] w-screen bg-[#315a93]" : ""
						}`}
					>
					<div
						onPointerDown={handleModelPointerDown}
						onPointerMove={handleModelPointerMove}
						onPointerUp={handleModelPointerUp}
						onPointerCancel={handleModelPointerUp}
						className={`relative flex min-h-[300px] flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-[#315a93] p-2 sm:min-h-[360px] sm:p-4 lg:min-h-0 ${
							isCanvasFullscreen ? "min-h-0" : ""
						} ${
							(viewMode === "2d" && twoDTool === "pan") || (viewMode === "3d" && modelTool === "pan")
								? "cursor-grab active:cursor-grabbing"
								: viewMode === "3d" && modelTool === "rotate"
									? ""
									: "cursor-crosshair"
						}`}
						style={{
							backgroundImage: "linear-gradient(rgb(255 255 255 / 8%) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 8%) 1px, transparent 1px)",
							backgroundSize: "28px 28px",
						}}
					>
						<div
							onPointerDown={(event) => event.stopPropagation()}
							className="pointer-events-none absolute inset-x-2 top-2 z-30 flex flex-col gap-1 sm:inset-x-3 sm:top-3"
						>
							<div className="flex items-center justify-between gap-1">
								<div aria-label="Mode editor" className="pointer-events-auto flex items-center gap-1">
									{[
										{ id: "3d", label: "Perspektif 3D" },
										{ id: "2d", label: "2D Pixel" },
									].map((item) => (
										<button
											key={item.id}
											type="button"
											aria-label={item.label}
											title={item.label}
											aria-pressed={viewMode === item.id}
											onClick={() => setViewMode(item.id)}
											className={`flex h-10 w-10 items-center justify-center rounded-full border text-[10px] font-bold shadow-sm transition sm:h-11 sm:w-11 ${
												viewMode === item.id ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
											}`}
										>
											{item.id.toUpperCase()}
										</button>
									))}
								</div>
								<div className="pointer-events-auto flex items-center gap-1">
									<button
										type="button"
										aria-label="Import PNG"
										title="Import PNG"
										onClick={() => importInputRef.current?.click()}
										className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:h-11 sm:w-11"
									>
										↑
									</button>
									<button
										type="button"
										aria-label="Unduh PNG"
										title="Unduh PNG"
										onClick={exportTexture}
										disabled={!hasTexture}
										className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-700 bg-blue-700 text-lg font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11"
									>
										↓
									</button>
									<button
										type="button"
										aria-label={isCanvasFullscreen ? "Keluar layar penuh" : "Layar penuh kanvas"}
										title={isCanvasFullscreen ? "Keluar layar penuh" : "Layar penuh kanvas"}
										aria-pressed={isCanvasFullscreen}
										onClick={toggleCanvasFullscreen}
										className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition sm:h-11 sm:w-11 ${
											isCanvasFullscreen ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										{isCanvasFullscreen ? "⤢" : "⛶"}
									</button>
								</div>
							</div>
							{viewMode === "3d" && (
								<div className="pointer-events-auto flex items-center gap-1">
									<button
										type="button"
										aria-label="Bagian tubuh"
										title="Bagian tubuh"
										disabled={!hasTexture}
										onClick={() => setSettingsOpen(true)}
										className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11"
									>
										♙
									</button>
									<button
										type="button"
										aria-label={`Outline ${outlinesEnabled ? "aktif" : "mati"}`}
										title={`Outline ${outlinesEnabled ? "aktif" : "mati"}`}
										aria-pressed={outlinesEnabled}
										disabled={!hasTexture}
										onClick={() => setOutlinesEnabled((enabled) => !enabled)}
										className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11 ${
											outlinesEnabled ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
										}`}
									>
										◇
									</button>
									<button
										type="button"
										aria-label={`Layer 3D ${modelLayer === "outer" ? "aktif" : "mati"}`}
										title={`Layer 3D ${modelLayer === "outer" ? "aktif" : "mati"}`}
										aria-pressed={modelLayer === "outer"}
										disabled={!hasTexture}
										onClick={() => setModelLayer((layer) => layer === "outer" ? "base" : "outer")}
										className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11 ${
											modelLayer === "outer" ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
										}`}
									>
										▧
									</button>
									<button
										type="button"
										aria-label={`Rotasi otomatis ${autoRotate ? "aktif" : "mati"}`}
										title={`Rotasi otomatis ${autoRotate ? "aktif" : "mati"}`}
										aria-pressed={autoRotate}
										disabled={!hasTexture}
										onClick={() => setAutoRotate((current) => !current)}
										className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11 ${
											autoRotate ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
										}`}
									>
										↻
									</button>
								</div>
							)}
						</div>
						{fullscreenError && (
							<p role="alert" className="absolute right-3 top-24 z-30 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
								{fullscreenError}
							</p>
						)}

						<div className="absolute inset-x-0 bottom-7 top-24 flex items-center justify-center overflow-hidden sm:top-16">
							<div className="pointer-events-none absolute left-4 top-2 z-10 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
								{viewMode === "3d"
									? modelLayer === "outer" ? "Layer 3D aktif · Skin asli terkunci" : "Skin asli aktif"
									: "UV Texture · 64 × 64"}
							</div>

						{!hasTexture ? emptyViewport : viewMode === "3d" ? (
							<SkinViewer3D
								skinUrl={previewSkin.skinUrl}
								skinUrls={previewSkin.skinUrls}
								width={720}
								height={880}
								fitContainer
								animation="none"
								autoRotate={autoRotate && modelTool === "rotate"}
								zoom={modelZoom}
								className={
									modelTool === "pan"
										? "[&>canvas]:cursor-grab [&>canvas]:active:cursor-grabbing"
										: modelTool === "rotate"
											? ""
											: "[&>canvas]:cursor-crosshair"
								}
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
								onPixelsChange={markPreviewChanged}
							/>
						)}
						</div>

						{hasTexture && (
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
										aria-label="Block satu piksel"
										aria-pressed={isToolActive("block")}
										title="Block satu piksel"
										onClick={() => selectTool("block")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-base font-bold shadow-md transition sm:h-12 sm:w-12 ${
											isToolActive("block") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										▪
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
									className="pointer-events-none absolute inset-y-3 right-2 z-20 flex flex-col items-center justify-center gap-1 sm:right-4 sm:gap-3"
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
									{viewMode === "3d" && (
										<button
											type="button"
											aria-label="Putar model"
											aria-pressed={isToolActive("rotate")}
											title="Putar model dengan seret"
											onClick={() => selectTool("rotate")}
											className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
												isToolActive("rotate") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
											}`}
										>
											↻
										</button>
									)}
									<button
										type="button"
										aria-label={viewMode === "3d" ? "Geser karakter" : "Geser tekstur"}
										aria-pressed={isToolActive("pan")}
										title={viewMode === "3d" ? "Geser karakter" : "Geser tekstur"}
										onClick={() => selectTool("pan")}
										className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-md transition sm:h-12 sm:w-12 ${
											isToolActive("pan") ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
										}`}
									>
										✥
									</button>
									{viewMode === "3d" && (
										<>
											<button
												type="button"
												aria-label="Reset view"
												title="Kembalikan tampilan ke tengah"
												onClick={resetModelView}
												className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-lg text-slate-700 shadow-md transition hover:bg-slate-50 sm:h-12 sm:w-12"
											>
												<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
													<path d="M4.5 8A8 8 0 1 1 4 13M4.5 4.5V8H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
												</svg>
											</button>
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
										? "Seret untuk memutar · Gunakan tombol +/− untuk zoom"
										: modelTool === "pan"
											? "Seret untuk menggeser karakter"
											: paintTool === "block"
												? "Ketuk satu kali untuk mengisi satu piksel"
												: "Klik atau seret model untuk mewarnai piksel"
									: twoDTool === "pan"
										? "Seret untuk menggeser · Scroll atau tombol untuk zoom"
										: "Tekstur 64 × 64 · Grid menunjukkan area piksel"}
							</span>
						</div>
					</div>
					</div>
					<aside className={`hidden w-64 shrink-0 flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 xl:w-72 ${
						isCanvasFullscreen ? "hidden" : "lg:flex"
					}`}>
						<div className="border-b border-slate-200 pb-2">
							<h2 className="text-sm font-semibold text-slate-900">Preview 2D</h2>
							<p className="mt-1 text-[11px] text-slate-500">Tekstur skin · 64 × 64 px</p>
						</div>
						<div className="flex flex-1 items-start justify-center overflow-y-auto pt-2">
							{hasTexture ? (
								<SkinTextureLivePreview
									sourceCanvasRef={editorCanvasRef}
									revision={previewRevision}
								/>
							) : (
								<p className="py-8 text-center text-xs text-slate-500">Import skin untuk melihat preview.</p>
							)}
						</div>
						{hasTexture && (
							<p className="border-t border-slate-200 pt-2 text-[10px] leading-4 text-slate-500">
								Preview berubah langsung saat tekstur diedit.
							</p>
						)}
					</aside>
				</section>

				<SkinEditor
					skin={skin}
					initialTextureUrl={editedTextureUrl}
					onTextureChange={saveEditedTexture}
					onHistoryReset={resetHistory}
					onEditStart={beginHistoryEdit}
					onEditComplete={commitHistoryEdit}
					color={color}
					onColorChange={selectColor}
					tool={viewMode === "2d" ? twoDTool : paintTool}
					onCanvasReady={handleEditorCanvasReady}
					importInputRef={importInputRef}
					showPalette={false}
					toolbarOnly
				/>
			</main>

			{settingsOpen && settingsPortalTarget && createPortal(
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
									Pilih bagian karakter
								</h2>
								<p className="mt-1 text-xs leading-5 text-slate-500">
									Bagian merah tersembunyi dari preview dan tidak bisa diedit.
								</p>
							</div>
							<button
								type="button"
								onClick={() => setSettingsOpen(false)}
								aria-label="Tutup pengaturan model"
								className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-lg text-slate-500 hover:bg-slate-50"
							>
								×
							</button>
						</header>

						<div className="mt-5">
							<div className="flex items-center justify-between gap-3">
								<div>
									<h3 className="text-sm font-semibold text-slate-800">Bagian model</h3>
									<p className="mt-1 text-[11px] text-slate-500">Ketuk bagian untuk menyembunyikan atau menampilkannya.</p>
								</div>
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
									className="min-h-10 shrink-0 rounded-full px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:text-blue-800"
								>
									Aktifkan semua
								</button>
							</div>

							<div
								role="group"
								aria-label="Pilih bagian karakter"
								className="mx-auto mt-5 grid w-fit grid-cols-[1.4rem_1.4rem_1.4rem_1.4rem] grid-rows-[2.8rem_4.2rem_4.2rem] gap-0"
							>
								{[
									{ id: "head", label: "Kepala", className: "col-start-2 col-span-2 row-start-1" },
									{ id: "leftArm", label: "Lengan kiri", className: "col-start-1 row-start-2" },
									{ id: "body", label: "Badan", className: "col-start-2 col-span-2 row-start-2" },
									{ id: "rightArm", label: "Lengan kanan", className: "col-start-4 row-start-2" },
									{ id: "leftLeg", label: "Kaki kiri", className: "col-start-2 row-start-3" },
									{ id: "rightLeg", label: "Kaki kanan", className: "col-start-3 row-start-3" },
								].map((part) => {
									const hidden = !visibleParts[part.id];
									return (
										<button
											key={part.id}
											type="button"
											aria-label={`${hidden ? "Tampilkan" : "Sembunyikan"} ${part.label}`}
											aria-pressed={hidden}
											title={`${hidden ? "Tampilkan" : "Sembunyikan"} ${part.label}`}
											onClick={() =>
												setVisibleParts((current) => ({ ...current, [part.id]: !current[part.id] }))
											}
											className={`${part.className} rounded-none border-2 border-slate-800 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition-colors ${
												hidden ? "bg-red-600 hover:bg-red-500" : "bg-slate-500 hover:bg-slate-400"
											}`}
										/>
									);
								})}
							</div>

							<div className="mt-4 flex flex-wrap justify-center gap-4 text-[11px] text-slate-600">
								<span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-slate-500" />Tampil</span>
								<span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-red-600" />Nonaktif</span>
							</div>
						</div>

						<div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
							<button
								type="button"
								onClick={() => setSettingsOpen(false)}
								className="min-h-11 rounded-full bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
							>
								Selesai
							</button>
						</div>
					</section>
				</div>,
				settingsPortalTarget,
			)}
		</div>
	);
}
