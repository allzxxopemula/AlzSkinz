import type { WorldId } from "./DioramaPresets";
import { createCastleWorld } from "./worlds/castleWorld";
import { createMeadowValleyWorld } from "./worlds/meadowValleyWorld";
import { createMedievalTownWorld } from "./worlds/medievalTownWorld";
import { createNetherBastionWorld } from "./worlds/netherBastionWorld";
import { createPlainsVillageWorld } from "./worlds/plainsVillageWorld";
import { createTheEndWorld } from "./worlds/theEndWorld";
import { createVillagerTownWorld } from "./worlds/villagerTownWorld";
import type { VoxelWorld } from "./worlds/worldTypes";

export type { VoxelWorld } from "./worlds/worldTypes";

export function createVoxelWorld(world: WorldId): VoxelWorld {
	switch (world) {
		case "castle":
			return createCastleWorld();
		case "medieval":
			return createMedievalTownWorld();
		case "villager":
			return createVillagerTownWorld();
		case "meadow":
			return createMeadowValleyWorld();
		case "nether":
			return createNetherBastionWorld();
		case "end":
			return createTheEndWorld();
		case "plains":
		default:
			return createPlainsVillageWorld();
	}
}
