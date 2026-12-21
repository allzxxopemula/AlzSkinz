import {
	CanvasTexture,
	ClampToEdgeWrapping,
	NearestFilter,
	SRGBColorSpace,
} from "three";
import { ATLAS_TILES, type TileId } from "./DioramaPresets";

const TILE_SIZE = 16;
const PADDING = 1;
const CELL_SIZE = TILE_SIZE + PADDING * 2;
const COLUMNS = 6;

type RGB = readonly [number, number, number];

interface TilePattern {
	base: RGB;
	shades: readonly RGB[];
}

const PATTERNS: Record<TileId, TilePattern> = {
	grass_top: { base: [92, 151, 59], shades: [[77, 132, 50], [116, 170, 69], [138, 182, 83]] },
	grass_side: { base: [118, 83, 53], shades: [[90, 141, 55], [143, 101, 62], [104, 73, 48]] },
	dirt: { base: [121, 84, 55], shades: [[103, 70, 47], [145, 101, 64], [132, 91, 56]] },
	oak_log_side: { base: [126, 87, 49], shades: [[93, 62, 37], [157, 111, 63], [111, 76, 43]] },
	oak_log_end: { base: [168, 130, 77], shades: [[131, 98, 57], [196, 159, 102], [147, 113, 67]] },
	oak_planks: { base: [164, 125, 73], shades: [[135, 98, 55], [186, 148, 92], [148, 110, 63]] },
	leaves: { base: [57, 118, 53], shades: [[44, 99, 45], [83, 145, 61], [104, 157, 66]] },
	flower_red: { base: [52, 126, 53], shades: [[197, 50, 47], [239, 211, 96], [42, 108, 48]] },
	flower_yellow: { base: [55, 128, 52], shades: [[242, 201, 60], [255, 232, 127], [43, 102, 47]] },
	tall_grass: { base: [59, 128, 54], shades: [[43, 103, 43], [112, 163, 63], [75, 145, 55]] },
	path: { base: [151, 124, 84], shades: [[126, 103, 71], [177, 148, 103], [143, 116, 79]] },
	cobblestone: { base: [111, 111, 106], shades: [[86, 88, 85], [136, 136, 128], [99, 101, 98]] },
	netherrack: { base: [117, 47, 48], shades: [[86, 34, 39], [151, 62, 54], [104, 39, 43]] },
	nether_brick: { base: [68, 34, 40], shades: [[48, 24, 31], [93, 47, 49], [79, 37, 43]] },
	soul_sand: { base: [81, 57, 43], shades: [[59, 43, 36], [109, 77, 53], [91, 64, 46]] },
	glowstone: { base: [190, 132, 57], shades: [[226, 178, 78], [145, 91, 43], [245, 208, 112]] },
	basalt: { base: [67, 65, 69], shades: [[45, 44, 49], [89, 84, 88], [56, 55, 61]] },
	lava: { base: [235, 84, 23], shades: [[255, 154, 38], [171, 47, 19], [255, 201, 71]] },
	end_stone: { base: [211, 202, 137], shades: [[176, 166, 108], [232, 220, 159], [195, 186, 123]] },
	obsidian: { base: [40, 31, 57], shades: [[24, 21, 41], [62, 47, 86], [48, 37, 68]] },
	chorus_plant: { base: [110, 74, 139], shades: [[78, 55, 103], [150, 100, 177], [93, 67, 118]] },
	chorus_flower: { base: [141, 96, 164], shades: [[89, 60, 122], [183, 132, 190], [118, 77, 150]] },
};

function hash(x: number, y: number, seed: number): number {
	let value = Math.imul(x + 11, 0x45d9f3b) ^ Math.imul(y + seed, 0x119de1f3);
	value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
	return (value ^ (value >>> 16)) >>> 0;
}

function pixelForTile(tile: TileId, x: number, y: number, seed: number): RGB | null {
	const pattern = PATTERNS[tile];
	const noise = hash(x, y, seed);
	const patch = hash(Math.floor(x / 3), Math.floor(y / 3), seed + 29);
	const shade = pattern.shades[patch % pattern.shades.length];

	if (tile === "flower_red" || tile === "flower_yellow") {
		const petal = tile === "flower_red" ? 0 : 1;
		const isPetal = (y >= 3 && y <= 6 && x >= 5 && x <= 10 && Math.abs(x - 7.5) + Math.abs(y - 4.5) < 5);
		const isLeaf = y >= 7 && y <= 13 && (x === 7 || x === 8 || (y > 9 && x === (y < 12 ? 6 : 9)));
		return isPetal ? pattern.shades[petal] : isLeaf ? pattern.shades[2] : null;
	}
	if (tile === "tall_grass") {
		const stalk = (x === 6 && y >= 5 && y <= 14) || (x === 9 && y >= 2 && y <= 12) || (x === 11 && y >= 8 && y <= 14);
		return stalk ? pattern.shades[(x + y) % pattern.shades.length] : null;
	}
	if (tile === "chorus_flower") {
		const petal = x >= 4 && x <= 11 && y >= 4 && y <= 11 && (x === 4 || x === 11 || y === 4 || y === 11 || x === y);
		return petal ? shade : (x >= 7 && x <= 8 && y >= 2 && y <= 14) ? pattern.base : null;
	}
	if (tile === "grass_side" && y < 4 + (noise % 3)) {
		return pattern.shades[(patch >>> 3) % 2];
	}
	if (tile === "grass_top") return noise % 8 === 0 ? shade : pattern.base;
	if (tile === "dirt") return noise % 5 === 0 ? shade : pattern.base;
	if (tile === "oak_log_side") {
		return x % 5 === 0 || (x + y) % 13 === 0 ? pattern.shades[0] : shade;
	}
	if (tile === "oak_log_end") {
		const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
		return ring > 6 && ring < 7.5 ? pattern.shades[0] : ring < 2 ? pattern.shades[1] : shade;
	}
	if (tile === "oak_planks") {
		return y % 5 === 0 || (x + Math.floor(y / 5) * 3) % 11 === 0 ? pattern.shades[0] : shade;
	}
	if (tile === "leaves" && noise % 5 === 0) return null;
	if (tile === "soul_sand" && noise % 17 === 0) return pattern.shades[1];
	if (tile === "glowstone" && noise % 5 === 0) return pattern.shades[2];
	if (tile === "lava") return noise % 4 === 0 ? pattern.shades[2] : shade;
	if (tile === "basalt" && x % 4 === 0) return pattern.shades[0];
	if (tile === "obsidian" && noise % 19 === 0) return pattern.shades[2];
	if (tile === "chorus_plant" && (x + y) % 5 === 0) return pattern.shades[0];
	if (tile === "path" && noise % 9 === 0) return pattern.shades[0];
	if (tile === "cobblestone" && (x % 5 === 0 || y % 5 === 0)) return pattern.shades[0];
	return noise % 6 === 0 ? shade : pattern.base;
}

export interface TileUv {
	uMin: number;
	uMax: number;
	vMin: number;
	vMax: number;
}

export interface BlockAtlas {
	texture: CanvasTexture;
	uvByTile: Record<TileId, TileUv>;
	dispose(): void;
}

export function buildBlockAtlas(): BlockAtlas {
	const rows = Math.ceil(ATLAS_TILES.length / COLUMNS);
	const canvas = document.createElement("canvas");
	canvas.width = COLUMNS * CELL_SIZE;
	canvas.height = rows * CELL_SIZE;
	const context = canvas.getContext("2d", { alpha: true });
	if (!context) throw new Error("2D canvas is unavailable for the block atlas.");
	context.imageSmoothingEnabled = false;

	const uvByTile = {} as Record<TileId, TileUv>;
	ATLAS_TILES.forEach((tile, index) => {
		const column = index % COLUMNS;
		const row = Math.floor(index / COLUMNS);
		const cellX = column * CELL_SIZE;
		const cellY = row * CELL_SIZE;
		const tileCanvas = document.createElement("canvas");
		tileCanvas.width = TILE_SIZE;
		tileCanvas.height = TILE_SIZE;
		const tileContext = tileCanvas.getContext("2d", { alpha: true });
		if (!tileContext) throw new Error("2D canvas is unavailable for a pixel-art tile.");

		const image = tileContext.createImageData(TILE_SIZE, TILE_SIZE);
		const seed = index * 97 + 13;
		for (let y = 0; y < TILE_SIZE; y += 1) {
			for (let x = 0; x < TILE_SIZE; x += 1) {
				const color = pixelForTile(tile, x, y, seed);
				if (!color) continue;
				const offset = (y * TILE_SIZE + x) * 4;
				image.data[offset] = color[0];
				image.data[offset + 1] = color[1];
				image.data[offset + 2] = color[2];
				image.data[offset + 3] = 255;
			}
		}
		tileContext.putImageData(image, 0, 0);

		const innerX = cellX + PADDING;
		const innerY = cellY + PADDING;
		context.drawImage(tileCanvas, innerX, innerY);
		context.drawImage(tileCanvas, 0, 0, TILE_SIZE, 1, innerX, cellY, TILE_SIZE, PADDING);
		context.drawImage(tileCanvas, 0, TILE_SIZE - 1, TILE_SIZE, 1, innerX, innerY + TILE_SIZE, TILE_SIZE, PADDING);
		context.drawImage(tileCanvas, 0, 0, 1, TILE_SIZE, cellX, innerY, PADDING, TILE_SIZE);
		context.drawImage(tileCanvas, TILE_SIZE - 1, 0, 1, TILE_SIZE, innerX + TILE_SIZE, innerY, PADDING, TILE_SIZE);
		context.drawImage(tileCanvas, 0, 0, 1, 1, cellX, cellY, PADDING, PADDING);
		context.drawImage(tileCanvas, TILE_SIZE - 1, 0, 1, 1, innerX + TILE_SIZE, cellY, PADDING, PADDING);
		context.drawImage(tileCanvas, 0, TILE_SIZE - 1, 1, 1, cellX, innerY + TILE_SIZE, PADDING, PADDING);
		context.drawImage(tileCanvas, TILE_SIZE - 1, TILE_SIZE - 1, 1, 1, innerX + TILE_SIZE, innerY + TILE_SIZE, PADDING, PADDING);

		uvByTile[tile] = {
			uMin: (innerX + 0.5) / canvas.width,
			uMax: (innerX + TILE_SIZE - 0.5) / canvas.width,
			vMin: 1 - (innerY + TILE_SIZE - 0.5) / canvas.height,
			vMax: 1 - (innerY + 0.5) / canvas.height,
		};
	});

	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.magFilter = NearestFilter;
	texture.minFilter = NearestFilter;
	texture.generateMipmaps = false;
	texture.wrapS = ClampToEdgeWrapping;
	texture.wrapT = ClampToEdgeWrapping;
	texture.needsUpdate = true;

	return {
		texture,
		uvByTile,
		dispose() {
			texture.dispose();
		},
	};
}
