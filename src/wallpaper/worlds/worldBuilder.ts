import {
	AmbientLight,
	BackSide,
	BoxGeometry,
	ClampToEdgeWrapping,
	Color,
	DirectionalLight,
	DoubleSide,
	Euler,
	Float32BufferAttribute,
	FogExp2,
	Group,
	HemisphereLight,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	NearestFilter,
	Object3D,
	OctahedronGeometry,
	PlaneGeometry,
	PointLight,
	Quaternion,
	ShaderMaterial,
	SphereGeometry,
	SRGBColorSpace,
	Texture,
	TextureLoader,
	Vector3,
	type BufferGeometry,
	type Material,
} from "three";
import { WORLD_PRESETS, type TimeOfDayId, type WorldId } from "../DioramaPresets";
import type {
	BlockTextureName,
	BlockType,
	CrossProp,
	CrossPropType,
	EndCrystalSpec,
	Voxel,
	VoxelWorld,
	WorldLayout,
} from "./worldTypes";

export const BLOCK_SIZE = 16;
export const HALF_BLOCK = BLOCK_SIZE / 2;
export const BASE_Y = -10;
const AO_SHADES = [0.54, 0.7, 0.86, 1];
const TEXTURE_BASE_URL = `${import.meta.env.BASE_URL}textures/block/`;

interface MaterialVariant {
	texture: BlockTextureName;
	tint?: string;
	alphaTest?: number;
	transparent?: boolean;
	opacity?: number;
	doubleSided?: boolean;
	emissive?: string;
	emissiveIntensity?: number;
	roughness?: number;
	depthWrite?: boolean;
	metalness?: number;
}

const BLOCK_FACE_MAP: Record<BlockType, { top: string; side: string; bottom: string }> = {
	grass: { top: "grass_top", side: "grass_block_side", bottom: "dirt" },
	dirt: { top: "dirt", side: "dirt", bottom: "dirt" },
	coarse_dirt: { top: "coarse_dirt", side: "coarse_dirt", bottom: "coarse_dirt" },
	path: { top: "dirt_path_top", side: "dirt_path_side", bottom: "dirt" },
	stone: { top: "stone", side: "stone", bottom: "stone" },
	cobblestone: { top: "cobblestone", side: "cobblestone", bottom: "cobblestone" },
	mossy_cobblestone: { top: "mossy_cobblestone", side: "mossy_cobblestone", bottom: "mossy_cobblestone" },
	stone_bricks: { top: "stone_bricks", side: "stone_bricks", bottom: "stone_bricks" },
	mossy_stone_bricks: { top: "mossy_stone_bricks", side: "mossy_stone_bricks", bottom: "mossy_stone_bricks" },
	cracked_stone_bricks: { top: "cracked_stone_bricks", side: "cracked_stone_bricks", bottom: "cracked_stone_bricks" },
	chiseled_stone_bricks: { top: "chiseled_stone_bricks", side: "chiseled_stone_bricks", bottom: "chiseled_stone_bricks" },
	polished_andesite: { top: "polished_andesite", side: "polished_andesite", bottom: "polished_andesite" },
	sand: { top: "sand", side: "sand", bottom: "sand" },
	oak_planks: { top: "oak_planks", side: "oak_planks", bottom: "oak_planks" },
	oak_log: { top: "oak_log_top", side: "oak_log", bottom: "oak_log_top" },
	oak_leaves: { top: "oak_leaves_tinted", side: "oak_leaves_tinted", bottom: "oak_leaves_tinted" },
	spruce_planks: { top: "spruce_planks", side: "spruce_planks", bottom: "spruce_planks" },
	spruce_log: { top: "spruce_log_top", side: "spruce_log", bottom: "spruce_log_top" },
	spruce_leaves: { top: "spruce_leaves_tinted", side: "spruce_leaves_tinted", bottom: "spruce_leaves_tinted" },
	birch_log: { top: "birch_log_top", side: "birch_log", bottom: "birch_log_top" },
	birch_planks: { top: "birch_planks", side: "birch_planks", bottom: "birch_planks" },
	birch_leaves: { top: "birch_leaves_tinted", side: "birch_leaves_tinted", bottom: "birch_leaves_tinted" },
	stripped_oak_log: { top: "oak_log_top", side: "stripped_oak_log", bottom: "oak_log_top" },
	stripped_spruce_log: { top: "spruce_log_top", side: "stripped_spruce_log", bottom: "spruce_log_top" },
	hay_block: { top: "hay_block_top", side: "hay_block_side", bottom: "hay_block_top" },
	bricks: { top: "bricks", side: "bricks", bottom: "bricks" },
	glass: { top: "glass", side: "glass", bottom: "glass" },
	white_wool: { top: "white_wool", side: "white_wool", bottom: "white_wool" },
	red_wool: { top: "red_wool", side: "red_wool", bottom: "red_wool" },
	blue_wool: { top: "blue_wool", side: "blue_wool", bottom: "blue_wool" },
	yellow_wool: { top: "yellow_wool", side: "yellow_wool", bottom: "yellow_wool" },
	light_blue_wool: { top: "light_blue_wool", side: "light_blue_wool", bottom: "light_blue_wool" },
	terracotta: { top: "terracotta", side: "terracotta", bottom: "terracotta" },
	white_terracotta: { top: "white_terracotta", side: "white_terracotta", bottom: "white_terracotta" },
	yellow_terracotta: { top: "yellow_terracotta", side: "yellow_terracotta", bottom: "yellow_terracotta" },
	orange_terracotta: { top: "orange_terracotta", side: "orange_terracotta", bottom: "orange_terracotta" },
	emerald_block: { top: "emerald_block", side: "emerald_block", bottom: "emerald_block" },
	gold_block: { top: "gold_block", side: "gold_block", bottom: "gold_block" },
	farmland: { top: "farmland", side: "dirt", bottom: "dirt" },
	water: { top: "water", side: "water", bottom: "water" },
	oak_fence: { top: "oak_planks", side: "oak_planks", bottom: "oak_planks" },
	netherrack: { top: "netherrack", side: "netherrack", bottom: "netherrack" },
	nether_bricks: { top: "nether_bricks", side: "nether_bricks", bottom: "nether_bricks" },
	red_nether_bricks: { top: "red_nether_bricks", side: "red_nether_bricks", bottom: "red_nether_bricks" },
	soul_sand: { top: "soul_sand", side: "soul_sand", bottom: "soul_sand" },
	soul_soil: { top: "soul_soil", side: "soul_soil", bottom: "soul_soil" },
	glowstone: { top: "glowstone", side: "glowstone", bottom: "glowstone" },
	basalt: { top: "basalt_top", side: "basalt_side", bottom: "basalt_top" },
	blackstone: { top: "blackstone", side: "blackstone", bottom: "blackstone" },
	magma: { top: "magma", side: "magma", bottom: "magma" },
	quartz: { top: "quartz_block_side", side: "quartz_block_side", bottom: "quartz_block_side" },
	crimson_nylium: { top: "crimson_nylium", side: "crimson_nylium_side", bottom: "netherrack" },
	shroomlight: { top: "shroomlight", side: "shroomlight", bottom: "shroomlight" },
	end_stone: { top: "end_stone", side: "end_stone", bottom: "end_stone" },
	end_stone_bricks: { top: "end_stone_bricks", side: "end_stone_bricks", bottom: "end_stone_bricks" },
	obsidian: { top: "obsidian", side: "obsidian", bottom: "obsidian" },
	purpur_block: { top: "purpur_block", side: "purpur_block", bottom: "purpur_block" },
	purpur_pillar: { top: "purpur_pillar_top", side: "purpur_pillar", bottom: "purpur_pillar_top" },
	crying_obsidian: { top: "crying_obsidian", side: "crying_obsidian", bottom: "crying_obsidian" },
	chorus_plant: { top: "chorus_plant", side: "chorus_plant", bottom: "chorus_plant" },
};

const MATERIAL_VARIANTS: Record<string, MaterialVariant> = {
	grass_top: { texture: "grass_block_top", tint: "#9ad655" },
	grass_block_side: { texture: "grass_block_side" },
	dirt: { texture: "dirt" },
	coarse_dirt: { texture: "coarse_dirt" },
	dirt_path_top: { texture: "dirt_path_top" },
	dirt_path_side: { texture: "dirt_path_side", alphaTest: 0.5 },
	stone: { texture: "stone" },
	cobblestone: { texture: "cobblestone" },
	mossy_cobblestone: { texture: "mossy_cobblestone" },
	stone_bricks: { texture: "stone_bricks" },
	mossy_stone_bricks: { texture: "mossy_stone_bricks" },
	cracked_stone_bricks: { texture: "cracked_stone_bricks" },
	chiseled_stone_bricks: { texture: "chiseled_stone_bricks" },
	polished_andesite: { texture: "polished_andesite", roughness: 0.85 },
	sand: { texture: "sand" },
	oak_planks: { texture: "oak_planks" },
	oak_log: { texture: "oak_log" },
	oak_log_top: { texture: "oak_log_top" },
	oak_leaves_tinted: { texture: "oak_leaves", tint: "#72c42d", alphaTest: 0.5, doubleSided: true },
	spruce_planks: { texture: "spruce_planks" },
	spruce_log: { texture: "spruce_log" },
	spruce_log_top: { texture: "spruce_log_top" },
	spruce_leaves_tinted: { texture: "oak_leaves", tint: "#4a7d39", alphaTest: 0.5, doubleSided: true },
	birch_log: { texture: "birch_log" },
	birch_log_top: { texture: "birch_log_top" },
	birch_planks: { texture: "birch_planks" },
	birch_leaves_tinted: { texture: "oak_leaves", tint: "#84d04e", alphaTest: 0.5, doubleSided: true },
	stripped_oak_log: { texture: "stripped_oak_log" },
	stripped_spruce_log: { texture: "stripped_spruce_log" },
	hay_block_side: { texture: "hay_block_side" },
	hay_block_top: { texture: "hay_block_top" },
	bricks: { texture: "bricks" },
	glass: { texture: "glass", alphaTest: 0.5, doubleSided: true, roughness: 0.25 },
	white_wool: { texture: "white_wool" },
	red_wool: { texture: "red_wool" },
	blue_wool: { texture: "blue_wool" },
	yellow_wool: { texture: "yellow_wool" },
	light_blue_wool: { texture: "light_blue_wool" },
	terracotta: { texture: "terracotta" },
	white_terracotta: { texture: "white_terracotta" },
	yellow_terracotta: { texture: "yellow_terracotta" },
	orange_terracotta: { texture: "orange_terracotta" },
	emerald_block: { texture: "emerald_block", roughness: 0.35, metalness: 0.2 },
	gold_block: { texture: "gold_block", roughness: 0.32, metalness: 0.45 },
	farmland: { texture: "farmland" },
	water: {
		texture: "water_still",
		tint: "#3b82f6",
		transparent: true,
		opacity: 0.72,
		doubleSided: true,
		roughness: 0.14,
		depthWrite: false,
	},
	netherrack: { texture: "netherrack" },
	nether_bricks: { texture: "nether_bricks" },
	red_nether_bricks: { texture: "red_nether_bricks" },
	soul_sand: { texture: "soul_sand" },
	soul_soil: { texture: "soul_soil" },
	glowstone: { texture: "glowstone", emissive: "#f5b84b", emissiveIntensity: 0.6 },
	basalt_side: { texture: "basalt_side" },
	basalt_top: { texture: "basalt_top" },
	blackstone: { texture: "blackstone" },
	magma: { texture: "magma", emissive: "#eb6524", emissiveIntensity: 0.7, roughness: 0.7 },
	quartz_block_side: { texture: "quartz_block_side" },
	crimson_nylium: { texture: "crimson_nylium" },
	crimson_nylium_side: { texture: "crimson_nylium_side" },
	shroomlight: { texture: "shroomlight", emissive: "#ffa442", emissiveIntensity: 0.65 },
	end_stone: { texture: "end_stone" },
	end_stone_bricks: { texture: "end_stone_bricks" },
	obsidian: { texture: "obsidian", roughness: 0.55 },
	purpur_block: { texture: "purpur_block" },
	purpur_pillar: { texture: "purpur_pillar" },
	purpur_pillar_top: { texture: "purpur_pillar_top" },
	crying_obsidian: { texture: "crying_obsidian", emissive: "#8b5cf6", emissiveIntensity: 0.4, roughness: 0.5 },
	chorus_plant: { texture: "chorus_plant" },
};

const NON_OCCLUDING_TYPES = new Set<BlockType>([
	"oak_leaves",
	"spruce_leaves",
	"birch_leaves",
	"glass",
	"water",
	"oak_fence",
	"path",
	"farmland",
]);

const NON_WALKABLE_TYPES = new Set<BlockType>([
	"oak_leaves",
	"spruce_leaves",
	"birch_leaves",
	"glass",
	"water",
	"oak_fence",
]);

interface FaceDefinition {
	normal: readonly [number, number, number];
	right: readonly [number, number, number];
	up: readonly [number, number, number];
	rotation: readonly [number, number, number];
	tileFace: "top" | "side" | "bottom";
}

const FACES: readonly FaceDefinition[] = [
	{ normal: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], rotation: [0, 0, 0], tileFace: "side" },
	{ normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0], rotation: [0, Math.PI, 0], tileFace: "side" },
	{ normal: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0], rotation: [0, Math.PI / 2, 0], tileFace: "side" },
	{ normal: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0], rotation: [0, -Math.PI / 2, 0], tileFace: "side" },
	{ normal: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1], rotation: [-Math.PI / 2, 0, 0], tileFace: "top" },
	{ normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1], rotation: [Math.PI / 2, 0, 0], tileFace: "bottom" },
];

export function voxelKey(x: number, y: number, z: number): string {
	return `${x},${y},${z}`;
}

export function gridToWorld(x: number, y: number, z: number): Vector3 {
	return new Vector3(x * BLOCK_SIZE, y * BLOCK_SIZE + BASE_Y, z * BLOCK_SIZE);
}

export function blockTopY(gridY: number, type?: BlockType): number {
	const offset = type === "farmland" || type === "path" ? -1 : type === "water" ? -2.4 : 0;
	return gridY * BLOCK_SIZE + BASE_Y + HALF_BLOCK + offset;
}

export function createVoxelCollector() {
	const blocks: Voxel[] = [];
	const props: CrossProp[] = [];
	const blockIndex = new Map<string, number>();

	const addBlock = (x: number, y: number, z: number, type: BlockType): void => {
		const ix = Math.round(x);
		const iy = Math.round(y);
		const iz = Math.round(z);
		const key = voxelKey(ix, iy, iz);
		const existing = blockIndex.get(key);
		if (existing === undefined) {
			blockIndex.set(key, blocks.length);
			blocks.push({ x: ix, y: iy, z: iz, type });
		} else {
			blocks[existing] = { x: ix, y: iy, z: iz, type };
		}
	};

	const removeBlock = (x: number, y: number, z: number): void => {
		const key = voxelKey(Math.round(x), Math.round(y), Math.round(z));
		const existing = blockIndex.get(key);
		if (existing === undefined) return;
		const last = blocks.pop();
		blockIndex.delete(key);
		if (last && existing < blocks.length) {
			blocks[existing] = last;
			blockIndex.set(voxelKey(last.x, last.y, last.z), existing);
		}
	};

	const getBlock = (x: number, y: number, z: number): BlockType | undefined => {
		const index = blockIndex.get(voxelKey(Math.round(x), Math.round(y), Math.round(z)));
		return index === undefined ? undefined : blocks[index].type;
	};

	const addProp = (x: number, y: number, z: number, type: CrossPropType, hanging = false): void => {
		props.push({ x: Math.round(x), y: Math.round(y), z: Math.round(z), type, hanging });
	};

	return { blocks, props, addBlock, removeBlock, getBlock, addProp };
}

interface TextureStore {
	get(name: BlockTextureName, cropFirstFrame?: boolean): Texture;
	dispose(): void;
}

function createTextureStore(): TextureStore {
	const loader = new TextureLoader();
	const cache = new Map<string, Texture>();
	let disposed = false;

	return {
		get(name: BlockTextureName, cropFirstFrame = true): Texture {
			const cacheKey = `${name}:${cropFirstFrame ? 1 : 0}`;
			const existing = cache.get(cacheKey);
			if (existing) return existing;

			const texture = loader.load(`${TEXTURE_BASE_URL}${name}.png`, (loaded) => {
				if (disposed) {
					loaded.dispose();
					return;
				}
				if (cropFirstFrame) {
					const image = loaded.image as { width: number; height: number } | undefined;
					if (image && image.height > image.width && image.width > 0) {
						const frames = Math.floor(image.height / image.width);
						if (frames > 1) {
							loaded.repeat.set(1, 1 / frames);
							loaded.offset.set(0, (frames - 1) / frames);
						}
					}
				}
				loaded.magFilter = NearestFilter;
				loaded.minFilter = NearestFilter;
				loaded.generateMipmaps = false;
				loaded.needsUpdate = true;
			});

			texture.colorSpace = SRGBColorSpace;
			texture.magFilter = NearestFilter;
			texture.minFilter = NearestFilter;
			texture.generateMipmaps = false;
			texture.wrapS = ClampToEdgeWrapping;
			texture.wrapT = ClampToEdgeWrapping;
			cache.set(cacheKey, texture);
			return texture;
		},
		dispose() {
			disposed = true;
			for (const texture of cache.values()) texture.dispose();
			cache.clear();
		},
	};
}

/**
 * Remap BoxGeometry face UVs to exact pixel regions inside a sprite sheet (top-left origin).
 * Face indices in Three.js BoxGeometry: 0=+X, 1=-X, 2=+Y, 3=-Y, 4=+Z, 5=-Z (4 verts each).
 */
function applyBoxSpriteUVs(
	geometry: BoxGeometry,
	sheetW: number,
	sheetH: number,
	sideRect: readonly [number, number, number, number],
	topRect: readonly [number, number, number, number],
	bottomRect: readonly [number, number, number, number] = topRect,
): void {
	const uv = geometry.getAttribute("uv");
	const faceRects = [sideRect, sideRect, topRect, bottomRect, sideRect, sideRect];
	for (let face = 0; face < 6; face += 1) {
		const [x0, y0, x1, y1] = faceRects[face];
		const uMin = x0 / sheetW;
		const uMax = x1 / sheetW;
		const vMin = 1 - y1 / sheetH;
		const vMax = 1 - y0 / sheetH;
		for (let v = 0; v < 4; v += 1) {
			const idx = face * 4 + v;
			uv.setXY(
				idx,
				uMin + uv.getX(idx) * (uMax - uMin),
				vMin + uv.getY(idx) * (vMax - vMin),
			);
		}
	}
	uv.needsUpdate = true;
}

function applyPlaneSpriteUVs(
	geometry: PlaneGeometry,
	sheetW: number,
	sheetH: number,
	rect: readonly [number, number, number, number],
): void {
	const [x0, y0, x1, y1] = rect;
	const uMin = x0 / sheetW;
	const uMax = x1 / sheetW;
	const vMin = 1 - y1 / sheetH;
	const vMax = 1 - y0 / sheetH;
	const uv = geometry.getAttribute("uv");
	for (let i = 0; i < uv.count; i += 1) {
		uv.setXY(i, uMin + uv.getX(i) * (uMax - uMin), vMin + uv.getY(i) * (vMax - vMin));
	}
	uv.needsUpdate = true;
}

/**
 * Build authentic Minecraft 3D lantern meshes mapped to vanilla lantern.png (16x48 sprite sheet):
 * - Body 6x7x6 (side: [0,2,6,9], top/bottom: [0,9,6,15])
 * - Cap  4x2x4 (side: [1,0,5,2], top/bottom: [1,10,5,14])
 * - Hanging chain / top loop ([11,1,14,5] / [11,6,14,8])
 */
function addLanternInstances(group: Group, placed: CrossProp[], textures: TextureStore): void {
	const fullTex = textures.get("lantern", false);
	const bodyMat = new MeshStandardMaterial({
		map: fullTex,
		emissive: new Color("#ffae33"),
		emissiveIntensity: 0.36,
		roughness: 0.55,
		metalness: 0.25,
	});
	const ironMat = new MeshStandardMaterial({
		map: fullTex,
		roughness: 0.55,
		metalness: 0.45,
	});
	const chainMat = new MeshStandardMaterial({
		map: fullTex,
		alphaTest: 0.5,
		side: DoubleSide,
		roughness: 0.5,
		metalness: 0.45,
	});

	const bodyGeo = new BoxGeometry(6, 7, 6);
	applyBoxSpriteUVs(bodyGeo, 16, 48, [0, 2, 6, 9], [0, 9, 6, 15]);
	const capGeo = new BoxGeometry(4, 2, 4);
	applyBoxSpriteUVs(capGeo, 16, 48, [1, 0, 5, 2], [1, 10, 5, 14]);
	const loopGeo = new PlaneGeometry(3, 2);
	applyPlaneSpriteUVs(loopGeo, 16, 48, [11, 6, 14, 8]);
	const chainGeo = new PlaneGeometry(3, 5);
	applyPlaneSpriteUVs(chainGeo, 16, 48, [11, 1, 14, 5]);

	const bodyMesh = new InstancedMesh(bodyGeo, bodyMat, placed.length);
	const capMesh = new InstancedMesh(capGeo, ironMat, placed.length);
	bodyMesh.name = "voxel-lantern-body";
	capMesh.name = "voxel-lantern-cap";

	const standing = placed.filter((p) => !p.hanging);
	const hanging = placed.filter((p) => p.hanging);

	const mat = new Matrix4();
	const pos = new Vector3();
	const quat = new Quaternion();
	const scale = new Vector3(1, 1, 1);

	placed.forEach((prop, i) => {
		const c = gridToWorld(prop.x, prop.y, prop.z);
		const bodyCenterY = prop.hanging ? c.y - 3.5 : c.y - 4.5;
		pos.set(c.x, bodyCenterY, c.z);
		quat.identity();
		mat.compose(pos, quat, scale);
		bodyMesh.setMatrixAt(i, mat);

		pos.set(c.x, bodyCenterY + 4.5, c.z);
		mat.compose(pos, quat, scale);
		capMesh.setMatrixAt(i, mat);
	});
	bodyMesh.instanceMatrix.needsUpdate = true;
	capMesh.instanceMatrix.needsUpdate = true;
	bodyMesh.castShadow = true;
	capMesh.castShadow = true;
	group.add(bodyMesh, capMesh);

	if (standing.length > 0) {
		const loopMesh = new InstancedMesh(loopGeo, chainMat, standing.length * 2);
		loopMesh.name = "voxel-lantern-loops";
		standing.forEach((prop, idx) => {
			const c = gridToWorld(prop.x, prop.y, prop.z);
			const y = c.y + 2;
			[Math.PI / 4, -Math.PI / 4].forEach((rot, rIdx) => {
				pos.set(c.x, y, c.z);
				quat.setFromEuler(new Euler(0, rot, 0));
				mat.compose(pos, quat, scale);
				loopMesh.setMatrixAt(idx * 2 + rIdx, mat);
			});
		});
		loopMesh.instanceMatrix.needsUpdate = true;
		group.add(loopMesh);
	}

	if (hanging.length > 0) {
		const chainMesh = new InstancedMesh(chainGeo, chainMat, hanging.length * 2);
		chainMesh.name = "voxel-lantern-chains";
		hanging.forEach((prop, idx) => {
			const c = gridToWorld(prop.x, prop.y, prop.z);
			const y = c.y + 4.5;
			[Math.PI / 4, -Math.PI / 4].forEach((rot, rIdx) => {
				pos.set(c.x, y, c.z);
				quat.setFromEuler(new Euler(0, rot, 0));
				mat.compose(pos, quat, scale);
				chainMesh.setMatrixAt(idx * 2 + rIdx, mat);
			});
		});
		chainMesh.instanceMatrix.needsUpdate = true;
		group.add(chainMesh);
	}
}

function createSkyDome(world: WorldId): Mesh {
	const preset = WORLD_PRESETS[world];
	const material = new ShaderMaterial({
		depthWrite: false,
		depthTest: false,
		side: BackSide,
		uniforms: {
			topColor: { value: new Color(preset.skyTop) },
			horizonColor: { value: new Color(preset.skyHorizon) },
			bottomColor: { value: new Color(preset.skyBottom) },
		},
		vertexShader: `
			varying vec3 vDirection;
			void main() {
				vec4 worldPosition = modelMatrix * vec4(position, 1.0);
				vDirection = normalize(worldPosition.xyz - cameraPosition);
				gl_Position = projectionMatrix * viewMatrix * worldPosition;
				gl_Position.z = gl_Position.w;
			}
		`,
		fragmentShader: `
			uniform vec3 topColor;
			uniform vec3 horizonColor;
			uniform vec3 bottomColor;
			varying vec3 vDirection;
			void main() {
				float height = normalize(vDirection).y;
				vec3 color = height >= 0.0
					? mix(horizonColor, topColor, smoothstep(0.0, 0.78, height))
					: mix(horizonColor, bottomColor, smoothstep(-0.7, 0.0, -height));
				gl_FragColor = vec4(color, 1.0);
			}
		`,
	});
	const sky = new Mesh(new SphereGeometry(1300, 32, 16), material);
	sky.name = "dimension-gradient-sky";
	sky.frustumCulled = false;
	sky.renderOrder = -100;
	return sky;
}

function getAoPattern(block: Voxel, face: FaceDefinition, occupied: Set<string>): number[] {
	const levels: number[] = [];
	for (const [uSign, vSign] of [[-1, 1], [-1, -1], [1, 1], [1, -1]] as const) {
		const [nx, ny, nz] = face.normal;
		const [ux, uy, uz] = face.right;
		const [vx, vy, vz] = face.up;
		const sideU = occupied.has(voxelKey(block.x + nx + ux * uSign, block.y + ny + uy * uSign, block.z + nz + uz * uSign));
		const sideV = occupied.has(voxelKey(block.x + nx + vx * vSign, block.y + ny + vy * vSign, block.z + nz + vz * vSign));
		const corner = occupied.has(voxelKey(
			block.x + nx + ux * uSign + vx * vSign,
			block.y + ny + uy * uSign + vy * vSign,
			block.z + nz + uz * uSign + vz * vSign,
		));
		levels.push(sideU && sideV ? 0 : 3 - Number(sideU) - Number(sideV) - Number(corner));
	}
	return levels;
}

function createFaceGeometry(aoPattern: readonly number[]): PlaneGeometry {
	const geometry = new PlaneGeometry(BLOCK_SIZE, BLOCK_SIZE);
	const uv = geometry.getAttribute("uv");
	const colors: number[] = [];
	for (let index = 0; index < uv.count; index += 1) {
		const u = uv.getX(index);
		const v = uv.getY(index);
		const corner = u < 0.5 ? (v < 0.5 ? 1 : 0) : (v < 0.5 ? 3 : 2);
		const shade = AO_SHADES[aoPattern[corner]];
		colors.push(shade, shade, shade);
	}
	geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
	return geometry;
}

function buildEndCrystalGroup(spec: EndCrystalSpec): { root: Group; core: Mesh; frame: Mesh } {
	const root = new Group();
	root.name = "end-crystal";
	const pos = gridToWorld(spec.x, spec.y, spec.z);
	root.position.set(pos.x, pos.y + HALF_BLOCK + 12, pos.z);

	const core = new Mesh(
		new OctahedronGeometry(4.2, 0),
		new MeshStandardMaterial({
			color: "#f5b8ff",
			emissive: "#d946ef",
			emissiveIntensity: 1.2,
			roughness: 0.15,
		}),
	);
	const frame = new Mesh(
		new BoxGeometry(9.5, 9.5, 9.5),
		new MeshBasicMaterial({
			color: "#faf0ff",
			wireframe: true,
			transparent: true,
			opacity: 0.78,
		}),
	);
	root.add(core, frame);
	return { root, core, frame };
}

export function buildVoxelWorldFromLayout(layout: WorldLayout): VoxelWorld {
	const textures = createTextureStore();
	const group = new Group();
	group.name = `diorama-${layout.id}`;
	const groundTargets: Object3D[] = [];

	const blocks = layout.blocks;
	const solidBlocks = blocks.filter((b) => b.type !== "oak_fence");
	const fenceBlocks = blocks.filter((b) => b.type === "oak_fence");

	const occupied = new Set(
		solidBlocks
			.filter((b) => b.type !== "water")
			.map((block) => voxelKey(block.x, block.y, block.z)),
	);
	const opaque = new Set(
		solidBlocks
			.filter((block) => !NON_OCCLUDING_TYPES.has(block.type))
			.map((block) => voxelKey(block.x, block.y, block.z)),
	);
	const blockTypeByKey = new Map(blocks.map((block) => [voxelKey(block.x, block.y, block.z), block.type]));

	const columnTopMap = new Map<string, number>();
	for (const block of blocks) {
		if (NON_WALKABLE_TYPES.has(block.type)) continue;
		const key = `${block.x},${block.z}`;
		const top = blockTopY(block.y, block.type);
		const prev = columnTopMap.get(key);
		if (prev === undefined || top > prev) columnTopMap.set(key, top);
	}

	const getGroundY = (worldX: number, worldZ: number): number => {
		const gx = Math.round(worldX / BLOCK_SIZE);
		const gz = Math.round(worldZ / BLOCK_SIZE);
		const exact = columnTopMap.get(`${gx},${gz}`);
		if (exact !== undefined) return exact;
		let best: number | undefined;
		let bestDist = Infinity;
		for (let dx = -3; dx <= 3; dx += 1) {
			for (let dz = -3; dz <= 3; dz += 1) {
				const found = columnTopMap.get(`${gx + dx},${gz + dz}`);
				if (found === undefined) continue;
				const d = dx * dx + dz * dz;
				if (d < bestDist) {
					bestDist = d;
					best = found;
				}
			}
		}
		return best ?? BASE_Y + HALF_BLOCK;
	};

	const batches = new Map<
		string,
		{ variantKey: string; ao: number[]; isTopSolid: boolean; matrices: Matrix4[] }
	>();
	const matrix = new Matrix4();
	const position = new Vector3();
	const quaternion = new Quaternion();
	const scale = new Vector3(1, 1, 1);

	for (const block of solidBlocks) {
		const isWater = block.type === "water";
		for (const face of FACES) {
			const [nx, ny, nz] = face.normal;
			const neighborKey = voxelKey(block.x + nx, block.y + ny, block.z + nz);
			const neighborType = blockTypeByKey.get(neighborKey);

			if (isWater) {
				if (ny < 0) continue;
				if (neighborType === "water") continue;
				if (ny === 0 && neighborType && !NON_OCCLUDING_TYPES.has(neighborType)) continue;
			} else {
				if (opaque.has(neighborKey)) continue;
				if (block.type === "glass" && neighborType === "glass") continue;
				if (
					ny === 0 &&
					(block.type === "path" || block.type === "farmland") &&
					(neighborType === "path" || neighborType === "farmland")
				) {
					continue;
				}
			}

			const variantKey = BLOCK_FACE_MAP[block.type][face.tileFace];
			const ao = isWater ? [3, 3, 3, 3] : getAoPattern(block, face, occupied);
			const isTopSolid = ny === 1 && !NON_WALKABLE_TYPES.has(block.type);
			const batchKey = `${variantKey}:${ao.join("")}:${isTopSolid ? 1 : 0}`;
			let batch = batches.get(batchKey);
			if (!batch) {
				batch = { variantKey, ao, isTopSolid, matrices: [] };
				batches.set(batchKey, batch);
			}

			const center = gridToWorld(block.x, block.y, block.z);
			let yOffset = 0;
			if (block.type === "water" && ny === 1) yOffset = -2.4;
			else if ((block.type === "farmland" || block.type === "path") && ny === 1) yOffset = -1;

			position.set(
				center.x + nx * (HALF_BLOCK + 0.002),
				center.y + ny * (HALF_BLOCK + 0.002) + yOffset,
				center.z + nz * (HALF_BLOCK + 0.002),
			);
			quaternion.setFromEuler(new Euler(...face.rotation));
			matrix.compose(position, quaternion, scale);
			batch.matrices.push(matrix.clone());
		}
	}

	const sharedMaterials = new Map<string, MeshStandardMaterial>();
	const getOrCreateMaterial = (variantKey: string): MeshStandardMaterial => {
		const existing = sharedMaterials.get(variantKey);
		if (existing) return existing;
		const spec = MATERIAL_VARIANTS[variantKey];
		const mat = new MeshStandardMaterial({
			map: textures.get(spec.texture),
			color: new Color(spec.tint ?? "#ffffff"),
			vertexColors: true,
			alphaTest: spec.alphaTest ?? 0,
			transparent: spec.transparent ?? false,
			opacity: spec.opacity ?? 1,
			depthWrite: spec.depthWrite ?? true,
			side: spec.doubleSided ? DoubleSide : undefined,
			roughness: spec.roughness ?? 1,
			metalness: spec.metalness ?? 0,
			emissive: spec.emissive ? new Color(spec.emissive) : new Color("#000000"),
			emissiveIntensity: spec.emissiveIntensity ?? 0,
		});
		sharedMaterials.set(variantKey, mat);
		return mat;
	};

	for (const batch of batches.values()) {
		const material = getOrCreateMaterial(batch.variantKey);
		const geometry = createFaceGeometry(batch.ao);
		const mesh = new InstancedMesh(geometry, material, batch.matrices.length);
		mesh.name = `voxel-faces-${batch.variantKey}`;
		batch.matrices.forEach((instance, index) => mesh.setMatrixAt(index, instance));
		mesh.instanceMatrix.needsUpdate = true;
		const isWater = batch.variantKey === "water";
		mesh.castShadow = !isWater;
		mesh.receiveShadow = true;
		if (isWater) mesh.renderOrder = 2;
		group.add(mesh);
		if (batch.isTopSolid) groundTargets.push(mesh);
	}

	if (fenceBlocks.length > 0) {
		const fenceMat = new MeshStandardMaterial({
			map: textures.get("oak_planks"),
			roughness: 1,
		});
		const postGeo = new BoxGeometry(4, BLOCK_SIZE, 4);
		const postMesh = new InstancedMesh(postGeo, fenceMat, fenceBlocks.length);
		postMesh.name = "voxel-fence-posts";
		postMesh.castShadow = true;
		postMesh.receiveShadow = true;

		const railMatrices: Matrix4[] = [];
		const railGeo = new BoxGeometry(BLOCK_SIZE * 0.5, 2.2, 2.0);
		fenceBlocks.forEach((fence, idx) => {
			const c = gridToWorld(fence.x, fence.y, fence.z);
			matrix.compose(c, quaternion.identity(), scale);
			postMesh.setMatrixAt(idx, matrix);

			const dirs: readonly [number, number, number][] = [
				[1, 0, 0],
				[-1, 0, 0],
				[0, 0, 1],
				[0, 0, -1],
			];
			for (const [dx, , dz] of dirs) {
				const neighbor = blockTypeByKey.get(voxelKey(fence.x + dx, fence.y, fence.z + dz));
				if (neighbor && (neighbor === "oak_fence" || !NON_OCCLUDING_TYPES.has(neighbor))) {
					for (const ry of [-1.5, 4.2]) {
						position.set(c.x + dx * 4, c.y + ry, c.z + dz * 4);
						quaternion.setFromEuler(new Euler(0, dx !== 0 ? 0 : Math.PI / 2, 0));
						matrix.compose(position, quaternion, scale);
						railMatrices.push(matrix.clone());
					}
				}
			}
		});
		postMesh.instanceMatrix.needsUpdate = true;
		group.add(postMesh);

		if (railMatrices.length > 0) {
			const railMesh = new InstancedMesh(railGeo, fenceMat, railMatrices.length);
			railMesh.name = "voxel-fence-rails";
			railMatrices.forEach((m, i) => railMesh.setMatrixAt(i, m));
			railMesh.instanceMatrix.needsUpdate = true;
			railMesh.castShadow = true;
			railMesh.receiveShadow = true;
			group.add(railMesh);
		}
	}

	const placedLanterns = layout.props.filter((p) => p.type === "lantern");
	if (placedLanterns.length > 0) {
		addLanternInstances(group, placedLanterns, textures);
	}

	const propTypes: CrossPropType[] = [
		"poppy",
		"dandelion",
		"cornflower",
		"oxeye_daisy",
		"allium",
		"azure_bluet",
		"wheat_stage7",
		"torch",
		"end_rod",
	];
	for (const pType of propTypes) {
		const placed = layout.props.filter((p) => p.type === pType);
		if (placed.length === 0) continue;

		if (pType === "end_rod") {
			const rodMat = new MeshStandardMaterial({
				color: "#f5efff",
				emissive: "#e9d5ff",
				emissiveIntensity: 0.95,
				roughness: 0.25,
			});
			const rodGeo = new BoxGeometry(2.6, 15, 2.6);
			const mesh = new InstancedMesh(rodGeo, rodMat, placed.length);
			mesh.name = "voxel-props-end_rod";
			placed.forEach((prop, i) => {
				const c = gridToWorld(prop.x, prop.y, prop.z);
				position.set(c.x, c.y, c.z);
				quaternion.identity();
				matrix.compose(position, quaternion, scale);
				mesh.setMatrixAt(i, matrix);
			});
			mesh.instanceMatrix.needsUpdate = true;
			group.add(mesh);
			continue;
		}

		const isTorch = pType === "torch";
		const isWheat = pType === "wheat_stage7";
		const planeGeo = new PlaneGeometry(isTorch ? 14 : BLOCK_SIZE, isTorch ? 15 : BLOCK_SIZE);
		const mat = new MeshStandardMaterial({
			map: textures.get(pType),
			alphaTest: 0.5,
			side: DoubleSide,
			roughness: 1,
			emissive: isTorch ? new Color("#ffae33") : new Color("#000000"),
			emissiveIntensity: isTorch ? 0.55 : 0,
		});
		const crossed = placed.flatMap((prop) =>
			[Math.PI / 4, -Math.PI / 4].map((rot) => ({ prop, rot })),
		);
		const mesh = new InstancedMesh(planeGeo, mat, crossed.length);
		mesh.name = `voxel-props-${pType}`;
		crossed.forEach(({ prop, rot }, index) => {
			const c = gridToWorld(prop.x, prop.y, prop.z);
			const yAdj = isWheat ? -1.4 : isTorch ? -0.5 : 0;
			position.set(c.x, c.y + yAdj, c.z);
			quaternion.setFromEuler(new Euler(0, rot, 0));
			matrix.compose(position, quaternion, scale);
			mesh.setMatrixAt(index, matrix);
		});
		mesh.instanceMatrix.needsUpdate = true;
		mesh.castShadow = !isTorch;
		mesh.receiveShadow = true;
		group.add(mesh);
	}

	const crystals = layout.endCrystals.map((spec) => {
		const crystal = buildEndCrystalGroup(spec);
		group.add(crystal.root);
		return { ...crystal, baseY: crystal.root.position.y };
	});

	const preset = WORLD_PRESETS[layout.id];
	const hemisphere = new HemisphereLight(
		preset.hemisphereSky,
		preset.hemisphereGround,
		preset.hemisphereIntensity,
	);
	hemisphere.name = "voxel-hemisphere-fill";
	group.add(hemisphere);

	const ambient = new AmbientLight(preset.sunColor, preset.ambientIntensity);
	ambient.name = "voxel-ambient-fill";
	group.add(ambient);

	const directional = new DirectionalLight(preset.sunColor, preset.sunIntensity);
	directional.name = "voxel-sun";
	directional.position.set(...preset.sunPosition);
	directional.target.position.set(0, -10, 0);
	directional.castShadow = true;
	directional.shadow.mapSize.set(2048, 2048);
	directional.shadow.camera.near = 1;
	directional.shadow.camera.far = 960;
	directional.shadow.camera.left = -420;
	directional.shadow.camera.right = 420;
	directional.shadow.camera.top = 420;
	directional.shadow.camera.bottom = -420;
	directional.shadow.bias = -0.0005;
	directional.shadow.normalBias = 0.045;
	group.add(directional, directional.target);

	const skyMesh = createSkyDome(layout.id);
	group.add(skyMesh);

	const fog = new FogExp2(new Color(preset.fogColor), preset.fogDensity);
	const pointLightList: Array<{ light: PointLight; baseIntensity: number }> = [];
	for (const spec of layout.pointLights) {
		const light = new PointLight(spec.color, spec.intensity, spec.distance, 1.35);
		const pos = gridToWorld(spec.x, spec.y, spec.z);
		light.position.copy(pos);
		group.add(light);
		pointLightList.push({ light, baseIntensity: spec.intensity });
	}

	const setTimeOfDay = (time: TimeOfDayId): { background: string } => {
		const isOverworld = layout.id !== "nether" && layout.id !== "end";
		const skyMat = skyMesh.material as ShaderMaterial;

		if (!isOverworld || time === "day") {
			skyMat.uniforms.topColor.value.set(preset.skyTop);
			skyMat.uniforms.horizonColor.value.set(preset.skyHorizon);
			skyMat.uniforms.bottomColor.value.set(preset.skyBottom);
			directional.position.set(...preset.sunPosition);
			directional.color.set(preset.sunColor);
			directional.intensity = preset.sunIntensity;
			hemisphere.color.set(preset.hemisphereSky);
			hemisphere.groundColor.set(preset.hemisphereGround);
			hemisphere.intensity = preset.hemisphereIntensity;
			ambient.color.set(preset.sunColor);
			ambient.intensity = preset.ambientIntensity;
			fog.color.set(preset.fogColor);
			fog.density = preset.fogDensity;
			for (const p of pointLightList) p.light.intensity = p.baseIntensity;
			return { background: preset.background };
		}

		if (time === "sunset") {
			skyMat.uniforms.topColor.value.set("#28356b");
			skyMat.uniforms.horizonColor.value.set("#ff9b62");
			skyMat.uniforms.bottomColor.value.set("#ffd194");
			directional.position.set(-220, 75, 130);
			directional.color.set("#ffae66");
			directional.intensity = 2.45;
			hemisphere.color.set("#ffbd88");
			hemisphere.groundColor.set("#4e4a59");
			hemisphere.intensity = 1.45;
			ambient.color.set("#ffbb80");
			ambient.intensity = 0.28;
			fog.color.set("#f2a679");
			fog.density = 0.00042;
			for (const p of pointLightList) p.light.intensity = p.baseIntensity * 1.45;
			return { background: "#ff9b62" };
		}

		// night
		skyMat.uniforms.topColor.value.set("#05091a");
		skyMat.uniforms.horizonColor.value.set("#142347");
		skyMat.uniforms.bottomColor.value.set("#1d325e");
		directional.position.set(140, 190, 120);
		directional.color.set("#9ec5ff");
		directional.intensity = 0.95;
		hemisphere.color.set("#5274b8");
		hemisphere.groundColor.set("#161d2e");
		hemisphere.intensity = 0.85;
		ambient.color.set("#7aa2e8");
		ambient.intensity = 0.24;
		fog.color.set("#132142");
		fog.density = 0.00048;
		for (const p of pointLightList) p.light.intensity = p.baseIntensity * 2.2;
		return { background: "#0d1630" };
	};

	return {
		group,
		blockCount: blocks.length,
		fog,
		groundTargets,
		defaultSpawn: layout.defaultSpawn,
		bounds: layout.bounds,
		getGroundY,
		setTimeOfDay,
		update(elapsedSeconds: number) {
			crystals.forEach((crystal, idx) => {
				crystal.root.position.y = crystal.baseY + Math.sin(elapsedSeconds * 1.9 + idx * 1.3) * 3.5;
				crystal.core.rotation.y = elapsedSeconds * 1.1 + idx;
				crystal.core.rotation.x = Math.sin(elapsedSeconds * 0.7 + idx) * 0.4;
				crystal.frame.rotation.y = -elapsedSeconds * 0.65 + idx;
				crystal.frame.rotation.z = elapsedSeconds * 0.4 + idx;
			});
		},
		dispose() {
			const geometries = new Set<BufferGeometry>();
			const materials = new Set<Material>();
			group.traverse((object) => {
				if (!(object instanceof Mesh || object instanceof InstancedMesh)) return;
				geometries.add(object.geometry);
				const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
				for (const material of objectMaterials) materials.add(material);
			});
			for (const geometry of geometries) geometry.dispose();
			for (const material of materials) material.dispose();
			textures.dispose();
		},
	};
}
