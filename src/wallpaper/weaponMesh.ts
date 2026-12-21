import {
	BoxGeometry,
	BufferGeometry,
	Float32BufferAttribute,
	Group,
	Mesh,
	MeshStandardMaterial,
	type Material,
} from "three";

export type MainHandItemId =
	| "none"
	| "diamond_sword"
	| "netherite_sword"
	| "iron_sword"
	| "diamond_axe"
	| "netherite_axe"
	| "bow"
	| "crossbow_standby"
	| "trident";

export type OffHandItemId = "none" | "shield" | "totem_of_undying";

export const MAIN_HAND_ITEMS: ReadonlyArray<{ id: MainHandItemId; label: string }> = [
	{ id: "none", label: "Kosong" },
	{ id: "diamond_sword", label: "Diamond Sword" },
	{ id: "netherite_sword", label: "Netherite Sword" },
	{ id: "iron_sword", label: "Iron Sword" },
	{ id: "diamond_axe", label: "Diamond Axe" },
	{ id: "netherite_axe", label: "Netherite Axe" },
	{ id: "bow", label: "Bow" },
	{ id: "crossbow_standby", label: "Crossbow" },
	{ id: "trident", label: "Trident" },
];

export const OFF_HAND_ITEMS: ReadonlyArray<{ id: OffHandItemId; label: string }> = [
	{ id: "none", label: "Kosong" },
	{ id: "shield", label: "Shield" },
	{ id: "totem_of_undying", label: "Totem of Undying" },
];

const ITEM_BASE_URL = `${import.meta.env.BASE_URL}textures/item/`;
const geometryCache = new Map<string, Promise<BufferGeometry>>();

function pushQuad(
	positions: number[],
	normals: number[],
	colors: number[],
	indices: number[],
	v0: [number, number, number],
	v1: [number, number, number],
	v2: [number, number, number],
	v3: [number, number, number],
	normal: [number, number, number],
	r: number,
	g: number,
	b: number,
): void {
	const base = positions.length / 3;
	positions.push(...v0, ...v1, ...v2, ...v3);
	for (let i = 0; i < 4; i += 1) {
		normals.push(...normal);
		colors.push(r, g, b);
	}
	indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function extrudeImageData(data: ImageData, pixelSize = 0.9, thickness = 0.95): BufferGeometry {
	const w = data.width;
	const h = data.height;
	const px = data.data;
	const isSolid = (x: number, y: number): boolean => {
		if (x < 0 || y < 0 || x >= w || y >= h) return false;
		return px[(y * w + x) * 4 + 3] > 128;
	};

	const positions: number[] = [];
	const normals: number[] = [];
	const colors: number[] = [];
	const indices: number[] = [];
	const halfT = thickness / 2;

	// Pivot around bottom-left grip area (pixel ~(2, 13) for swords/axes/etc.)
	const originX = 2.5;
	const originY = 12.5;

	for (let y = 0; y < h; y += 1) {
		for (let x = 0; x < w; x += 1) {
			if (!isSolid(x, y)) continue;
			const off = (y * w + x) * 4;
			// Convert sRGB to linear approximation for crisp vertex colors
			const r = Math.pow(px[off] / 255, 2.2);
			const g = Math.pow(px[off + 1] / 255, 2.2);
			const b = Math.pow(px[off + 2] / 255, 2.2);

			const x0 = (x - originX) * pixelSize;
			const x1 = x0 + pixelSize;
			const y1 = (originY - y) * pixelSize;
			const y0 = y1 - pixelSize;

			// Front face (+Z)
			pushQuad(positions, normals, colors, indices, [x0, y0, halfT], [x1, y0, halfT], [x1, y1, halfT], [x0, y1, halfT], [0, 0, 1], r, g, b);
			// Back face (-Z)
			pushQuad(positions, normals, colors, indices, [x1, y0, -halfT], [x0, y0, -halfT], [x0, y1, -halfT], [x1, y1, -halfT], [0, 0, -1], r, g, b);

			// Exposed voxel edges for solid 3D thickness
			const shade = 0.86;
			if (!isSolid(x - 1, y)) {
				pushQuad(positions, normals, colors, indices, [x0, y0, -halfT], [x0, y0, halfT], [x0, y1, halfT], [x0, y1, -halfT], [-1, 0, 0], r * shade, g * shade, b * shade);
			}
			if (!isSolid(x + 1, y)) {
				pushQuad(positions, normals, colors, indices, [x1, y0, halfT], [x1, y0, -halfT], [x1, y1, -halfT], [x1, y1, halfT], [1, 0, 0], r * shade, g * shade, b * shade);
			}
			if (!isSolid(x, y - 1)) {
				pushQuad(positions, normals, colors, indices, [x0, y1, halfT], [x1, y1, halfT], [x1, y1, -halfT], [x0, y1, -halfT], [0, 1, 0], r * 0.94, g * 0.94, b * 0.94);
			}
			if (!isSolid(x, y + 1)) {
				pushQuad(positions, normals, colors, indices, [x0, y0, -halfT], [x1, y0, -halfT], [x1, y0, halfT], [x0, y0, halfT], [0, -1, 0], r * 0.72, g * 0.72, b * 0.72);
			}
		}
	}

	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
	geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
	geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
	geometry.setIndex(indices);
	geometry.computeBoundingSphere();
	return geometry;
}

function loadExtrudedItemGeometry(itemId: string): Promise<BufferGeometry> {
	const cached = geometryCache.get(itemId);
	if (cached) return cached;

	const promise = new Promise<BufferGeometry>((resolve, reject) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			const canvas = document.createElement("canvas");
			canvas.width = img.width;
			canvas.height = img.height;
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				reject(new Error("2D canvas unavailable"));
				return;
			}
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(img, 0, 0);
			const scale = itemId === "totem_of_undying" ? 0.56 : itemId === "trident" ? 1.15 : 0.92;
			const geom = extrudeImageData(ctx.getImageData(0, 0, img.width, img.height), scale, itemId === "totem_of_undying" ? 0.8 : 0.95);
			resolve(geom);
		};
		img.onerror = () => reject(new Error(`Failed to load item texture: ${itemId}`));
		img.src = `${ITEM_BASE_URL}${itemId}.png`;
	});

	geometryCache.set(itemId, promise);
	return promise;
}

/**
 * Authentic 3D voxel Minecraft shield (12x22 oak board + iron rim + center boss + handle)
 * since vanilla MC 1.19.3 uses an entity model rather than textures/item/shield.png.
 */
function buildShieldMesh(): Group {
	const shield = new Group();
	shield.name = "weapon-shield";

	const woodMat = new MeshStandardMaterial({ color: "#9c7544", roughness: 0.92 });
	const darkWoodMat = new MeshStandardMaterial({ color: "#785832", roughness: 0.95 });
	const ironMat = new MeshStandardMaterial({ color: "#a5abb2", roughness: 0.42, metalness: 0.55 });

	const board = new Mesh(new BoxGeometry(9.5, 17, 1.0), woodMat);
	board.position.set(0, 0, 0);

	// Vertical plank stripe accents
	for (const sx of [-2.8, 0, 2.8]) {
		const seam = new Mesh(new BoxGeometry(0.45, 15.2, 1.08), darkWoodMat);
		seam.position.set(sx, 0, 0);
		shield.add(seam);
	}

	// Iron rim border
	const topRim = new Mesh(new BoxGeometry(10.6, 1.2, 1.25), ironMat);
	topRim.position.set(0, 8.2, 0);
	const botRim = new Mesh(new BoxGeometry(10.6, 1.2, 1.25), ironMat);
	botRim.position.set(0, -8.2, 0);
	const leftRim = new Mesh(new BoxGeometry(1.2, 17.4, 1.25), ironMat);
	leftRim.position.set(-4.7, 0, 0);
	const rightRim = new Mesh(new BoxGeometry(1.2, 17.4, 1.25), ironMat);
	rightRim.position.set(4.7, 0, 0);
	const boss = new Mesh(new BoxGeometry(2.6, 2.6, 1.45), ironMat);
	boss.position.set(0, 0.5, 0.1);
	const handle = new Mesh(new BoxGeometry(1.6, 5.2, 3.0), darkWoodMat);
	handle.position.set(0, 0, -1.5);

	shield.add(board, topRim, botRim, leftRim, rightRim, boss, handle);
	shield.traverse((obj) => {
		if (obj instanceof Mesh) {
			obj.castShadow = true;
			obj.receiveShadow = true;
		}
	});
	return shield;
}

export interface HeldWeaponHandle {
	group: Group;
	dispose(): void;
}

export function createHeldWeapon(itemId: MainHandItemId | OffHandItemId): HeldWeaponHandle {
	const group = new Group();
	group.name = `held-item-${itemId}`;
	let disposed = false;
	const localMaterials: Material[] = [];
	const localGeometries: BufferGeometry[] = [];

	if (itemId === "none") {
		return { group, dispose() {} };
	}

	if (itemId === "shield") {
		const shield = buildShieldMesh();
		shield.traverse((obj) => {
			if (obj instanceof Mesh) {
				localGeometries.push(obj.geometry);
				const mat = obj.material as Material;
				if (!localMaterials.includes(mat)) localMaterials.push(mat);
			}
		});
		group.add(shield);
		return {
			group,
			dispose() {
				disposed = true;
				for (const g of localGeometries) g.dispose();
				for (const m of localMaterials) m.dispose();
			},
		};
	}

	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: itemId === "bow" || itemId === "crossbow_standby" ? 0.85 : 0.36,
		metalness: itemId === "diamond_sword" || itemId === "diamond_axe" || itemId === "iron_sword" || itemId === "netherite_sword" || itemId === "netherite_axe" || itemId === "trident" ? 0.38 : 0.12,
		emissive: itemId === "totem_of_undying" ? "#f59e0b" : "#000000",
		emissiveIntensity: itemId === "totem_of_undying" ? 0.25 : 0,
	});
	localMaterials.push(material);

	loadExtrudedItemGeometry(itemId)
		.then((geometry) => {
			if (disposed) return;
			const mesh = new Mesh(geometry, material);
			mesh.name = `extruded-${itemId}`;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			if (itemId === "totem_of_undying") {
				mesh.position.set(-3.2, -3.5, 0);
			}
			group.add(mesh);
		})
		.catch(() => {
			// Ignore missing optional texture cleanly without throwing runtime errors
		});

	return {
		group,
		dispose() {
			disposed = true;
			for (const m of localMaterials) m.dispose();
		},
	};
}
