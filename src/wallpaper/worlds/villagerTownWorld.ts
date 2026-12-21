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

function buildWindmill(
	addBlock: ReturnType<typeof createVoxelCollector>["addBlock"],
	addProp: ReturnType<typeof createVoxelCollector>["addProp"],
	cx: number,
	cz: number,
	baseY: number,
): void {
	for (let y = 0; y <= 12; y += 1) {
		const r = y < 4 ? 2 : 1;
		for (let dz = -r; dz <= r; dz += 1) {
			for (let dx = -r; dx <= r; dx += 1) {
				if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
				const mat = y < 3 ? "cobblestone" : y < 8 ? "white_terracotta" : "oak_planks";
				addBlock(cx + dx, baseY + y, cz + dz, mat);
			}
		}
	}
	addBlock(cx, baseY + 13, cz, "spruce_planks");
	addBlock(cx, baseY + 14, cz, "spruce_log");

	const hubY = baseY + 10;
	const sailZ = cz + 2;
	addBlock(cx, hubY, sailZ, "oak_log");
	for (let i = 1; i <= 5; i += 1) {
		addBlock(cx, hubY + i, sailZ, "oak_fence");
		addBlock(cx + 1, hubY + i, sailZ, "white_wool");
		addBlock(cx, hubY - i, sailZ, "oak_fence");
		addBlock(cx - 1, hubY - i, sailZ, "white_wool");
		addBlock(cx + i, hubY, sailZ, "oak_fence");
		addBlock(cx + i, hubY - 1, sailZ, "white_wool");
		addBlock(cx - i, hubY, sailZ, "oak_fence");
		addBlock(cx - i, hubY + 1, sailZ, "white_wool");
	}
	addProp(cx, baseY + 2, cz + 3, "lantern");
}

export function createVillagerTownWorld(): VoxelWorld {
	const { blocks, props, addBlock, removeBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const heightGrid = new Map<string, number>();

	const RX = 26;
	const RZ = 24;
	const WATER_LEVEL = -1;

	for (let z = -RZ; z <= RZ; z += 1) {
		for (let x = -RX; x <= RX; x += 1) {
			const norm = Math.hypot(x / (RX + 0.6), z / (RZ + 0.6));
			if (norm > 1.04) continue;
			if (norm > 0.94 && hash2(x, z) > 0.6) continue;

			const inVillage = Math.hypot(x / 18, z / 15) < 1.0;
			let top = Math.round(
				Math.sin(x * 0.13) * Math.cos(z * 0.13) * 1.6 +
				Math.sin((x + z) * 0.08) * 1.2,
			);
			if (inVillage) top = 0;
			else if (z < -15) top += 2;

			const streamCenter = 10 + Math.sin(z * 0.22) * 2.5;
			const streamDist = Math.abs(x - streamCenter);
			if (streamDist < 2.1 && z > -2) {
				heightGrid.set(`${x},${z}`, -2);
				for (let y = -4; y <= -2; y += 1) addBlock(x, y, z, y === -2 ? "sand" : "stone");
				addBlock(x, WATER_LEVEL, z, "water");
				continue;
			}

			heightGrid.set(`${x},${z}`, top);
			for (let y = top - 3; y < top; y += 1) {
				addBlock(x, y, z, y <= top - 2 ? "stone" : "dirt");
			}
			addBlock(x, top, z, streamDist < 3.0 && z > -2 && top === 0 ? "sand" : "grass");
		}
	}

	for (let z = -12; z <= 16; z += 1) {
		for (const x of [-1, 0, 1]) {
			if (z >= -2 && z <= 2 && Math.abs(x) === 1) continue;
			const gy = heightGrid.get(`${x},${z}`);
			if (gy !== undefined && gy >= 0) addBlock(x, gy, z, "path");
		}
	}
	for (let x = -15; x <= 14; x += 1) {
		for (const z of [2, 3]) {
			const gy = heightGrid.get(`${x},${z}`);
			if (gy !== undefined && gy >= 0) addBlock(x, gy, z, "path");
		}
	}
	for (let x = 7; x <= 14; x += 1) {
		addBlock(x, 0, 2, "oak_planks");
		addBlock(x, 0, 3, "oak_planks");
		addBlock(x, 1, 1, "oak_fence");
		addBlock(x, 1, 4, "oak_fence");
	}

	for (let z = -1; z <= 1; z += 1) {
		for (let x = -1; x <= 1; x += 1) {
			if (x === 0 && z === 0) addBlock(x, -1, z, "water");
			else addBlock(x, 0, z, "cobblestone");
		}
	}
	for (const x of [-1, 1]) {
		for (const z of [-1, 1]) {
			addBlock(x, 1, z, "oak_fence");
			addBlock(x, 2, z, "oak_fence");
		}
	}
	for (let z = -1; z <= 1; z += 1) {
		for (let x = -1; x <= 1; x += 1) addBlock(x, 3, z, "oak_planks");
	}
	addBlock(0, 2, 0, "gold_block");
	addProp(2, 1, 0, "lantern");
	pointLights.push({ x: 0, y: 2.8, z: 1, color: "#ffe08a", intensity: 1.8, distance: 130 });

	placeVillagerHouse(addBlock, removeBlock, addProp, -12, -10, 0, 7, 6, {
		wall: "oak_planks",
		roof: "spruce_planks",
		trim: "oak_log",
		carpet: "red_wool",
		chimney: true,
	});
	placeVillagerHouse(addBlock, removeBlock, addProp, -14, 6, 0, 6, 6, {
		wall: "birch_planks",
		roof: "bricks",
		trim: "spruce_log",
		carpet: "blue_wool",
		chimney: true,
	});
	placeVillagerHouse(addBlock, removeBlock, addProp, 4, 6, 0, 6, 5, {
		wall: "white_terracotta",
		roof: "terracotta",
		trim: "oak_log",
		carpet: "yellow_wool",
	});

	buildWindmill(addBlock, addProp, 8, -11, 0);
	pointLights.push({ x: 8, y: 3, z: -8, color: "#ffd87d", intensity: 1.6, distance: 120 });

	for (let z = -8; z <= -2; z += 1) {
		for (let x = 3; x <= 13; x += 1) {
			const border = x === 3 || x === 13 || z === -8 || z === -2;
			if (border) {
				addBlock(x, 0, z, "oak_log");
				if (!(x === 3 && z === -5)) addBlock(x, 1, z, "oak_fence");
			} else if (x === 8 && z >= -7 && z <= -3) {
				addBlock(x, -1, z, "dirt");
				addBlock(x, 0, z, "water");
			} else {
				addBlock(x, 0, z, "farmland");
				addProp(x, 1, z, "wheat_stage7");
			}
		}
	}
	for (const [hx, hy, hz] of [[2, 1, -4], [2, 1, -3], [2, 2, -4], [14, 1, -6], [14, 1, -5]] as const) {
		addBlock(hx, hy, hz, "hay_block");
	}
	addProp(3, 2, -2, "lantern");
	addProp(13, 2, -8, "lantern");

	const oaks: Array<[number, number, number]> = [
		[-18, -2, 5],
		[-18, -11, 6],
		[18, -4, 5],
		[17, 10, 5],
		[-6, 15, 5],
	];
	for (const [tx, tz, h] of oaks) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeOakTree(addBlock, tx, gy, tz, h);
	}
	const birches: Array<[number, number, number]> = [
		[-19, 8, 6],
		[19, 3, 6],
		[-15, -16, 6],
		[16, -15, 6],
	];
	for (const [tx, tz, h] of birches) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeBirchTree(addBlock, tx, gy, tz, h);
	}
	for (const [tx, tz] of [[-4, -18], [3, -19], [14, -18]] as const) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeSpruceTree(addBlock, tx, gy, tz, 8);
	}

	for (let i = 0; i < 32; i += 1) {
		const fx = Math.round((hash2(i * 17, 5) * 2 - 1) * 21);
		const fz = Math.round((hash2(i * 9, 31) * 2 - 1) * 18);
		if (Math.abs(fx) <= 13 && Math.abs(fz) <= 10) continue;
		const gy = heightGrid.get(`${fx},${fz}`);
		if (gy !== undefined && gy >= 0) {
			addProp(fx, gy + 1, fz, MEADOW_FLOWERS[i % MEADOW_FLOWERS.length]);
		}
	}

	const bound = 20 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "villager",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: 0, z: 6 * BLOCK_SIZE, yaw: 0.3 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}

