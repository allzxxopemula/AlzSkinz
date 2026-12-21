import { BLOCK_SIZE, buildVoxelWorldFromLayout, createVoxelCollector } from "./worldBuilder";
import { hash2 } from "./worldProps";
import type { PointLightSpec, VoxelWorld } from "./worldTypes";

export function createNetherBastionWorld(): VoxelWorld {
	const { blocks, props, addBlock, addProp } = createVoxelCollector();
	const pointLights: PointLightSpec[] = [];
	const RADIUS = 22;

	// 1. Wide multi-level netherrack, soul sand, soul soil, crimson nylium & magma ravine
	for (let z = -RADIUS; z <= RADIUS; z += 1) {
		for (let x = -RADIUS; x <= RADIUS; x += 1) {
			const dist = Math.hypot(x, z);
			if (dist > RADIUS + 0.4) continue;
			if (dist > RADIUS - 1.4 && hash2(x, z) > 0.62) continue;

			const ravineDist = Math.abs(x - 4 - Math.sin(z * 0.22) * 1.8);
			let top = Math.round(
				Math.sin(x * 0.18) * 1.7 +
				Math.cos(z * 0.18) * 1.5 +
				(z < -10 ? (-z - 10) * 0.4 : 0),
			);

			if (Math.hypot(x + 3, z - 3) < 4.5) top = 0;

			if (ravineDist < 2.6) {
				for (let y = -5; y <= -3; y += 1) addBlock(x, y, z, "netherrack");
				addBlock(x, -2, z, hash2(x * 3, z * 7) > 0.3 ? "magma" : "blackstone");
				continue;
			}

			for (let y = top - 3; y < top; y += 1) addBlock(x, y, z, "netherrack");

			if (x < -7 && z > 1) {
				addBlock(x, top, z, hash2(x, z) > 0.45 ? "soul_sand" : "soul_soil");
			} else if (x > 8 && z < 6) {
				addBlock(x, top, z, "crimson_nylium");
			} else if (hash2(x * 5, z * 9) > 0.88) {
				addBlock(x, top, z, "magma");
			} else {
				addBlock(x, top, z, "netherrack");
			}
		}
	}

	// 2. Wide Nether Brick Bridge spanning the magma ravine (z=-3..1)
	for (let x = -3; x <= 10; x += 1) {
		for (let z = -3; z <= 1; z += 1) {
			addBlock(x, 0, z, z === -3 || z === 1 ? "red_nether_bricks" : "nether_bricks");
			if (z === -3 || z === 1) addBlock(x, 1, z, "blackstone");
		}
	}
	for (const px of [1, 7]) {
		for (const pz of [-3, 1]) {
			for (let y = -2; y <= -1; y += 1) addBlock(px, y, pz, "nether_bricks");
		}
	}

	// 3. Grand Blackstone & Nether Brick Bastion Keep (x=[-11..8], z=[-16..-9])
	for (let x = -11; x <= 8; x += 1) {
		for (let z = -16; z <= -9; z += 1) {
			const isWall = x === -11 || x === 8 || z === -16 || (z === -9 && Math.abs(x + 1.5) > 2.5);
			if (!isWall) continue;
			const maxH = z === -16 ? 9 : 7;
			for (let y = 0; y <= maxH; y += 1) {
				if (y === maxH && (x + z) % 2 === 0) continue;
				if (x === 8 && y > 5 && z > -14) continue;
				const useQuartz = y === 4 && (x === -8 || x === -6 || x === 3 || x === 5);
				const useRed = y === 0 || y === 5;
				addBlock(
					x,
					y,
					z,
					useQuartz ? "quartz" : useRed ? "red_nether_bricks" : hash2(x, y * 13 + z) > 0.4 ? "blackstone" : "nether_bricks",
				);
			}
		}
	}
	for (let x = -5; x <= 2; x += 1) {
		addBlock(x, 5, -9, "red_nether_bricks");
		addBlock(x, 6, -9, Math.abs(x + 1.5) < 1.5 ? "gold_block" : "blackstone");
	}
	for (let x = -10; x <= 7; x += 1) {
		for (let z = -15; z <= -10; z += 1) addBlock(x, 3, z, "blackstone");
	}

	// 4. Dramatic Basalt Pillars flanking the wider valley
	const pillars: Array<[number, number, number]> = [
		[-16, -6, 11],
		[-15, 8, 8],
		[15, -9, 12],
		[16, 6, 9],
		[12, 13, 6],
		[-8, 14, 6],
	];
	for (const [px, pz, h] of pillars) {
		for (let y = -1; y <= h; y += 1) addBlock(px, y, pz, "basalt");
		if (h >= 8) {
			addBlock(px + 1, 0, pz, "basalt");
			addBlock(px + 1, 1, pz, "basalt");
			addBlock(px, 0, pz + 1, "basalt");
		}
	}

	// 5. Glowstone, Shroomlight & Lantern highlights
	const lights: Array<[number, number, number, "glowstone" | "shroomlight"]> = [
		[-10, 8, -9, "glowstone"],
		[7, 7, -9, "glowstone"],
		[-1, 8, -16, "shroomlight"],
		[14, 6, -3, "shroomlight"],
		[13, 4, 4, "glowstone"],
		[-13, 4, 6, "shroomlight"],
	];
	for (const [lx, ly, lz, type] of lights) {
		addBlock(lx, ly, lz, type);
		pointLights.push({
			x: lx,
			y: ly,
			z: lz,
			color: type === "shroomlight" ? "#ffa34d" : "#ffc566",
			intensity: 2.2,
			distance: 180,
		});
	}

	addProp(-3, 2, 1, "lantern");
	addProp(10, 2, 1, "lantern");
	pointLights.push({ x: -3, y: 2.4, z: 1, color: "#ffab4f", intensity: 1.7, distance: 130 });
	pointLights.push({ x: 10, y: 2.4, z: 1, color: "#ffab4f", intensity: 1.7, distance: 130 });

	pointLights.push({ x: 4, y: 0, z: 6, color: "#ff6624", intensity: 2.2, distance: 190 });
	pointLights.push({ x: 4, y: 0, z: -6, color: "#ff6624", intensity: 2.0, distance: 180 });

	const bound = 18 * BLOCK_SIZE;
	return buildVoxelWorldFromLayout({
		id: "nether",
		blocks,
		props,
		pointLights,
		endCrystals: [],
		defaultSpawn: { x: -3 * BLOCK_SIZE, z: 3 * BLOCK_SIZE, yaw: 0.35 },
		bounds: { minX: -bound, maxX: bound, minZ: -bound, maxZ: bound },
	});
}
