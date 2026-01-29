import { Service, OnStart } from "@flamework/core";
import { MapBuilder } from "../../shared/builders/MapBuilder";

@Service()
export class MapService implements OnStart {
	private tower?: Model;
	private mapBuilder = new MapBuilder();

	onStart(): void {
		print("[MapService] Generating map...");
		this.tower = this.mapBuilder.buildTower();
		print("[MapService] Map generation complete!");
	}

	getTower(): Model | undefined {
		return this.tower;
	}

	getGoalTrigger(): Part | undefined {
		return this.tower?.FindFirstChild("GoalTrigger") as Part | undefined;
	}
}
