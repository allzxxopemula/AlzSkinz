import type { FogExp2, Group, Object3D } from "three";
import type { TimeOfDayId, WorldId } from "../DioramaPresets";

export type BlockTextureName =
	| "grass_block_top"
	| "grass_block_side"
	| "dirt"
	| "coarse_dirt"
	| "dirt_path_top"
	| "dirt_path_side"
	| "stone"
	| "cobblestone"
	| "mossy_cobblestone"
	| "stone_bricks"
	| "mossy_stone_bricks"
	| "cracked_stone_bricks"
	| "chiseled_stone_bricks"
	| "polished_andesite"
	| "sand"
	| "oak_planks"
	| "oak_log"
	| "oak_log_top"
	| "oak_leaves"
	| "spruce_planks"
	| "spruce_log"
	| "spruce_log_top"
	| "birch_log"
	| "birch_log_top"
	| "birch_planks"
	| "stripped_oak_log"
	| "stripped_spruce_log"
	| "hay_block_side"
	| "hay_block_top"
	| "bricks"
	| "glass"
	| "white_wool"
	| "red_wool"
	| "blue_wool"
	| "yellow_wool"
	| "light_blue_wool"
	| "terracotta"
	| "white_terracotta"
	| "yellow_terracotta"
	| "orange_terracotta"
	| "emerald_block"
	| "gold_block"
	| "farmland"
	| "wheat_stage7"
	| "poppy"
	| "dandelion"
	| "cornflower"
	| "oxeye_daisy"
	| "allium"
	| "azure_bluet"
	| "torch"
	| "lantern"
	| "water_still"
	| "netherrack"
	| "nether_bricks"
	| "red_nether_bricks"
	| "soul_sand"
	| "soul_soil"
	| "glowstone"
	| "basalt_side"
	| "basalt_top"
	| "blackstone"
	| "magma"
	| "quartz_block_side"
	| "crimson_nylium"
	| "crimson_nylium_side"
	| "shroomlight"
	| "end_stone"
	| "end_stone_bricks"
	| "obsidian"
	| "purpur_block"
	| "purpur_pillar"
	| "purpur_pillar_top"
	| "end_rod"
	| "crying_obsidian"
	| "chorus_plant";

export type BlockType =
	| "grass"
	| "dirt"
	| "coarse_dirt"
	| "path"
	| "stone"
	| "cobblestone"
	| "mossy_cobblestone"
	| "stone_bricks"
	| "mossy_stone_bricks"
	| "cracked_stone_bricks"
	| "chiseled_stone_bricks"
	| "polished_andesite"
	| "sand"
	| "oak_planks"
	| "oak_log"
	| "oak_leaves"
	| "spruce_planks"
	| "spruce_log"
	| "spruce_leaves"
	| "birch_log"
	| "birch_planks"
	| "birch_leaves"
	| "stripped_oak_log"
	| "stripped_spruce_log"
	| "hay_block"
	| "bricks"
	| "glass"
	| "white_wool"
	| "red_wool"
	| "blue_wool"
	| "yellow_wool"
	| "light_blue_wool"
	| "terracotta"
	| "white_terracotta"
	| "yellow_terracotta"
	| "orange_terracotta"
	| "emerald_block"
	| "gold_block"
	| "farmland"
	| "water"
	| "oak_fence"
	| "netherrack"
	| "nether_bricks"
	| "red_nether_bricks"
	| "soul_sand"
	| "soul_soil"
	| "glowstone"
	| "basalt"
	| "blackstone"
	| "magma"
	| "quartz"
	| "crimson_nylium"
	| "shroomlight"
	| "end_stone"
	| "end_stone_bricks"
	| "obsidian"
	| "purpur_block"
	| "purpur_pillar"
	| "crying_obsidian"
	| "chorus_plant";

export type CrossPropType =
	| "poppy"
	| "dandelion"
	| "cornflower"
	| "oxeye_daisy"
	| "allium"
	| "azure_bluet"
	| "wheat_stage7"
	| "torch"
	| "lantern"
	| "end_rod";

export interface Voxel {
	x: number;
	y: number;
	z: number;
	type: BlockType;
}

export interface CrossProp {
	x: number;
	y: number;
	z: number;
	type: CrossPropType;
	hanging?: boolean;
}

export interface PointLightSpec {
	x: number;
	y: number;
	z: number;
	color: string;
	intensity: number;
	distance: number;
}

export interface EndCrystalSpec {
	x: number;
	y: number;
	z: number;
}

export interface WorldLayout {
	id: WorldId;
	blocks: Voxel[];
	props: CrossProp[];
	pointLights: PointLightSpec[];
	endCrystals: EndCrystalSpec[];
	defaultSpawn: { x: number; z: number; yaw: number };
	bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface VoxelWorld {
	group: Group;
	blockCount: number;
	fog: FogExp2;
	groundTargets: Object3D[];
	defaultSpawn: { x: number; z: number; yaw: number };
	bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
	getGroundY(worldX: number, worldZ: number): number;
	setTimeOfDay(time: TimeOfDayId): { background: string };
	update(elapsedSeconds: number): void;
	dispose(): void;
}
