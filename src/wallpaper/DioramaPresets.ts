export type WorldId =
	| "plains"
	| "castle"
	| "medieval"
	| "villager"
	| "meadow"
	| "nether"
	| "end";
export type TimeOfDayId = "day" | "sunset" | "night";
export type BackEquipmentMode = "none" | "cape" | "elytra";
export type CameraPresetId = "hero" | "low" | "portrait" | "wide";

export const TIME_OF_DAY_PRESETS: ReadonlyArray<{ id: TimeOfDayId; label: string }> = [
	{ id: "day", label: "Siang" },
	{ id: "sunset", label: "Senja" },
	{ id: "night", label: "Malam" },
];
export type SkinPoseId =
	| "idle"
	| "hero_stance"
	| "wave"
	| "walk"
	| "run_attack"
	| "sword_guard"
	| "bow_aim"
	| "sit_edge"
	| "point"
	| "celebrate";
export type SkinModelPreference = "auto" | "steve" | "alex";

export interface WorldPreset {
	id: WorldId;
	label: string;
	description: string;
	background: string;
	skyTop: string;
	skyHorizon: string;
	skyBottom: string;
	fogColor: string;
	fogDensity: number;
	sunColor: string;
	sunPosition: readonly [number, number, number];
	sunIntensity: number;
	hemisphereSky: string;
	hemisphereGround: string;
	hemisphereIntensity: number;
	ambientIntensity: number;
	groundTile: string;
}

export interface CameraPreset {
	id: CameraPresetId;
	label: string;
	position: readonly [number, number, number];
	target: readonly [number, number, number];
}

export const WORLD_PRESETS: Record<WorldId, WorldPreset> = {
	plains: {
		id: "plains",
		label: "Plains",
		description: "Lembah cerah, sungai & kebun",
		background: "#7ec0ff",
		skyTop: "#2f7ee8",
		skyHorizon: "#cceaff",
		skyBottom: "#9bd0f8",
		fogColor: "#cbe9ff",
		fogDensity: 0.00028,
		sunColor: "#fff8e6",
		sunPosition: [-150, 240, 145],
		sunIntensity: 2.55,
		hemisphereSky: "#e6f4ff",
		hemisphereGround: "#7da656",
		hemisphereIntensity: 1.9,
		ambientIntensity: 0.3,
		groundTile: "grass_top",
	},
	castle: {
		id: "castle",
		label: "Castle",
		description: "Benteng kerajaan & menara cerah",
		background: "#78bdff",
		skyTop: "#2b75e2",
		skyHorizon: "#d6efff",
		skyBottom: "#a3d2fa",
		fogColor: "#d3ecff",
		fogDensity: 0.00024,
		sunColor: "#fff7e2",
		sunPosition: [-165, 260, 160],
		sunIntensity: 2.6,
		hemisphereSky: "#e8f5ff",
		hemisphereGround: "#7b9d5f",
		hemisphereIntensity: 1.95,
		ambientIntensity: 0.32,
		groundTile: "stone_bricks",
	},
	medieval: {
		id: "medieval",
		label: "Medieval",
		description: "Kota pasar, menara & alun-alun",
		background: "#82c2ff",
		skyTop: "#337de3",
		skyHorizon: "#dcefff",
		skyBottom: "#b0d9f8",
		fogColor: "#d6edff",
		fogDensity: 0.00025,
		sunColor: "#fff3d6",
		sunPosition: [-155, 245, 150],
		sunIntensity: 2.55,
		hemisphereSky: "#e6f4ff",
		hemisphereGround: "#84a45e",
		hemisphereIntensity: 1.92,
		ambientIntensity: 0.32,
		groundTile: "cobblestone",
	},
	villager: {
		id: "villager",
		label: "Villager",
		description: "Desa luas, kincir angin & ladang",
		background: "#7cc2ff",
		skyTop: "#2c7de6",
		skyHorizon: "#d4eeff",
		skyBottom: "#a2d4fa",
		fogColor: "#d2ecff",
		fogDensity: 0.00024,
		sunColor: "#fff8e4",
		sunPosition: [-170, 255, 155],
		sunIntensity: 2.6,
		hemisphereSky: "#e9f6ff",
		hemisphereGround: "#80a857",
		hemisphereIntensity: 1.95,
		ambientIntensity: 0.32,
		groundTile: "grass_top",
	},
	meadow: {
		id: "meadow",
		label: "Meadow",
		description: "Padang bunga, jembatan & sungai",
		background: "#84cbff",
		skyTop: "#2e88ef",
		skyHorizon: "#d8f3ff",
		skyBottom: "#a8dcfa",
		fogColor: "#d6f0ff",
		fogDensity: 0.00022,
		sunColor: "#fffbe8",
		sunPosition: [-140, 235, 165],
		sunIntensity: 2.65,
		hemisphereSky: "#ebf8ff",
		hemisphereGround: "#88b359",
		hemisphereIntensity: 2.0,
		ambientIntensity: 0.34,
		groundTile: "grass_top",
	},
	nether: {
		id: "nether",
		label: "Nether",
		description: "Bastion luas, jembatan & magma",
		background: "#45191d",
		skyTop: "#230e1e",
		skyHorizon: "#9c3322",
		skyBottom: "#e05a1f",
		fogColor: "#852d22",
		fogDensity: 0.0011,
		sunColor: "#ffb066",
		sunPosition: [-125, 185, 120],
		sunIntensity: 2.15,
		hemisphereSky: "#d46448",
		hemisphereGround: "#471e1f",
		hemisphereIntensity: 1.65,
		ambientIntensity: 0.34,
		groundTile: "netherrack",
	},
	end: {
		id: "end",
		label: "The End",
		description: "Kepulauan void luas & kristal",
		background: "#1c1330",
		skyTop: "#0e0824",
		skyHorizon: "#442c66",
		skyBottom: "#734b96",
		fogColor: "#3a2554",
		fogDensity: 0.00065,
		sunColor: "#e6d5ff",
		sunPosition: [-130, 200, 120],
		sunIntensity: 2.1,
		hemisphereSky: "#b89ae8",
		hemisphereGround: "#33254d",
		hemisphereIntensity: 1.6,
		ambientIntensity: 0.34,
		groundTile: "end_stone",
	},
};

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
	hero: {
		id: "hero",
		label: "Hero 3/4",
		position: [82, 52, 146],
		target: [0, 16, 16],
	},
	low: {
		id: "low",
		label: "Low angle",
		position: [38, 18, 132],
		target: [0, 22, 18],
	},
	portrait: {
		id: "portrait",
		label: "Portrait",
		position: [0, 22, 92],
		target: [0, 16, 32],
	},
	wide: {
		id: "wide",
		label: "Diorama wide",
		position: [220, 145, 290],
		target: [0, 14, -10],
	},
};

export const ATLAS_TILES = [
	"grass_top",
	"grass_side",
	"dirt",
	"oak_log_side",
	"oak_log_end",
	"oak_planks",
	"leaves",
	"flower_red",
	"flower_yellow",
	"tall_grass",
	"path",
	"cobblestone",
	"netherrack",
	"nether_brick",
	"soul_sand",
	"glowstone",
	"basalt",
	"lava",
	"end_stone",
	"obsidian",
	"chorus_plant",
	"chorus_flower",
] as const;

export type TileId = (typeof ATLAS_TILES)[number];
