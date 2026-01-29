import { Workspace } from "@rbxts/services";
import { GameConfig } from "../constants/GameConfig";

export class MapBuilder {
	private readonly radius = GameConfig.mapRadius;
	private readonly depth = GameConfig.mapDepth;
	private readonly wallThickness = 5;
	private readonly wallSegmentHeight = 500; // パフォーマンスのため大きめのセグメント

	/**
	 * 塔全体を生成
	 */
	buildTower(): Model {
		const tower = new Instance("Model");
		tower.Name = "Tower";

		// 壁を生成（円筒状）- 一時的に無効化
		// this.buildCylindricalWall(tower);

		// 床（ゴール地点）を生成
		this.buildGoalFloor(tower);

		// スタート地点の視覚マーカー
		this.buildStartMarker(tower);

		tower.Parent = Workspace;
		return tower;
	}

	private buildCylindricalWall(parent: Model): void {
		const segments = 16; // 円を16分割
		const angleStep = (math.pi * 2) / segments;

		for (let i = 0; i < segments; i++) {
			const midAngle = (i + 0.5) * angleStep;
			const x = math.cos(midAngle) * this.radius;
			const z = math.sin(midAngle) * this.radius;

			// 壁セグメントの幅（弧の長さの近似）
			const segmentWidth = 2 * this.radius * math.sin(angleStep / 2) + 2;

			// 縦方向のセグメント分割
			const verticalSegments = math.ceil(this.depth / this.wallSegmentHeight);

			for (let j = 0; j < verticalSegments; j++) {
				const segmentHeight = math.min(this.wallSegmentHeight, this.depth - j * this.wallSegmentHeight);
				// Y=5000（スタート）から Y=0（ゴール）まで壁を配置
				const y = this.depth - (j * this.wallSegmentHeight + segmentHeight / 2);

				const wall = new Instance("Part");
				wall.Name = `Wall_${i}_${j}`;
				wall.Size = new Vector3(segmentWidth, segmentHeight, this.wallThickness);
				wall.CFrame = new CFrame(x, y, z).mul(CFrame.Angles(0, midAngle + math.pi / 2, 0));
				wall.Anchored = true;
				wall.Material = Enum.Material.SmoothPlastic;
				wall.Color = Color3.fromRGB(60, 60, 70);
				wall.Parent = parent;
			}
		}
	}

	private buildGoalFloor(parent: Model): void {
		// ゴール床は Y=0 に配置
		const floor = new Instance("Part");
		floor.Name = "GoalFloor";
		floor.Shape = Enum.PartType.Cylinder;
		floor.Size = new Vector3(10, this.radius * 2, this.radius * 2);
		floor.CFrame = new CFrame(0, -5, 0).mul(CFrame.Angles(0, 0, math.pi / 2));
		floor.Anchored = true;
		floor.Material = Enum.Material.Neon;
		floor.Color = Color3.fromRGB(0, 255, 100);
		floor.Parent = parent;

		// ゴール判定用の透明パーツ（床より少し上）
		const goalTrigger = new Instance("Part");
		goalTrigger.Name = "GoalTrigger";
		goalTrigger.Shape = Enum.PartType.Cylinder;
		goalTrigger.Size = new Vector3(50, this.radius * 2 - 10, this.radius * 2 - 10);
		goalTrigger.CFrame = new CFrame(0, 25, 0).mul(CFrame.Angles(0, 0, math.pi / 2));
		goalTrigger.Anchored = true;
		goalTrigger.CanCollide = false;
		goalTrigger.Transparency = 1;
		goalTrigger.Parent = parent;
	}

	private buildStartMarker(parent: Model): void {
		// スタート位置の視覚的なリング
		const startRing = new Instance("Part");
		startRing.Name = "StartMarker";
		startRing.Shape = Enum.PartType.Cylinder;
		startRing.Size = new Vector3(2, this.radius * 1.5, this.radius * 1.5);
		startRing.CFrame = new CFrame(0, GameConfig.spawnHeight, 0).mul(CFrame.Angles(0, 0, math.pi / 2));
		startRing.Anchored = true;
		startRing.CanCollide = false;
		startRing.Transparency = 0.7;
		startRing.Material = Enum.Material.Neon;
		startRing.Color = Color3.fromRGB(100, 200, 255);
		startRing.Parent = parent;
	}
}
