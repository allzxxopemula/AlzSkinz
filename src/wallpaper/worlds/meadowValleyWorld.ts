import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import { hash2, MEADOW_FLOWERS, placeBirchTree, placeOakTree, placeSpruceTree } from "./worldProps";
import type { PointLightSpec, VoxelWorld } from "./worldTypes";

export function createMeadowValleyWorld(): VoxelWorld {
	const { blocks, props, addBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const heightGrid = new Map<string, number>();

	const RX = 24;
	const RZ = 22;
	const WATER_LEVEL = -1;

	for (let z = -RZ; z <= RZ; z += 1) {
		for (let x = -RX; x <= RX; x += 1) {
			const norm = Math.hypot(x / (RX + 0.5), z / (RZ + 0.5));
			if (norm > 1.04) continue;
			if (norm > 0.94 && hash2(x, z) > 0.62) continue;

			const riverCenter = x * 0.55 + Math.sin(x * 0.2) * 2.4 + 2;
			const riverDist = Math.abs(z - riverCenter);

			let top = Math.round(
				Math.sin(x * 0.14) * Math.cos(z * 0.14) * 2.2 +
				Math.sin((x - z) * 0.08) * 1.4,
			);
			if (z < -8) top += Math.round((-z - 8) * 0.38);
			if (Math.hypot(x + 8, z + 6) < 4.4) top = 2;

			if (riverDist < 2.6) {
				heightGrid.set(`${x},${z}`, -2);
				for (let y = -4; y <= -2; y += 1) addBlock(x, y, z, y === -2 ? "sand" : "stone");
				addBlock(x, WATER_LEVEL, z, "water");
				continue;
			}

			if (riverDist < 3.6 && top > 0) top = 0;
			heightGrid.set(`${x},${z}`, top);
			for (let y = top - 3; y < top; y += 1) {
				addBlock(x, y, z, y <= top - 2 ? "stone" : "dirt");
			}
			addBlock(x, top, z, riverDist < 3.3 && top <= 0 ? (hash2(x, z) > 0.45 ? "sand" : "coarse_dirt") : "grass");
		}
	}

	for (let x = -2; x <= 2; x += 1) {
		for (let z = -2; z <= 6; z += 1) {
			const arch = z >= 0 && z <= 4 ? (z === 2 ? 1 : 0) : 0;
			const isRail = Math.abs(x) === 2;
			addBlock(x, arch, z, isRail ? "spruce_log" : "oak_planks");
			if (isRail) {
				addBlock(x, arch + 1, z, "oak_fence");
				if (z === -2 || z === 6) {
					addProp(x, arch + 2, z, "lantern");
					pointLights.push({ x, y: arch + 2.2, z, color: "#ffdd8a", intensity: 1.5, distance: 120 });
				}
			}
		}
	}

	for (let z = 6; z <= 15; z += 1) {
		for (const x of [-1, 0, 1]) {
			const gy = heightGrid.get(`${x},${z}`);
			if (gy !== undefined && gy >= 0) addBlock(x, gy, z, "path");
		}
	}
	for (let x = -8; x <= 0; x += 1) {
		const z = -2;
		const gy = heightGrid.get(`${x},${z}`);
		if (gy !== undefined && gy >= 0) addBlock(x, gy, z, "path");
	}

	for (let z = -8; z <= -4; z += 1) {
		for (let x = -10; x <= -6; x += 1) {
			addBlock(x, 2, z, (x + z) % 2 === 0 ? "birch_planks" : "oak_planks");
		}
	}
	for (const x of [-10, -6]) {
		for (const z of [-8, -4]) {
			addBlock(x, 3, z, "oak_log");
			addBlock(x, 4, z, "oak_fence");
			addBlock(x, 5, z, "oak_log");
		}
	}
	for (let z = -9; z <= -3; z += 1) {
		for (let x = -11; x <= -5; x += 1) {
			addBlock(x, 6, z, Math.abs(x + 8) === 3 || Math.abs(z + 6) === 3 ? "spruce_planks" : "white_wool");
		}
	}
	for (let z = -8; z <= -4; z += 1) {
		for (let x = -10; x <= -6; x += 1) addBlock(x, 7, z, "light_blue_wool");
	}
	addBlock(-8, 8, -6, "gold_block");
	addProp(-8, 5, -6, "lantern", true);
	pointLights.push({ x: -8, y: 5.2, z: -6, color: "#ffdd88", intensity: 1.8, distance: 130 });

	const birches: Array<[number, number, number]> = [
		[11, -3, 6],
		[15, -7, 7],
		[-16, -2, 6],
		[12, 10, 6],
		[-14, 11, 5],
		[4, -12, 6],
	];
	for (const [tx, tz, h] of birches) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeBirchTree(addBlock, tx, gy, tz, h);
	}
	const oaks: Array<[number, number, number]> = [
		[17, 2, 5],
		[-17, 4, 5],
		[-10, 14, 5],
		[8, 15, 5],
	];
	for (const [tx, tz, h] of oaks) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeOakTree(addBlock, tx, gy, tz, h);
	}
	const spruces: Array<[number, number, number]> = [
		[-15, -15, 8],
		[-6, -16, 9],
		[6, -16, 8],
		[15, -15, 8],
		[0, -18, 9],
	];
	for (const [tx, tz, h] of spruces) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeSpruceTree(addBlock, tx, gy, tz, h);
	}

	for (let i = 0; i < 85; i += 1) {
		const fx = Math.round((hash2(i * 19, 11) * 2 - 1) * 20);
		const fz = Math.round((hash2(i * 7, 29) * 2 - 1) * 17);
		if (Math.abs(fx) <= 2 && fz >= -2 && fz <= 6) continue;
		if (Math.hypot(fx + 8, fz + 6) < 4.5) continue;
		const gy = heightGrid.get(`${fx},${fz}`);
		if (gy !== undefined && gy >= 0) {
			addProp(fx, gy + 1, fz, MEADOW_FLOWERS[i % MEADOW_FLOWERS.length]);
		}
	}

	const bound = 20 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "meadow",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: 0, z: 2 * BLOCK_SIZE, yaw: 0.2 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}

