import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import { hash2 } from "./worldProps";
import type { EndCrystalSpec, PointLightSpec, VoxelWorld } from "./worldTypes";

function addFloatingIsland(
	addBlock: ReturnType<typeof createVoxelCollector>["addBlock"],
	cx: number,
	cy: number,
	cz: number,
	rx: number,
	rz: number,
	maxDepth: number,
): void {
	for (let dz = -rz - 1; dz <= rz + 1; dz += 1) {
		for (let dx = -rx - 1; dx <= rx + 1; dx += 1) {
			const norm = Math.hypot(dx / rx, dz / rz);
			if (norm > 1.02) continue;
			const edgeJitter = hash2(cx + dx, cz + dz) * 0.18;
			if (norm + edgeJitter > 1.08) continue;

			const taper = Math.max(1, Math.round((1 - norm * norm) * maxDepth + hash2(dx * 3, dz * 5) * 1.4));
			for (let d = 0; d < taper; d += 1) {
				addBlock(cx + dx, cy - d, cz + dz, "end_stone");
			}
		}
	}
}

export function createTheEndWorld(): VoxelWorld {
	const { blocks, props, addBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const endCrystals: EndCrystalSpec[] = [];

	// 1. Expanded Main Floating End-stone Island + 6 Orbiting Void Islands
	addFloatingIsland(addBlock, 0, 0, 0, 15.5, 14.0, 7);

	addFloatingIsland(addBlock, -21, 0, -10, 5.2, 4.4, 5);
	addFloatingIsland(addBlock, 21, 2, -9, 4.8, 4.8, 5);
	addFloatingIsland(addBlock, 19, -3, 11, 4.2, 3.6, 4);
	addFloatingIsland(addBlock, -18, -4, 12, 3.8, 3.6, 4);
	addFloatingIsland(addBlock, 0, 3, -21, 5.5, 4.0, 4);
	addFloatingIsland(addBlock, -11, -5, -19, 3.4, 3.2, 3);

	// Central Spawn Dais
	for (let z = -3; z <= 3; z += 1) {
		for (let x = -3; x <= 3; x += 1) {
			if (Math.abs(x) === 3 && Math.abs(z) === 3) continue;
			addBlock(x, 0, z, Math.abs(x) <= 1 && Math.abs(z) <= 1 ? "end_stone_bricks" : "purpur_block");
		}
	}

	// 2. Tall Obsidian & Crying Obsidian Pillars with rotating End Crystals
	const pillars: Array<[number, number, number, boolean]> = [
		[-10, -7, 11, true],
		[10, -7, 9, true],
		[-10, 7, 7, false],
		[10, 7, 12, true],
		[0, -12, 13, true],
		[-21, -10, 8, false],
		[21, -9, 9, true],
	];
	for (const [px, pz, h, hasCrystal] of pillars) {
		const isOrbit = Math.abs(px) >= 18;
		const baseY = isOrbit ? (px > 0 ? 2 : 0) : 0;
		for (let y = baseY; y <= baseY + h; y += 1) {
			const crying = hash2(px + y * 3, pz + y * 7) > 0.72;
			addBlock(px, y, pz, crying ? "crying_obsidian" : "obsidian");
		}
		if (!isOrbit && h >= 9) {
			for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
				addBlock(px + ox, baseY + 1, pz + oz, "obsidian");
			}
		}
		if (hasCrystal) {
			addBlock(px, baseY + h + 1, pz, "end_stone_bricks");
			endCrystals.push({ x: px, y: baseY + h + 1, z: pz });
			pointLights.push({
				x: px,
				y: baseY + h + 2.5,
				z: pz,
				color: "#e879f9",
				intensity: 1.8,
				distance: 170,
			});
		}
	}

	// 3. Purpur & End-Stone-Brick Archway & End City Spire on back island
	for (let y = 1; y <= 6; y += 1) {
		addBlock(-5, y, -6, "purpur_pillar");
		addBlock(5, y, -6, "purpur_pillar");
	}
	for (let x = -5; x <= 5; x += 1) {
		addBlock(x, 7, -6, Math.abs(x) === 5 ? "purpur_block" : "end_stone_bricks");
		if (Math.abs(x) === 4) addBlock(x, 6, -6, "purpur_block");
	}
	addProp(-5, 7, -5, "end_rod");
	addProp(5, 7, -5, "end_rod");
	addProp(-3, 1, 3, "end_rod");
	addProp(3, 1, 3, "end_rod");
	pointLights.push({ x: 0, y: 4, z: -2, color: "#d8b4fe", intensity: 1.7, distance: 150 });

	// End City mini-tower on the distant center-back island (z=-21)
	for (let y = 4; y <= 11; y += 1) {
		for (let dz = -1; dz <= 1; dz += 1) {
			for (let dx = -1; dx <= 1; dx += 1) {
				addBlock(dx, y, -21 + dz, y % 3 === 0 ? "purpur_block" : "end_stone_bricks");
			}
		}
	}
	addBlock(0, 12, -21, "purpur_pillar");
	addProp(0, 13, -21, "end_rod");

	// 4. Branching Chorus Plants
	const chorusBases: Array<[number, number, number]> = [
		[-8, 0, 2],
		[8, 0, 3],
		[-19, 0, -8],
		[19, -3, 11],
		[5, 0, 9],
		[-5, 0, 10],
	];
	for (const [cx, cy, cz] of chorusBases) {
		for (let y = 1; y <= 3; y += 1) addBlock(cx, cy + y, cz, "chorus_plant");
		addBlock(cx, cy + 4, cz, "purpur_block");
		addBlock(cx + 1, cy + 2, cz, "chorus_plant");
		addBlock(cx + 1, cy + 3, cz, "chorus_plant");
		addBlock(cx + 1, cy + 4, cz, "purpur_block");
	}

	const bound = 14 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "end",
		blocks,
		props,
		pointLights,
		endCrystals,
		defaultSpawn: { x: 0, z: 0, yaw: 0 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}
