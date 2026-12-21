import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import {
	hash2,
	MEADOW_FLOWERS,
	placeBirchTree,
	placeOakTree,
	placeSpruceTree,
	placeVillagerHouse,
} from "./worldProps";
import type { PointLightSpec, VoxelWorld } from "./worldTypes";

function plainsHeight(x: number, z: number): number {
	const houseDist = Math.hypot((x + 8) / 7.5, (z + 7) / 7.0);
	const farmDist = Math.hypot((x - 8) / 6.5, (z + 6) / 5.5);
	const spawnDist = Math.hypot(x / 5.0, (z - 3) / 5.0);

	const wave =
		Math.sin(x * 0.14) * Math.cos(z * 0.14) * 2.1 +
		Math.sin((x + z) * 0.09) * 1.6 +
		Math.cos((x - z * 1.2) * 0.22) * 0.7;

	let h = Math.round(wave);

	const radial = Math.hypot(x, z);
	if (z < -13) {
		h += Math.round(Math.min(6, (-z - 13) * 0.52) + Math.sin(x * 0.2) * 1.4);
	}
	if (radial > 18 && z < 6) {
		h += Math.round((radial - 18) * 0.26);
	}

	if (houseDist < 1.15 || spawnDist < 1.1 || farmDist < 1.05) return 0;

	// Natural pond & winding brook on front-right
	const pondDist = Math.hypot((x - 8) / 5.2, (z - 8) / 4.2);
	if (pondDist < 1.0) return pondDist < 0.7 ? -2 : -1;

	return Math.max(-1, Math.min(7, h));
}

export function createPlainsVillageWorld(): VoxelWorld {
	const { blocks, props, addBlock, removeBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const heightGrid = new Map<string, number>();
	const WATER_LEVEL = -1;

	const RADIUS_X = 25;
	const RADIUS_Z = 22;

	// 1. Wide rolling sunlit plains valley + pond basin
	for (let z = -RADIUS_Z; z <= RADIUS_Z; z += 1) {
		for (let x = -RADIUS_X; x <= RADIUS_X; x += 1) {
			const norm = Math.hypot(x / (RADIUS_X + 0.6), z / (RADIUS_Z + 0.6));
			if (norm > 1.04) continue;
			if (norm > 0.94 && hash2(x, z) > 0.6) continue;

			const top = plainsHeight(x, z);
			heightGrid.set(`${x},${z}`, top);
			const depth = top >= 2 ? 4 : norm > 0.85 ? 2 : 3;

			for (let y = top - depth; y < top; y += 1) {
				addBlock(x, y, z, y <= top - 2 ? "stone" : "dirt");
			}

			if (top < WATER_LEVEL) {
				addBlock(x, top, z, hash2(x * 3, z * 5) > 0.5 ? "sand" : "coarse_dirt");
				for (let wy = top + 1; wy <= WATER_LEVEL; wy += 1) {
					addBlock(x, wy, z, "water");
				}
			} else if (top === WATER_LEVEL) {
				const pondShore = Math.hypot((x - 8) / 5.8, (z - 8) / 4.8) < 1.08;
				if (pondShore) {
					addBlock(x, top, z, hash2(x, z) > 0.45 ? "sand" : "coarse_dirt");
				} else {
					addBlock(x, top, z, "grass");
				}
			} else {
				addBlock(x, top, z, "grass");
			}
		}
	}

	// 2. Dirt path network connecting house, spawn plaza, pond pier, and farm
	const pathCoords: Array<[number, number]> = [];
	for (let z = -3; z <= 14; z += 1) {
		pathCoords.push([0, z]);
		if (z >= -1 && z <= 9) pathCoords.push([1, z]);
	}
	for (let x = -8; x <= 6; x += 1) {
		pathCoords.push([x, -1]);
		if (x >= -8 && x <= 1) pathCoords.push([x, -2]);
	}
	for (let x = 1; x <= 9; x += 1) pathCoords.push([x, 2]);
	for (const [px, pz] of pathCoords) {
		const py = heightGrid.get(`${px},${pz}`);
		if (py !== undefined && py >= 0) addBlock(px, py, pz, "path");
	}

	// Small wooden fishing pier extending into the pond
	for (let x = 4; x <= 7; x += 1) {
		addBlock(x, 0, 7, "oak_planks");
		if (x === 7) {
			addBlock(x, 1, 7, "oak_fence");
			addProp(x, 2, 7, "lantern");
			pointLights.push({ x, y: 2.2, z: 7, color: "#ffcf70", intensity: 1.5, distance: 120 });
		}
	}

	// 3. Authentic Plains Villager House (7x6) + Secondary Cozy Cottage
	placeVillagerHouse(addBlock, removeBlock, addProp, -11, -10, 0, 7, 6, {
		wall: "oak_planks",
		roof: "spruce_planks",
		trim: "oak_log",
		carpet: "red_wool",
		chimney: true,
	});
	pointLights.push({ x: -7, y: 2.4, z: -3, color: "#ffca6a", intensity: 1.8, distance: 130 });

	placeVillagerHouse(addBlock, removeBlock, addProp, -16, 4, 0, 6, 6, {
		wall: "birch_planks",
		roof: "oak_planks",
		trim: "oak_log",
		carpet: "light_blue_wool",
	});
	pointLights.push({ x: -12, y: 2.4, z: 11, color: "#ffca6a", intensity: 1.5, distance: 115 });

	// 4. Wheat Farm Plot (x=[4..12], z=[-9..-3]) with irrigation + hay bales
	for (let z = -9; z <= -3; z += 1) {
		for (let x = 4; x <= 12; x += 1) {
			const isBorder = x === 4 || x === 12 || z === -9 || z === -3;
			if (isBorder) {
				addBlock(x, 0, z, "oak_log");
				if (!(x === 4 && z === -6)) addBlock(x, 1, z, "oak_fence");
			} else if (x === 8 && z >= -8 && z <= -4) {
				addBlock(x, -1, z, "dirt");
				addBlock(x, 0, z, "water");
			} else {
				addBlock(x, 0, z, "farmland");
				addProp(x, 1, z, "wheat_stage7");
			}
		}
	}
	addBlock(13, 1, -5, "hay_block");
	addBlock(13, 1, -4, "hay_block");
	addBlock(13, 2, -5, "hay_block");
	addProp(4, 2, -9, "lantern");
	addProp(12, 2, -3, "lantern");
	pointLights.push({ x: 4, y: 2.3, z: -9, color: "#ffc966", intensity: 1.3, distance: 100 });

	// 5. Layered Oak, Birch & Spruce Trees across foreground & hills
	const oakSpots: Array<[number, number, number]> = [
		[-15, -3, 5],
		[-18, -11, 5],
		[16, 2, 5],
		[16, -11, 6],
		[-4, -15, 5],
		[14, 13, 5],
	];
	for (const [tx, tz, th] of oakSpots) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeOakTree(addBlock, tx, gy, tz, th);
	}

	const birchSpots: Array<[number, number, number]> = [
		[-19, 10, 6],
		[18, -4, 6],
		[-10, 15, 5],
		[6, 16, 6],
	];
	for (const [tx, tz, th] of birchSpots) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeBirchTree(addBlock, tx, gy, tz, th);
	}

	const spruceSpots: Array<[number, number, number]> = [
		[-20, -2, 7],
		[-12, -17, 8],
		[3, -17, 8],
		[12, -17, 7],
		[20, -8, 7],
	];
	for (const [tx, tz, th] of spruceSpots) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeSpruceTree(addBlock, tx, gy, tz, th);
	}

	// 6. Cheerful Wildflowers scattered naturally
	for (let i = 0; i < 36; i += 1) {
		const fx = Math.round((hash2(i * 11, 7) * 2 - 1) * 21);
		const fz = Math.round((hash2(i * 17, 3) * 2 - 1) * 18);
		if (Math.abs(fx) <= 2 && fz >= -2 && fz <= 12) continue;
		const gy = heightGrid.get(`${fx},${fz}`);
		if (gy !== undefined && gy >= 0) {
			addProp(fx, gy + 1, fz, MEADOW_FLOWERS[i % MEADOW_FLOWERS.length]);
		}
	}

	// Lantern post beside spawn path
	addBlock(2, 0, 5, "oak_fence");
	addBlock(2, 1, 5, "oak_fence");
	addProp(2, 2, 5, "lantern");
	pointLights.push({ x: 2, y: 2.2, z: 5, color: "#ffd275", intensity: 1.6, distance: 120 });

	const bound = 20 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "plains",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: 0, z: 3 * BLOCK_SIZE, yaw: 0.42 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}
