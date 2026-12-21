import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import { hash2, MEADOW_FLOWERS, placeBirchTree, placeOakTree, placeSpruceTree } from "./worldProps";
import type { BlockType, PointLightSpec, VoxelWorld } from "./worldTypes";

function stoneMix(x: number, y: number, z: number): BlockType {
	const r = hash2(x * 7 + y * 13, z * 11 + y * 3);
	if (y <= 1 && r > 0.6) return "mossy_stone_bricks";
	if (r > 0.84) return "cracked_stone_bricks";
	return "stone_bricks";
}

function buildTurret(
	addBlock: ReturnType<typeof createVoxelCollector>["addBlock"],
	addProp: ReturnType<typeof createVoxelCollector>["addProp"],
	cx: number,
	cz: number,
	baseY: number,
	height: number,
	roofColor: BlockType,
): void {
	for (let y = baseY; y <= baseY + height; y += 1) {
		for (let dz = -2; dz <= 2; dz += 1) {
			for (let dx = -2; dx <= 2; dx += 1) {
				if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
				const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
				if (!edge && y < baseY + height) continue;
				if (y === baseY + Math.floor(height * 0.55) && (dx === 0 || dz === 0) && edge) {
					addBlock(cx + dx, y, cz + dz, "glass");
					continue;
				}
				addBlock(cx + dx, y, cz + dz, y === baseY + height ? "chiseled_stone_bricks" : stoneMix(cx + dx, y, cz + dz));
			}
		}
	}
	const topY = baseY + height + 1;
	for (let dz = -3; dz <= 3; dz += 1) {
		for (let dx = -3; dx <= 3; dx += 1) {
			if (Math.abs(dx) === 3 && Math.abs(dz) === 3) continue;
			const ring = Math.abs(dx) === 3 || Math.abs(dz) === 3;
			if (ring) {
				addBlock(cx + dx, topY, cz + dz, "stone_bricks");
				if ((dx + dz) % 2 === 0) addBlock(cx + dx, topY + 1, cz + dz, "polished_andesite");
			}
		}
	}
	for (let step = 0; step <= 4; step += 1) {
		const ry = topY + 1 + step;
		const r = Math.max(0, 2 - Math.floor(step / 2));
		for (let dz = -r; dz <= r; dz += 1) {
			for (let dx = -r; dx <= r; dx += 1) {
				if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
				addBlock(cx + dx, ry, cz + dz, roofColor);
			}
		}
	}
	addBlock(cx, topY + 6, cz, "gold_block");
	addBlock(cx, topY + 7, cz, "oak_fence");
	addBlock(cx + 1, topY + 7, cz, "blue_wool");
	addBlock(cx + 2, topY + 7, cz, "yellow_wool");
	addProp(cx, topY - 1, cz + 2, "lantern");
}

export function createCastleWorld(): VoxelWorld {
	const { blocks, props, addBlock, removeBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const heightGrid = new Map<string, number>();

	const RX = 25;
	const RZ = 23;

	for (let z = -RZ; z <= RZ; z += 1) {
		for (let x = -RX; x <= RX; x += 1) {
			const norm = Math.hypot(x / (RX + 0.5), z / (RZ + 0.5));
			if (norm > 1.04) continue;
			if (norm > 0.94 && hash2(x, z) > 0.58) continue;

			const inCastle = Math.abs(x) <= 13 && z >= -15 && z <= 4;
			const onApproach = Math.abs(x) <= 4 && z >= 4 && z <= 18;
			let top = Math.round(
				Math.sin(x * 0.14) * Math.cos(z * 0.15) * 1.6 +
				Math.cos((x - z) * 0.09) * 1.3,
			);
			if (inCastle) top = 1;
			else if (onApproach) top = 0;
			else if (z < -14) top += 2;
			else if (Math.abs(x) > 16) top += 1;

			const inMoat = z >= 6 && z <= 9 && Math.abs(x) >= 4 && Math.abs(x) <= 16;
			if (inMoat) {
				heightGrid.set(`${x},${z}`, -2);
				for (let y = -4; y <= -2; y += 1) addBlock(x, y, z, y === -2 ? "sand" : "stone");
				addBlock(x, -1, z, "water");
				addBlock(x, 0, z, "water");
				continue;
			}

			heightGrid.set(`${x},${z}`, top);
			for (let y = top - 3; y < top; y += 1) {
				addBlock(x, y, z, y <= top - 2 ? "stone" : "dirt");
			}
			addBlock(x, top, z, inCastle ? (hash2(x, z) > 0.45 ? "polished_andesite" : "stone_bricks") : "grass");
		}
	}

	for (let z = 4; z <= 17; z += 1) {
		for (let x = -2; x <= 2; x += 1) {
			const edge = Math.abs(x) === 2;
			addBlock(x, 1, z, edge ? "stone_bricks" : hash2(x, z) > 0.5 ? "polished_andesite" : "cobblestone");
			if (z >= 6 && z <= 9 && edge) {
				addBlock(x, 2, z, "chiseled_stone_bricks");
				if (z === 6 || z === 9) {
					addProp(x, 3, z, "lantern");
					pointLights.push({ x, y: 3.2, z, color: "#ffd27d", intensity: 1.5, distance: 120 });
				}
			}
		}
	}
	for (const z of [12, 16]) {
		for (const x of [-4, 4]) {
			addBlock(x, 1, z, "chiseled_stone_bricks");
			addBlock(x, 2, z, "oak_fence");
			addBlock(x, 3, z, "oak_fence");
			addBlock(x, 4, z, "blue_wool");
			addBlock(x, 5, z, "gold_block");
		}
	}

	for (let x = -12; x <= 12; x += 1) {
		for (const z of [-14, 3]) {
			for (let y = 2; y <= 6; y += 1) {
				if (z === 3 && Math.abs(x) <= 2 && y <= 5) {
					removeBlock(x, y, z);
					continue;
				}
				addBlock(x, y, z, y === 6 ? "polished_andesite" : stoneMix(x, y, z));
			}
			if (!(z === 3 && Math.abs(x) <= 2) && x % 2 === 0) {
				addBlock(x, 7, z, "stone_bricks");
			}
		}
	}
	for (let z = -14; z <= 3; z += 1) {
		for (const x of [-12, 12]) {
			for (let y = 2; y <= 6; y += 1) {
				addBlock(x, y, z, y === 6 ? "polished_andesite" : stoneMix(x, y, z));
			}
			if (z % 2 === 0) addBlock(x, 7, z, "stone_bricks");
		}
	}
	for (const x of [-3, 3]) {
		for (let y = 2; y <= 8; y += 1) addBlock(x, y, 3, y === 8 ? "chiseled_stone_bricks" : "stone_bricks");
		addBlock(x, 9, 3, "polished_andesite");
		addProp(x, 6, 4, "lantern");
	}
	for (let x = -3; x <= 3; x += 1) {
		addBlock(x, 6, 3, "chiseled_stone_bricks");
		addBlock(x, 7, 3, x % 2 === 0 ? "blue_wool" : "yellow_wool");
		addBlock(x, 8, 3, "stone_bricks");
		if (Math.abs(x) === 1 || Math.abs(x) === 3) addBlock(x, 9, 3, "gold_block");
	}
	pointLights.push({ x: 0, y: 5, z: 5, color: "#ffe09a", intensity: 2.0, distance: 150 });

	buildTurret(addBlock, addProp, -12, 3, 2, 8, "blue_wool");
	buildTurret(addBlock, addProp, 12, 3, 2, 8, "blue_wool");
	buildTurret(addBlock, addProp, -12, -14, 2, 11, "light_blue_wool");
	buildTurret(addBlock, addProp, 12, -14, 2, 11, "light_blue_wool");

	for (let z = -13; z <= -8; z += 1) {
		for (let x = -5; x <= 5; x += 1) {
			const isWall = x === -5 || x === 5 || z === -13 || z === -8;
			if (!isWall) continue;
			for (let y = 2; y <= 13; y += 1) {
				if (z === -8 && Math.abs(x) <= 1 && y <= 5) {
					removeBlock(x, y, z);
					continue;
				}
				const isWin =
					z === -8 &&
					(x === -3 || x === 3 || (x === 0 && y >= 8 && y <= 10)) &&
					((y >= 4 && y <= 6) || (y >= 8 && y <= 10));
				if (isWin) {
					addBlock(x, y, z, "glass");
					continue;
				}
				addBlock(
					x,
					y,
					z,
					y === 13 || y === 7 ? "chiseled_stone_bricks" : stoneMix(x, y, z),
				);
			}
		}
	}
	for (let step = 0; step <= 3; step += 1) {
		const y = 14 + step;
		for (let x = -5; x <= 5; x += 1) {
			addBlock(x, y, -13 + step, step === 3 ? "gold_block" : "blue_wool");
			addBlock(x, y, -8 - step, step === 3 ? "gold_block" : "blue_wool");
		}
	}
	addProp(-2, 4, -7, "lantern");
	addProp(2, 4, -7, "lantern");
	pointLights.push({ x: 0, y: 6, z: -6, color: "#ffda85", intensity: 2.0, distance: 150 });

	for (let z = -4; z <= -1; z += 1) {
		for (let x = -2; x <= 2; x += 1) {
			const rim = Math.abs(x) === 2 || z === -4 || z === -1;
			if (rim) addBlock(x, 2, z, "chiseled_stone_bricks");
			else addBlock(x, 2, z, "water");
		}
	}
	addBlock(0, 2, -2, "polished_andesite");
	addBlock(0, 3, -2, "chiseled_stone_bricks");
	addBlock(0, 4, -2, "water");

	for (const xBase of [-9, 6]) {
		for (let x = xBase; x <= xBase + 3; x += 1) {
			addBlock(x, 1, -2, "grass");
			addProp(x, 2, -2, MEADOW_FLOWERS[Math.abs(x) % MEADOW_FLOWERS.length]);
		}
	}

	const oaks: Array<[number, number, number]> = [
		[-18, 4, 5],
		[-19, -8, 6],
		[18, 3, 5],
		[19, -7, 6],
		[-16, 13, 5],
		[16, 13, 5],
	];
	for (const [tx, tz, h] of oaks) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeOakTree(addBlock, tx, gy, tz, h);
	}
	const birches: Array<[number, number, number]> = [
		[-14, 15, 6],
		[13, 15, 6],
		[-21, -1, 5],
		[21, -2, 6],
	];
	for (const [tx, tz, h] of birches) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeBirchTree(addBlock, tx, gy, tz, h);
	}
	const spruces: Array<[number, number, number]> = [
		[-17, -17, 8],
		[0, -19, 9],
		[17, -17, 8],
	];
	for (const [tx, tz, h] of spruces) {
		const gy = heightGrid.get(`${tx},${tz}`);
		if (gy !== undefined && gy >= 0) placeSpruceTree(addBlock, tx, gy, tz, h);
	}

	for (let i = 0; i < 24; i += 1) {
		const fx = Math.round((hash2(i * 11, 3) * 2 - 1) * 20);
		const fz = Math.round(hash2(i * 7, 19) * 14 + 4);
		if (Math.abs(fx) <= 4) continue;
		const gy = heightGrid.get(`${fx},${fz}`);
		if (gy !== undefined && gy >= 0) {
			addProp(fx, gy + 1, fz, MEADOW_FLOWERS[i % MEADOW_FLOWERS.length]);
		}
	}

	const bound = 20 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "castle",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: 0, z: 7 * BLOCK_SIZE, yaw: 0.35 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}

