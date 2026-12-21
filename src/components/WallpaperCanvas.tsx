import { useEffect, useRef, useState } from "react";
import {
	CanvasTexture,
	MOUSE,
	Mesh,
	NearestFilter,
	PCFSoftShadowMap,
	Raycaster,
	SRGBColorSpace,
	TOUCH,
	Vector2,
	Vector3,
} from "three";
import { inferModelType, loadImage, loadSkinToCanvas } from "skinview-utils";
import { PlayerObject, SkinViewer } from "skinview3d";
import {
	CAMERA_PRESETS,
	type BackEquipmentMode,
	type CameraPresetId,
	type SkinModelPreference,
	type SkinPoseId,
	type TimeOfDayId,
	type WorldId,
} from "../wallpaper/DioramaPresets";
import {
	PLAYER_FEET_OFFSET,
	applyBackEquipment,
	applyEquippedWeapons,
	applyModelPreference,
	applySkinPose,
	disposeEquippedWeapons,
	getDetectedModel,
	type LimbRotationOffsets,
} from "../wallpaper/SkinRig";
import type { MainHandItemId, OffHandItemId } from "../wallpaper/weaponMesh";
import { createVoxelWorld, type VoxelWorld } from "../wallpaper/voxelWorld";

export interface PlayerPlacement {
	x: number;
	z: number;
	yOffset: number;
	yaw: number; // degrees
}

export interface PlayerSlotData {
	id: string;
	label: string;
	skinUrl: string;
	fileName: string;
	modelPreference: SkinModelPreference;
	detectedModel: "steve" | "alex" | null;
	pose: SkinPoseId;
	limbRotations: LimbRotationOffsets;
	mainHand: MainHandItemId;
	offHand: OffHandItemId;
	backEquipment: BackEquipmentMode;
	placement: PlayerPlacement;
}

export interface WorldMeta {
	defaultSpawn: { x: number; z: number; yaw: number };
	bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export type InteractionMode = "camera" | "pan" | "move";

export function nudgeCameraPan(viewer: SkinViewer | null, rightSteps: number, upSteps: number): void {
	if (!viewer) return;
	const camera = viewer.camera;
	const target = viewer.controls.target;
	const distance = camera.position.distanceTo(target);
	const step = Math.max(4, distance * 0.08);

	const right = new Vector3().setFromMatrixColumn(camera.matrix, 0).multiplyScalar(rightSteps * step);
	const up = new Vector3().setFromMatrixColumn(camera.matrix, 1).multiplyScalar(upSteps * step);
	const delta = right.add(up);

	camera.position.add(delta);
	target.add(delta);
	viewer.controls.update();
}

interface PlayerRuntimeEntry {
	player: PlayerObject;
	isPrimary: boolean;
	loadedUrl: string;
	skinTexture: CanvasTexture | null;
	autoModel: "steve" | "alex";
}

interface WallpaperCanvasProps {
	players: PlayerSlotData[];
	selectedPlayerId: string;
	world: WorldId;
	timeOfDay: TimeOfDayId;
	cameraPreset: CameraPresetId;
	interactionMode: InteractionMode;
	orbitFollowPlayer: boolean;
	onPlayerMove: (playerId: string, coords: { x: number; z: number }) => void;
	onWorldMeta: (meta: WorldMeta) => void;
	onViewerReady: (viewer: SkinViewer | null) => void;
	onSkinLoaded: (playerId: string) => void;
	onModelDetected: (playerId: string, model: "steve" | "alex") => void;
	onLoadError: (message: string) => void;
}

export default function WallpaperCanvas({
	players,
	selectedPlayerId,
	world,
	timeOfDay,
	cameraPreset,
	interactionMode,
	orbitFollowPlayer,
	onPlayerMove,
	onWorldMeta,
	onViewerReady,
	onSkinLoaded,
	onModelDetected,
	onLoadError,
}: WallpaperCanvasProps) {
	const wrapperRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const worldRef = useRef<VoxelWorld | null>(null);
	const runtimePlayersRef = useRef<Map<string, PlayerRuntimeEntry>>(new Map());
	const draggingPlayerRef = useRef(false);
	const raycasterRef = useRef(new Raycaster());
	const pointerRef = useRef(new Vector2());
	const [viewer, setViewer] = useState<SkinViewer | null>(null);

	useEffect(() => {
		const canvas = canvasRef.current;
		const wrapper = wrapperRef.current;
		if (!canvas || !wrapper) return undefined;

		const instance = new SkinViewer({
			canvas,
			width: 1280,
			height: 720,
			pixelRatio: "match-device",
			preserveDrawingBuffer: true,
		});
		const fxaaMaterial = instance.fxaaPass.material;
		fxaaMaterial.fragmentShader = fxaaMaterial.fragmentShader.replace(/-100\.0/g, "-16.0");
		fxaaMaterial.needsUpdate = true;
		instance.autoRotate = false;
		instance.animation = null;
		instance.globalLight.intensity = 0.28;
		instance.cameraLight.intensity = 0.24;
		instance.renderer.shadowMap.enabled = true;
		instance.renderer.shadowMap.type = PCFSoftShadowMap;
		instance.controls.enableDamping = true;
		instance.controls.dampingFactor = 0.08;
		instance.controls.enableRotate = true;
		instance.controls.enableZoom = true;
		instance.controls.enablePan = true;
		instance.controls.screenSpacePanning = true;
		instance.controls.panSpeed = 1.1;
		instance.controls.minDistance = 28;
		instance.controls.maxDistance = 420;
		instance.controls.minPolarAngle = 0.04;
		instance.controls.maxPolarAngle = Math.PI - 0.04;
		instance.playerObject.skin.visible = false;
		instance.playerObject.traverse((object) => {
			if (object instanceof Mesh) {
				object.castShadow = true;
				object.receiveShadow = true;
			}
		});

		const resize = () => {
			const rect = wrapper.getBoundingClientRect();
			const width = Math.min(1600, Math.floor(rect.width));
			const height = Math.min(1000, Math.floor(rect.height));
			if (width < 1 || height < 1) return;
			if (instance.width !== width || instance.height !== height) {
				instance.setSize(width, height);
				instance.controls.update();
			}
		};
		const observer = new ResizeObserver(resize);
		observer.observe(wrapper);
		window.addEventListener("resize", resize);
		resize();

		setViewer(instance);
		onViewerReady(instance);

		const runtimeMap = runtimePlayersRef.current;
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", resize);
			for (const entry of runtimeMap.values()) {
				disposeEquippedWeapons(entry.player);
				entry.skinTexture?.dispose();
				if (!entry.isPrimary) {
					instance.scene.remove(entry.player);
				}
			}
			runtimeMap.clear();
			onViewerReady(null);
			instance.dispose();
			setViewer(null);
		};
	}, [onViewerReady]);

	// Build & animate active diorama world
	useEffect(() => {
		if (!viewer) return undefined;

		const environment = createVoxelWorld(world);
		worldRef.current = environment;
		const previousFog = viewer.scene.fog;
		const previousBackground = viewer.background;
		viewer.scene.add(environment.group);
		viewer.scene.fog = environment.fog;
		const { background } = environment.setTimeOfDay(timeOfDay);
		viewer.background = background;
		onWorldMeta({
			defaultSpawn: environment.defaultSpawn,
			bounds: environment.bounds,
		});

		let rafId = 0;
		const start = performance.now();
		const tick = (now: number) => {
			environment.update((now - start) / 1000);
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(rafId);
			viewer.scene.remove(environment.group);
			viewer.scene.fog = previousFog;
			viewer.background = previousBackground;
			if (worldRef.current === environment) worldRef.current = null;
			environment.dispose();
		};
		// timeOfDay updates dynamically in its own effect without rebuilding geometry
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [viewer, world, onWorldMeta]);

	// Apply time of day dynamically
	useEffect(() => {
		if (!viewer || !worldRef.current) return;
		const { background } = worldRef.current.setTimeOfDay(timeOfDay);
		viewer.background = background;
	}, [timeOfDay, viewer, world]);

	// Synchronize 1..4 player slots (skins, poses, weapons, cape/elytra, positions)
	useEffect(() => {
		if (!viewer) return;
		let active = true;
		const runtimeMap = runtimePlayersRef.current;
		const activeIds = new Set(players.map((p) => p.id));

		// Remove deleted slots
		for (const [id, entry] of runtimeMap.entries()) {
			if (activeIds.has(id)) continue;
			disposeEquippedWeapons(entry.player);
			entry.skinTexture?.dispose();
			if (entry.isPrimary) {
				entry.player.skin.visible = false;
				entry.player.backEquipment = null;
			} else {
				viewer.scene.remove(entry.player);
			}
			runtimeMap.delete(id);
		}

		const env = worldRef.current;

		players.forEach((slot, index) => {
			let entry = runtimeMap.get(slot.id);
			if (!entry) {
				const isPrimary = index === 0 && !Array.from(runtimeMap.values()).some((e) => e.isPrimary);
				const playerObj = isPrimary ? viewer.playerObject : new PlayerObject();
				playerObj.skin.visible = false;
				playerObj.traverse((object) => {
					if (object instanceof Mesh) {
						object.castShadow = true;
						object.receiveShadow = true;
					}
				});
				if (!isPrimary) {
					viewer.scene.add(playerObj);
				}
				entry = {
					player: playerObj,
					isPrimary,
					loadedUrl: "",
					skinTexture: null,
					autoModel: "steve",
				};
				runtimeMap.set(slot.id, entry);
			}

			// Position & yaw
			const groundY = env ? env.getGroundY(slot.placement.x, slot.placement.z) : 0;
			const playerY = groundY + PLAYER_FEET_OFFSET + slot.placement.yOffset;
			entry.player.position.set(slot.placement.x, playerY, slot.placement.z);
			entry.player.rotation.y = (slot.placement.yaw * Math.PI) / 180;

			// Model preference, pose, weapons & cape/elytra
			if (slot.skinUrl) {
				applyModelPreference(entry.player, slot.modelPreference, entry.autoModel);
				applyBackEquipment(entry.player, slot.backEquipment);
				applyEquippedWeapons(entry.player, slot.mainHand, slot.offHand);
				applySkinPose(entry.player, slot.pose, slot.limbRotations);
			}

			// Load skin texture if URL changed
			if (slot.skinUrl && entry.loadedUrl !== slot.skinUrl) {
				const currentEntry = entry;
				currentEntry.loadedUrl = slot.skinUrl;
				currentEntry.player.skin.visible = false;

				loadImage(slot.skinUrl)
					.then((image) => {
						if (!active || currentEntry.loadedUrl !== slot.skinUrl) return;
						const canvas = document.createElement("canvas");
						loadSkinToCanvas(canvas, image);
						const tex = new CanvasTexture(canvas);
						tex.magFilter = NearestFilter;
						tex.minFilter = NearestFilter;
						tex.generateMipmaps = false;
						tex.colorSpace = SRGBColorSpace;
						tex.needsUpdate = true;

						currentEntry.skinTexture?.dispose();
						currentEntry.skinTexture = tex;
						currentEntry.player.skin.map = tex;
						const inferred = inferModelType(canvas);
						currentEntry.player.skin.modelType = inferred;
						currentEntry.autoModel = getDetectedModel(currentEntry.player);
						currentEntry.player.skin.setInnerLayerVisible(true);
						currentEntry.player.skin.setOuterLayerVisible(true);
						currentEntry.player.skin.visible = true;

						applyModelPreference(currentEntry.player, slot.modelPreference, currentEntry.autoModel);
						applyBackEquipment(currentEntry.player, slot.backEquipment);
						applyEquippedWeapons(currentEntry.player, slot.mainHand, slot.offHand);
						applySkinPose(currentEntry.player, slot.pose, slot.limbRotations);

						onModelDetected(slot.id, currentEntry.autoModel);
						onSkinLoaded(slot.id);
					})
					.catch(() => {
						if (active) {
							currentEntry.loadedUrl = "";
							onLoadError(`Skin ${slot.label} gagal dimuat. Pastikan PNG 64×64 atau 64×32.`);
						}
					});
			} else if (!slot.skinUrl) {
				entry.loadedUrl = "";
				entry.player.skin.visible = false;
				entry.player.backEquipment = null;
			}
		});

		return () => {
			active = false;
		};
	}, [onLoadError, onModelDetected, onSkinLoaded, players, viewer, world]);

	// Keep OrbitControls focused on the currently selected player in realtime
	const selectedSlot = players.find((p) => p.id === selectedPlayerId) ?? players[0];
	const selX = selectedSlot?.placement.x ?? 0;
	const selZ = selectedSlot?.placement.z ?? 0;
	const selYOffset = selectedSlot?.placement.yOffset ?? 0;

	useEffect(() => {
		if (!viewer || !orbitFollowPlayer || !selectedSlot) return;
		const env = worldRef.current;
		const groundY = env ? env.getGroundY(selX, selZ) : 0;
		const targetY = groundY + PLAYER_FEET_OFFSET + selYOffset + 4;

		const dx = selX - viewer.controls.target.x;
		const dy = targetY - viewer.controls.target.y;
		const dz = selZ - viewer.controls.target.z;
		viewer.controls.target.set(selX, targetY, selZ);
		viewer.camera.position.x += dx;
		viewer.camera.position.y += dy;
		viewer.camera.position.z += dz;
		viewer.controls.update();
	}, [orbitFollowPlayer, selX, selYOffset, selZ, selectedPlayerId, selectedSlot, viewer, world]);

	// Toggle OrbitControls (rotate vs free pan) vs click/drag character repositioning
	useEffect(() => {
		if (!viewer) return;
		if (interactionMode === "move") {
			viewer.controls.enabled = false;
			return;
		}
		viewer.controls.enabled = true;
		if (interactionMode === "pan") {
			viewer.controls.mouseButtons = {
				LEFT: MOUSE.PAN,
				MIDDLE: MOUSE.DOLLY,
				RIGHT: MOUSE.ROTATE,
			};
			viewer.controls.touches = {
				ONE: TOUCH.PAN,
				TWO: TOUCH.DOLLY_ROTATE,
			};
		} else {
			viewer.controls.mouseButtons = {
				LEFT: MOUSE.ROTATE,
				MIDDLE: MOUSE.DOLLY,
				RIGHT: MOUSE.PAN,
			};
			viewer.controls.touches = {
				ONE: TOUCH.ROTATE,
				TWO: TOUCH.DOLLY_PAN,
			};
		}
		viewer.controls.update();
	}, [interactionMode, viewer]);

	// Camera presets (center on selected player when orbitFollowPlayer is active, except wide diorama)
	useEffect(() => {
		if (!viewer) return;
		const preset = CAMERA_PRESETS[cameraPreset];
		if (orbitFollowPlayer && cameraPreset !== "wide" && selectedSlot) {
			const env = worldRef.current;
			const groundY = env ? env.getGroundY(selectedSlot.placement.x, selectedSlot.placement.z) : 0;
			const targetY = groundY + PLAYER_FEET_OFFSET + selectedSlot.placement.yOffset + 4;
			const offsetX = preset.position[0] - preset.target[0];
			const offsetY = preset.position[1] - preset.target[1];
			const offsetZ = preset.position[2] - preset.target[2];
			viewer.controls.target.set(selectedSlot.placement.x, targetY, selectedSlot.placement.z);
			viewer.camera.position.set(
				selectedSlot.placement.x + offsetX,
				targetY + offsetY,
				selectedSlot.placement.z + offsetZ,
			);
		} else {
			viewer.controls.target.set(...preset.target);
			viewer.camera.position.set(...preset.position);
		}
		viewer.controls.update();
		// Re-run only when cameraPreset, orbitFollowPlayer, or viewer changes
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [cameraPreset, orbitFollowPlayer, viewer]);

	const pickGroundPoint = (clientX: number, clientY: number) => {
		const canvas = canvasRef.current;
		const env = worldRef.current;
		if (!viewer || !canvas || !env) return;
		const rect = canvas.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;

		pointerRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
		pointerRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
		raycasterRef.current.setFromCamera(pointerRef.current, viewer.camera);

		const hits = raycasterRef.current.intersectObjects(env.groundTargets, false);
		if (hits.length === 0) return;
		const pt = hits[0].point;
		const clampedX = Math.max(env.bounds.minX, Math.min(env.bounds.maxX, pt.x));
		const clampedZ = Math.max(env.bounds.minZ, Math.min(env.bounds.maxZ, pt.z));
		onPlayerMove(selectedPlayerId, { x: Math.round(clampedX), z: Math.round(clampedZ) });
	};

	return (
		<div ref={wrapperRef} className="h-full w-full overflow-hidden">
			<canvas
				ref={canvasRef}
				onPointerDown={(event) => {
					if (interactionMode !== "move") return;
					draggingPlayerRef.current = true;
					event.currentTarget.setPointerCapture(event.pointerId);
					pickGroundPoint(event.clientX, event.clientY);
				}}
				onPointerMove={(event) => {
					if (interactionMode !== "move" || !draggingPlayerRef.current) return;
					pickGroundPoint(event.clientX, event.clientY);
				}}
				onPointerUp={(event) => {
					if (draggingPlayerRef.current) {
						draggingPlayerRef.current = false;
						if (event.currentTarget.hasPointerCapture(event.pointerId)) {
							event.currentTarget.releasePointerCapture(event.pointerId);
						}
					}
				}}
				onPointerCancel={() => {
					draggingPlayerRef.current = false;
				}}
				className={`block h-full w-full touch-none ${
					interactionMode === "move"
						? "cursor-crosshair"
						: interactionMode === "pan"
							? "cursor-move"
							: "cursor-grab active:cursor-grabbing"
				}`}
				aria-label="Pratinjau skin Minecraft 3D"
			/>
		</div>
	);
}
