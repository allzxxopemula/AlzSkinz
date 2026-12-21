import type { SkinPoseId } from "./DioramaPresets";

export interface LimbRotationOffsets {
	headX: number;
	headY: number;
	torsoX: number;
	torsoY: number;
	leftArmX: number;
	leftArmZ: number;
	rightArmX: number;
	rightArmZ: number;
	leftLegX: number;
	rightLegX: number;
}

export const ZERO_LIMB_OFFSETS: LimbRotationOffsets = {
	headX: 0,
	headY: 0,
	torsoX: 0,
	torsoY: 0,
	leftArmX: 0,
	leftArmZ: 0,
	rightArmX: 0,
	rightArmZ: 0,
	leftLegX: 0,
	rightLegX: 0,
};

export interface PoseAngles {
	headX: number;
	headY: number;
	torsoX: number;
	torsoY: number;
	leftArmX: number;
	leftArmZ: number;
	rightArmX: number;
	rightArmZ: number;
	leftLegX: number;
	leftLegZ: number;
	rightLegX: number;
	rightLegZ: number;
	bodyOffsetY?: number;
	armForwardOffset?: number;
}

export interface GripTransform {
	pos: readonly [number, number, number];
	rot: readonly [number, number, number];
}

export interface PoseDefinition {
	id: SkinPoseId;
	label: string;
	angles: PoseAngles;
	mainHandGrip: GripTransform;
	offHandGrip: GripTransform;
}

const DEFAULT_MAIN_GRIP: GripTransform = {
	pos: [0, -10.5, 1.5],
	rot: [-Math.PI / 2 - 0.15, Math.PI / 2, 0],
};

const DEFAULT_OFF_GRIP: GripTransform = {
	pos: [0.5, -10, 1.8],
	rot: [0, 0.2, 0],
};

export const POSE_LIBRARY: Record<SkinPoseId, PoseDefinition> = {
	idle: {
		id: "idle",
		label: "Idle",
		angles: {
			headX: 0,
			headY: 0,
			torsoX: 0,
			torsoY: 0,
			leftArmX: 0.03,
			leftArmZ: -0.04,
			rightArmX: -0.03,
			rightArmZ: 0.04,
			leftLegX: 0,
			leftLegZ: 0,
			rightLegX: 0,
			rightLegZ: 0,
		},
		mainHandGrip: DEFAULT_MAIN_GRIP,
		offHandGrip: DEFAULT_OFF_GRIP,
	},
	hero_stance: {
		id: "hero_stance",
		label: "Hero stance",
		angles: {
			headX: -0.08,
			headY: 0.18,
			torsoX: 0.04,
			torsoY: -0.14,
			leftArmX: -0.22,
			leftArmZ: -0.28,
			rightArmX: -0.58,
			rightArmZ: 0.24,
			leftLegX: -0.16,
			leftLegZ: -0.08,
			rightLegX: 0.22,
			rightLegZ: 0.08,
		},
		mainHandGrip: { pos: [0, -10.2, 2.2], rot: [-Math.PI / 2 + 0.35, Math.PI / 2, 0.1] },
		offHandGrip: { pos: [1.5, -9, 2.8], rot: [0.15, 0.35, 0.1] },
	},
	wave: {
		id: "wave",
		label: "Wave",
		angles: {
			headX: -0.08,
			headY: -0.12,
			torsoX: 0,
			torsoY: 0.08,
			leftArmX: 0.08,
			leftArmZ: -0.1,
			rightArmX: -0.2,
			rightArmZ: -2.65,
			leftLegX: 0,
			leftLegZ: 0,
			rightLegX: 0,
			rightLegZ: 0,
		},
		mainHandGrip: DEFAULT_MAIN_GRIP,
		offHandGrip: DEFAULT_OFF_GRIP,
	},
	walk: {
		id: "walk",
		label: "Walk",
		angles: {
			headX: 0,
			headY: 0,
			torsoX: 0.05,
			torsoY: 0,
			leftArmX: -0.55,
			leftArmZ: -0.05,
			rightArmX: 0.55,
			rightArmZ: 0.05,
			leftLegX: 0.58,
			leftLegZ: 0,
			rightLegX: -0.58,
			rightLegZ: 0,
		},
		mainHandGrip: DEFAULT_MAIN_GRIP,
		offHandGrip: DEFAULT_OFF_GRIP,
	},
	run_attack: {
		id: "run_attack",
		label: "Run attack",
		angles: {
			headX: 0.14,
			headY: -0.16,
			torsoX: 0.24,
			torsoY: 0.22,
			leftArmX: 0.72,
			leftArmZ: -0.24,
			rightArmX: -1.85,
			rightArmZ: 0.22,
			leftLegX: -0.82,
			leftLegZ: 0,
			rightLegX: 0.74,
			rightLegZ: 0,
			bodyOffsetY: -0.8,
		},
		mainHandGrip: { pos: [0, -10.8, 2.0], rot: [-Math.PI / 2 - 0.5, Math.PI / 2, 0] },
		offHandGrip: { pos: [0.8, -9.5, 2.5], rot: [-0.3, 0.2, 0] },
	},
	sword_guard: {
		id: "sword_guard",
		label: "Sword guard",
		angles: {
			headX: -0.05,
			headY: 0.12,
			torsoX: 0.06,
			torsoY: -0.24,
			leftArmX: -0.95,
			leftArmZ: -0.25,
			rightArmX: -1.18,
			rightArmZ: -0.45,
			leftLegX: -0.24,
			leftLegZ: -0.08,
			rightLegX: 0.26,
			rightLegZ: 0.06,
		},
		mainHandGrip: { pos: [0, -9.8, 2.8], rot: [-Math.PI / 2 + 0.65, Math.PI / 2, -0.35] },
		offHandGrip: { pos: [2.2, -9.2, 3.2], rot: [0.1, -0.3, 0.2] },
	},
	bow_aim: {
		id: "bow_aim",
		label: "Bow aim",
		angles: {
			headX: -0.04,
			headY: 0.24,
			torsoX: 0,
			torsoY: -0.26,
			leftArmX: -1.45,
			leftArmZ: 0.15,
			rightArmX: -1.52,
			rightArmZ: -0.28,
			leftLegX: -0.18,
			leftLegZ: -0.06,
			rightLegX: 0.18,
			rightLegZ: 0.06,
		},
		mainHandGrip: { pos: [0, -10.5, 2.6], rot: [-Math.PI / 2 + 0.15, Math.PI / 2, 0.15] },
		offHandGrip: { pos: [0.8, -10, 2.4], rot: [0, 0.25, 0] },
	},
	sit_edge: {
		id: "sit_edge",
		label: "Sit edge",
		angles: {
			headX: 0.08,
			headY: 0.08,
			torsoX: 0.05,
			torsoY: 0,
			leftArmX: -0.28,
			leftArmZ: -0.12,
			rightArmX: -0.28,
			rightArmZ: 0.12,
			leftLegX: -1.48,
			leftLegZ: -0.08,
			rightLegX: -1.42,
			rightLegZ: 0.08,
			bodyOffsetY: -8.5,
		},
		mainHandGrip: DEFAULT_MAIN_GRIP,
		offHandGrip: DEFAULT_OFF_GRIP,
	},
	point: {
		id: "point",
		label: "Point",
		angles: {
			headX: -0.06,
			headY: -0.22,
			torsoX: 0.04,
			torsoY: 0.18,
			leftArmX: 0.16,
			leftArmZ: -0.14,
			rightArmX: -1.58,
			rightArmZ: -0.05,
			leftLegX: -0.08,
			leftLegZ: 0,
			rightLegX: 0.12,
			rightLegZ: 0,
		},
		mainHandGrip: { pos: [0, -10.5, 1.8], rot: [-Math.PI / 2, Math.PI / 2, 0] },
		offHandGrip: DEFAULT_OFF_GRIP,
	},
	celebrate: {
		id: "celebrate",
		label: "Celebrate",
		angles: {
			headX: -0.22,
			headY: 0,
			torsoX: -0.08,
			torsoY: 0,
			leftArmX: -2.75,
			leftArmZ: -0.28,
			rightArmX: -2.8,
			rightArmZ: 0.28,
			leftLegX: -0.22,
			leftLegZ: -0.12,
			rightLegX: 0.26,
			rightLegZ: 0.12,
		},
		mainHandGrip: { pos: [0, -10.5, 1.6], rot: [-Math.PI / 2, Math.PI / 2, 0] },
		offHandGrip: { pos: [0.5, -9.8, 2.2], rot: [0, 0, 0] },
	},
};

export const POSE_PRESETS: ReadonlyArray<{ id: SkinPoseId; label: string }> = Object.values(POSE_LIBRARY).map(
	(pose) => ({ id: pose.id, label: pose.label }),
);
