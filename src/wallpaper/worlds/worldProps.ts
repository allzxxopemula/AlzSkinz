import type { BlockType, CrossPropType } from "./worldTypes";

export function hash2(x: number, z: number): number {
	let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
	n = (n ^ (n >>> 13)) * 1274126177;
	return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

type AddBlockFn = (x: number, y: number, z: number, type: BlockType) => void;
type AddPropFn = (x: number, y: number, z: number, type: CrossPropType, hanging?: boolean) => void;

export const MEADOW_FLOWERS: readonly CrossPropType[] = [
	"poppy",
	"dandelion",
	"cornflower",
	"oxeye_daisy",
	"allium",
	"azure_bluet",
];

export function placeOakTree(
	addBlock: AddBlockFn,
	x: number,
	groundY: number,
	z: number,
	trunkHeight = 5,
): void {
	for (let y = 1; y <= trunkHeight; y += 1) addBlock(x, groundY + y, z, "oak_log");
	const crownStart = groundY + trunkHeight - 1;
	for (let dy = 0; dy <= 3; dy += 1) {
		const r = dy >= 2 ? 1 : 2;
		for (let dx = -r; dx <= r; dx += 1) {
			for (let dz = -r; dz <= r; dz += 1) {
				if (dx === 0 && dz === 0 && dy < 2) continue;
				const corner = Math.abs(dx) === r && Math.abs(dz) === r;
				if (corner && dy === 3) continue;
				if (corner && dy <= 1 && hash2(x + dx, z + dz + dy) > 0.65) continue;
				addBlock(x + dx, crownStart + dy, z + dz, "oak_leaves");
			}
		}
	}
}

export function placeBirchTree(
	addBlock: AddBlockFn,
	x: number,
	groundY: number,
	z: number,
	trunkHeight = 6,
): void {
	for (let y = 1; y <= trunkHeight; y += 1) addBlock(x, groundY + y, z, "birch_log");
	const crownStart = groundY + trunkHeight - 2;
	for (let dy = 0; dy <= 3; dy += 1) {
		const r = dy >= 2 ? 1 : 2;
		for (let dx = -r; dx <= r; dx += 1) {
			for (let dz = -r; dz <= r; dz += 1) {
				if (dx === 0 && dz === 0 && dy < 2) continue;
				if (Math.abs(dx) === r && Math.abs(dz) === r && (dy === 3 || hash2(x + dx * 3, z + dz * 5) > 0.55)) continue;
				addBlock(x + dx, crownStart + dy, z + dz, "birch_leaves");
			}
		}
	}
}

export function placeSpruceTree(
	addBlock: AddBlockFn,
	x: number,
	groundY: number,
	z: number,
	height = 7,
): void {
	for (let y = 1; y <= height; y += 1) addBlock(x, groundY + y, z, "spruce_log");
	for (let dy = 2; dy <= height + 1; dy += 1) {
		const r = dy === height + 1 ? 0 : dy >= height - 1 ? 1 : dy % 2 === 0 ? 2 : 1;
		for (let dx = -r; dx <= r; dx += 1) {
			for (let dz = -r; dz <= r; dz += 1) {
				if (dx === 0 && dz === 0 && dy <= height) continue;
				if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
				addBlock(x + dx, groundY + dy, z + dz, "spruce_leaves");
			}
		}
	}
}

export function placeVillagerHouse(
	addBlock: AddBlockFn,
	removeBlock: (x: number, y: number, z: number) => void,
	addProp: AddPropFn,
	ox: number,
	oz: number,
	floorY: number,
	width: number,
	depth: number,
	options?: {
		wall?: BlockType;
		roof?: BlockType;
		trim?: BlockType;
		carpet?: BlockType;
		chimney?: boolean;
	},
): void {
	const wall = options?.wall ?? "oak_planks";
	const roof = options?.roof ?? "spruce_planks";
	const trim = options?.trim ?? "oak_log";
	const carpet = options?.carpet ?? "red_wool";
	const x1 = ox + width - 1;
	const z1 = oz + depth - 1;
	const doorX = ox + Math.floor(width / 2);

	for (let z = oz; z <= z1; z += 1) {
		for (let x = ox; x <= x1; x += 1) {
			addBlock(x, floorY, z, hash2(x * 7, z * 11) > 0.7 ? "mossy_cobblestone" : "cobblestone");
		}
	}

	for (let y = 1; y <= 3; y += 1) {
		for (let z = oz; z <= z1; z += 1) {
			for (let x = ox; x <= x1; x += 1) {
				const isCorner = (x === ox || x === x1) && (z === oz || z === z1);
				const isWall = x === ox || x === x1 || z === oz || z === z1;
				if (!isWall) continue;
				if (isCorner) {
					addBlock(x, floorY + y, z, trim);
					continue;
				}
				if (z === z1 && x === doorX && y <= 2) {
					removeBlock(x, floorY + y, z);
					continue;
				}
				const isFrontWin = z === z1 && (x === ox + 1 || x === x1 - 1) && y === 2;
				const isSideWin = (x === ox || x === x1) && z === oz + Math.floor(depth / 2) && y === 2;
				const isBackWin = z === oz && x === doorX && y === 2;
				if (isFrontWin || isSideWin || isBackWin) {
					addBlock(x, floorY + y, z, "glass");
					continue;
				}
				addBlock(x, floorY + y, z, y === 1 ? "cobblestone" : wall);
			}
		}
	}

	for (let z = oz + 1; z < z1; z += 1) {
		for (let x = ox + 1; x < x1; x += 1) {
			addBlock(x, floorY + 1, z, x === doorX && z >= oz + 2 ? carpet : wall);
		}
	}

	addBlock(doorX, floorY, z1 + 1, "cobblestone");
	addBlock(doorX + 1, floorY + 3, z1 + 1, "oak_fence");
	addProp(doorX + 1, floorY + 2, z1 + 1, "lantern", true);

	const steps = Math.ceil((depth + 2) / 2);
	for (let step = 0; step < steps; step += 1) {
		const ry = floorY + 4 + step;
		const zs = oz - 1 + step;
		const ze = z1 + 1 - step;
		if (zs > ze) break;
		for (let x = ox - 1; x <= x1 + 1; x += 1) {
			if (zs === ze) {
				addBlock(x, ry, zs, trim);
			} else {
				const edge = x === ox - 1 || x === x1 + 1;
				addBlock(x, ry, zs, edge ? trim : roof);
				addBlock(x, ry, ze, edge ? trim : roof);
			}
			if (x === ox || x === x1) {
				for (let gz = zs + 1; gz < ze; gz += 1) addBlock(x, ry, gz, wall);
			}
		}
	}

	if (options?.chimney) {
		addBlock(ox + 1, floorY + 5, oz + 1, "cobblestone");
		addBlock(ox + 1, floorY + 6, oz + 1, "bricks");
		addBlock(ox + 1, floorY + 7, oz + 1, "bricks");
	}
}

