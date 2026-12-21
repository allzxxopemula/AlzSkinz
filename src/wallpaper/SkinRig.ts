import {
	CanvasTexture,
	Group,
	NearestFilter,
	SRGBColorSpace,
} from "three";
import type { PlayerObject } from "skinview3d";
import type {
	BackEquipmentMode,
	SkinModelPreference,
	SkinPoseId,
} from "./DioramaPresets";
import { POSE_LIBRARY, type LimbRotationOffsets } from "./poses";
import {
	createHeldWeapon,
	type HeldWeaponHandle,
	type MainHandItemId,
	type OffHandItemId,
} from "./weaponMesh";

export type { LimbRotationOffsets } from "./poses";
export { ZERO_LIMB_OFFSETS } from "./poses";

export const PLAYER_FEET_OFFSET = 16;

interface PlayerEquipmentState {
	mainMount: Group;
	offMount: Group;
	mainId: MainHandItemId;
	offId: OffHandItemId;
	mainHandle: HeldWeaponHandle | null;
	offHandle: HeldWeaponHandle | null;
}

const equipmentByPlayer = new WeakMap<PlayerObject, PlayerEquipmentState>();
let sharedDefaultCapeTex: CanvasTexture | null = null;

function radians(degrees: number): number {
	return (degrees * Math.PI) / 180;
}

function getOrCreateEquipment(player: PlayerObject): PlayerEquipmentState {
	let state = equipmentByPlayer.get(player);
	if (!state) {
		const mainMount = new Group();
		mainMount.name = "main-hand-mount";
		const offMount = new Group();
		offMount.name = "off-hand-mount";
		player.skin.rightArm.add(mainMount);
		player.skin.leftArm.add(offMount);
		state = {
			mainMount,
			offMount,
			mainId: "none",
			offId: "none",
			mainHandle: null,
			offHandle: null,
		};
		equipmentByPlayer.set(player, state);
	}
	return state;
}

/**
 * Generates a crisp local 64x32 pixel-art texture covering both the classic Minecraft cape
 * UV region (0..22, 0..17) and elytra wing UV region (22..46, 0..22).
 */
function getDefaultCapeTexture(): CanvasTexture {
	if (sharedDefaultCapeTex) return sharedDefaultCapeTex;
	const canvas = document.createElement("canvas");
	canvas.width = 64;
	canvas.height = 32;
	const ctx = canvas.getContext("2d");
	if (ctx) {
		// Cape area (royal blue + gold border + center emblem)
		ctx.fillStyle = "#1d3b8b";
		ctx.fillRect(0, 0, 22, 17);
		ctx.fillStyle = "#e6b422";
		ctx.fillRect(1, 1, 10, 1);
		ctx.fillRect(1, 15, 10, 1);
		ctx.fillRect(1, 1, 1, 15);
		ctx.fillRect(10, 1, 1, 15);
		ctx.fillStyle = "#f5d76e";
		ctx.fillRect(5, 5, 2, 6);
		ctx.fillRect(4, 6, 4, 2);

		// Elytra area (sleek dark slate wing + silver/cyan trim)
		ctx.fillStyle = "#4b5563";
		ctx.fillRect(22, 0, 24, 22);
		ctx.fillStyle = "#6b7280";
		ctx.fillRect(24, 2, 18, 16);
		ctx.fillStyle = "#9ca3af";
		ctx.fillRect(25, 3, 12, 3);
		ctx.fillStyle = "#60a5fa";
		ctx.fillRect(26, 7, 3, 8);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.magFilter = NearestFilter;
	texture.minFilter = NearestFilter;
	texture.generateMipmaps = false;
	texture.needsUpdate = true;
	sharedDefaultCapeTex = texture;
	return texture;
}

export function getDetectedModel(player: PlayerObject): "steve" | "alex" {
	return player.skin.modelType === "slim" ? "alex" : "steve";
}

export function applyModelPreference(
	player: PlayerObject,
	preference: SkinModelPreference,
	autoDetected: "steve" | "alex",
): void {
	const resolved = preference === "auto" ? autoDetected : preference;
	player.skin.modelType = resolved === "alex" ? "slim" : "default";
}

export function applyBackEquipment(
	player: PlayerObject,
	mode: BackEquipmentMode,
): void {
	if (mode === "none") {
		player.backEquipment = null;
		return;
	}
	const tex = getDefaultCapeTexture();
	if (!player.cape.map) player.cape.map = tex;
	if (!player.elytra.map) player.elytra.map = tex;
	player.backEquipment = mode;
}

export function applyEquippedWeapons(
	player: PlayerObject,
	mainHand: MainHandItemId,
	offHand: OffHandItemId,
): void {
	const state = getOrCreateEquipment(player);

	if (state.mainId !== mainHand) {
		if (state.mainHandle) {
			state.mainMount.remove(state.mainHandle.group);
			state.mainHandle.dispose();
			state.mainHandle = null;
		}
		state.mainId = mainHand;
		if (mainHand !== "none") {
			const handle = createHeldWeapon(mainHand);
			state.mainMount.add(handle.group);
			state.mainHandle = handle;
		}
	}

	if (state.offId !== offHand) {
		if (state.offHandle) {
			state.offMount.remove(state.offHandle.group);
			state.offHandle.dispose();
			state.offHandle = null;
		}
		state.offId = offHand;
		if (offHand !== "none") {
			const handle = createHeldWeapon(offHand);
			state.offMount.add(handle.group);
			state.offHandle = handle;
		}
	}
}

export function disposeEquippedWeapons(player: PlayerObject): void {
	const state = equipmentByPlayer.get(player);
	if (!state) return;
	if (state.mainHandle) {
		state.mainMount.remove(state.mainHandle.group);
		state.mainHandle.dispose();
		state.mainHandle = null;
	}
	if (state.offHandle) {
		state.offMount.remove(state.offHandle.group);
		state.offHandle.dispose();
		state.offHandle = null;
	}
	equipmentByPlayer.delete(player);
}

export function applySkinPose(
	player: PlayerObject,
	pose: SkinPoseId,
	offsets: LimbRotationOffsets,
): void {
	const skin = player.skin;
	const def = POSE_LIBRARY[pose];
	const base = def.angles;
	player.resetJoints();

	skin.head.rotation.x = base.headX + radians(offsets.headX);
	skin.head.rotation.y = base.headY + radians(offsets.headY);

	skin.body.rotation.x = base.torsoX + radians(offsets.torsoX);
	skin.body.rotation.y = base.torsoY + radians(offsets.torsoY);
	if (base.bodyOffsetY) {
		skin.body.position.y = -6 + base.bodyOffsetY;
		skin.head.position.y = base.bodyOffsetY;
		skin.leftArm.position.y = -2 + base.bodyOffsetY;
		skin.rightArm.position.y = -2 + base.bodyOffsetY;
		skin.leftLeg.position.y = -12 + base.bodyOffsetY;
		skin.rightLeg.position.y = -12 + base.bodyOffsetY;
	}

	skin.leftArm.rotation.x = base.leftArmX + radians(offsets.leftArmX);
	skin.leftArm.rotation.z = base.leftArmZ + radians(offsets.leftArmZ);
	skin.rightArm.rotation.x = base.rightArmX + radians(offsets.rightArmX);
	skin.rightArm.rotation.z = base.rightArmZ + radians(offsets.rightArmZ);
	skin.leftLeg.rotation.x = base.leftLegX + radians(offsets.leftLegX);
	skin.leftLeg.rotation.z = base.leftLegZ;
	skin.rightLeg.rotation.x = base.rightLegX + radians(offsets.rightLegX);
	skin.rightLeg.rotation.z = base.rightLegZ;

	const state = getOrCreateEquipment(player);
	state.mainMount.position.set(...def.mainHandGrip.pos);
	state.mainMount.rotation.set(...def.mainHandGrip.rot);
	state.offMount.position.set(...def.offHandGrip.pos);
	state.offMount.rotation.set(...def.offHandGrip.rot);
}
