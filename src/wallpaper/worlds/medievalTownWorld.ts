import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import { hash2, MEADOW_FLOWERS, placeBirchTree, placeOakTree, placeSpruceTree } from "./worldProps";
import type { BlockType, PointLightSpec, VoxelWorld } from "./worldTypes";

function buildTimberHouse(
	addBlock: ReturnType<typeof createVoxelCollector>["addBlock"],
	removeBlock: (x: number, y: number, z: number) => void,
	addProp: ReturnType<typeof createVoxelCollector>["addProp"],
	ox: number,
	oz: number,
	baseY: number,
	w: number,
	d: number,
	upperWall: BlockType,
	roofMat: BlockType,
): void {
	const x1 = ox + w - 1;
	const z1 = oz + d - 1;
	const doorX = ox + Math.floor(w / 2);

	for (let y = 0; y <= 3; y += 1) {
		for (let z = oz; z <= z1; z += 1) {
			for (let x = ox; x <= x1; x += 1) {
				const isWall = x === ox || x === x1 || z === oz || z === z1;
				if (!isWall) {
					if (y === 0) addBlock(x, baseY, z, "oak_planks");
					continue;
				}
				const corner = (x === ox || x === x1) && (z === oz || z === z1);
				if (corner) {
					addBlock(x, baseY + y, z, "spruce_log");
					continue;
				}
				if (z === z1 && x === doorX && y >= 1 && y <= 2) {
					removeBlock(x, baseY + y, z);
					continue;
				}
				if (y === 2 && (x === ox + 1 || x === x1 - 1) && (z === oz || z === z1)) {
					addBlock(x, baseY + y, z, "glass");
					continue;
				}
				addBlock(x, baseY + y, z, y === 0 ? "cobblestone" : hash2(x, z + y) > 0.5 ? "stone_bricks" : "cobblestone");
			}
		}
	}

	for (let y = 4; y <= 6; y += 1) {
		for (let z = oz - 1; z <= z1 + 1; z += 1) {
			for (let x = ox; x <= x1; x += 1) {
				const isWall = x === ox || x === x1 || z === oz - 1 || z === z1 + 1;
				if (!isWall) {
					if (y === 4) addBlock(x, baseY + y, z, "spruce_planks");
					continue;
				}
				const frame =
					x === ox ||
					x === x1 ||
					y === 4 ||
					((z === oz - 1 || z === z1 + 1) && x === doorX);
				if (y === 5 && (x === ox + 1 || x === x1 - 1) && (z === oz - 1 || z === z1 + 1)) {
					addBlock(x, baseY + y, z, "glass");
					continue;
				}
				addBlock(x, baseY + y, z, frame ? "spruce_log" : upperWall);
			}
		}
	}

	for (let step = 0; step <= 4; step += 1) {
		const ry = baseY + 7 + step;
		const zs = oz - 2 + step;
		const ze = z1 + 2 - step;
		if (zs > ze) break;
		for (let x = ox - 1; x <= x1 + 1; x += 1) {
			const trim = x === ox - 1 || x === x1 + 1;
			if (zs === ze) {
				addBlock(x, ry, zs, "spruce_log");
			} else {
				addBlock(x, ry, zs, trim ? "spruce_log" : roofMat);
				addBlock(x, ry, ze, trim ? "spruce_log" : roofMat);
			}
			if (x === ox || x === x1) {
				for (let gz = zs + 1; gz < ze; gz += 1) addBlock(x, ry, gz, upperWall);
			}
		}
	}

	addBlock(doorX + 1, baseY + 3, z1 + 1, "oak_fence");
	addProp(doorX + 1, baseY + 2, z1 + 1, "lantern", true);
	addBlock(ox + 1, baseY + 8, oz + 1, "bricks");
	addBlock(ox + 1, baseY + 9, oz + 1, "bricks");
}

function buildMarketStall(
	addBlock: ReturnType<typeof createVoxelCollector>["addBlock"],
	addProp: ReturnType<typeof createVoxelCollector>["addProp"],
	ox: number,
	oz: number,
	baseY: number,
	stripeA: BlockType,
	stripeB: BlockType,
): void {
	for (const dx of [0, 3]) {
		for (const dz of [0, 2]) {
			addBlock(ox + dx, baseY + 1, oz + dz, "oak_fence");
			addBlock(ox + dx, baseY + 2, oz + dz, "oak_fence");
		}
	}
	for (let dx = 0; dx <= 3; dx += 1) {
		addBlock(ox + dx, baseY + 3, oz, dx % 2 === 0 ? stripeA : stripeB);
		addBlock(ox + dx, baseY + 3, oz + 1, dx % 2 === 0 ? stripeA : stripeB);
		addBlock(ox + dx, baseY + 3, oz + 2, dx % 2 === 0 ? stripeB : stripeA);
	}
	addBlock(ox + 1, baseY + 1, oz + 1, "oak_planks");
	addBlock(ox + 2, baseY + 1, oz + 1, "hay_block");
	addProp(ox + 1, baseY + 2, oz + 1, "lantern");
}

export function createMedievalTownWorld(): VoxelWorld {
	const { blocks, props, addBlock, removeBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const heightGrid = new Map<string, number>();

	const RX = 24;
	const RZ = 22;

	for (let z = -RZ; z <= RZ; z += 1) {
		for (let x = -RX; x <= RX; x += 1) {
			const norm = Math.hypot(x / (RX + 0.5), z / (RZ + 0.5));
			if (norm > 1.04) continue;
			if (norm > 0.94 && hash2(x, z) > 0.6) continue;

			const inTown = Math.abs(x) <= 15 && Math.abs(z) <= 13;
			let top = Math.round(Math.sin(x * 0.16) * 1.3 + Math.cos(z * 0.14) * 1.3);
			if (inTown) top = 0;
			else if (z < -12) top += 2;

			heightGrid.set(`${x},${z}`, top);
			for (let y = top - 3; y < top; y += 1) {
				addBlock(x, y, z, y <= top - 2 ? "stone" : "dirt");
			}

			const inPlaza = Math.hypot(x, z - 2) < 6.4;
			const onMainRoad = (Math.abs(x) <= 2 && z >= -10 && z <= 15) || (Math.abs(z - 2) <= 2 && x >= -14 && x <= 14);
			if (inPlaza || onMainRoad) {
				const r = hash2(x * 3, z * 5);
				addBlock(x, top, z, r > 0.62 ? "stone_bricks" : r > 0.3 ? "cobblestone" : "polished_andesite");
			} else {
				addBlock(x, top, z, "grass");
			}
		}
	}

	for (let z = 0; z <= 3; z += 1) {
		for (let x = -2; x <= 1; x += 1) {
			const rim = x === -2 || x === 1 || z === 0 || z === 3;
			if (rim) addBlock(x, 1, z, "stone_bricks");
			else addBlock(x, 1, z, "water");
		}
	}
	for (const x of [-2, 1]) {
		for (const z of [0, 3]) {
			addBlock(x, 2, z, "oak_fence");
			addBlock(x, 3, z, "oak_fence");
		}
	}
	for (let z = 0; z <= 3; z += 1) {
		for (let x = -2; x <= 1; x += 1) addBlock(x, 4, z, "spruce_planks");
	}
	addProp(-1, 3, 1, "lantern", true);
	pointLights.push({ x: -1, y: 3.2, z: 1, color: "#ffd884", intensity: 1.9, distance: 130 });

	buildTimberHouse(addBlock, removeBlock, addProp, -13, -10, 0, 7, 6, "white_terracotta", "bricks");
	buildTimberHouse(addBlock, removeBlock, addProp, 6, -10, 0, 7, 6, "yellow_terracotta", "spruce_planks");
	buildTimberHouse(addBlock, removeBlock, addProp, -14, 5, 0, 6, 6, "birch_planks", "terracotta");

	for (let y = 0; y <= 14; y += 1) {
		for (let dz = -2; dz <= 2; dz += 1) {
			for (let dx = -2; dx <= 2; dx += 1) {
				const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
				if (!edge && y > 0 && y < 14) continue;
				const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
				const isClock = y >= 10 && y <= 12 && Math.abs(dx) <= 1 && dz === 2;
				if (isClock) {
					addBlock(dx, y, -10 + dz, dx === 0 && y === 11 ? "gold_block" : "white_wool");
					continue;
				}
				addBlock(
					dx,
					y,
					-10 + dz,
					corner ? "spruce_log" : y % 4 === 0 ? "chiseled_stone_bricks" : "stone_bricks",
				);
			}
		}
	}
	for (let step = 0; step <= 3; step += 1) {
		const ry = 15 + step;
		const r = Math.max(0, 2 - Math.floor(step / 1.5));
		for (let dz = -r; dz <= r; dz += 1) {
			for (let dx = -r; dx <= r; dx += 1) {
				addBlock(dx, ry, -10 + dz, step === 3 ? "gold_block" : "blue_wool");
			}
		}
	}
	addProp(0, 6, -7, "lantern");
	pointLights.push({ x: 0, y: 6.2, z: -7, color: "#ffd980", intensity: 1.8, distance: 130 });

	buildMarketStall(addBlock, addProp, 5, 5, 0, "red_wool", "white_wool");
	buildMarketStall(addBlock, addProp, 10, 5, 0, "blue_wool", "yellow_wool");
	buildMarketStall(addBlock, addProp, -6, 6, 0, "orange_terracotta", "white_wool");

	const lamps: Array<[number, number]> = [
		[-4, 2],
		[4, 2],
		[-4, 11],
		[4, 11],
		[0, -4],
	];
	for (const [lx, lz] of lamps) {
		addBlock(lx, 1, lz, "stone_bricks");
		addBlock(lx, 2, lz, "oak_fence");
		addBlock(lx, 3, lz, "oak_fence");
		addProp(lx, 4, lz, "lantern");
		pointLights.push({ x: lx, y: 4.1, z: lz, color: "#ffd37a", intensity: 1.4, distance: 110 });
	}

	addBlock(8, 1, 9, "hay_block");
	addBlock(9, 1, 9, "hay_block");
	addBlock(8, 2, 9, "hay_block");

	const oaks: Array<[number, number, number]> = [
		[-18, -3, 5],
		[18, -2, 5],
		[-17, 13, 5],
		[17, 12, 5],
	];
	for (const [tx, tz, h] of oaks) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined) placeOakTree(addBlock, tx, gy, tz, h);
	}
	const birches: Array<[number, number, number]> = [
		[-16, -15, 6],
		[16, -14, 6],
		[19, 4, 5],
		[-19, 5, 6],
	];
	for (const [tx, tz, h] of birches) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined) placeBirchTree(addBlock, tx, gy, tz, h);
	}
	for (const [tx, tz] of [[-7, -17], [7, -17], [0, -18]] as const) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined) placeSpruceTree(addBlock, tx, gy, tz, 8);
	}

	for (let i = 0; i < 20; i += 1) {
		const fx = Math.round((hash2(i * 13, 7) * 2 - 1) * 19);
		const fz = Math.round((hash2(i * 5, 23) * 2 - 1) * 16);
		if (Math.abs(fx) <= 13 && Math.abs(fz) <= 10) continue;
		const gy = heightGrid.get(`${fx},${fz}`);
		if (gy !== undefined) addProp(fx, gy + 1, fz, MEADOW_FLOWERS[i % MEADOW_FLOWERS.length]);
	}

	const bound = 19 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "medieval",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: 0, z: 6 * BLOCK_SIZE, yaw: 0.25 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}

