import { Controller, OnStart } from "@flamework/core";
import { Workspace } from "@rbxts/services";
import { ClientRemotes } from "../../shared/network";

interface ShootResultData {
	origin: Vector3;
	endPoint: Vector3;
	hit: boolean;
	hitPlayerId?: number;
}

@Controller()
export class ShootEffectController implements OnStart {
	private beamDuration = 0.1; // ビーム表示時間（秒）

	onStart(): void {
		this.setupEventListeners();
		print("[ShootEffectController] Shoot effect system initialized");
	}

	private setupEventListeners(): void {
		ClientRemotes.getShootResult().OnClientEvent.Connect((data: unknown) => {
			const result = data as ShootResultData;
			this.showShootEffect(result);
		});
	}

	private showShootEffect(result: ShootResultData): void {
		// ビームパーツ作成
		const beam = this.createBeamPart(result.origin, result.endPoint);

		// ヒットエフェクト
		if (result.hit) {
			this.showHitEffect(result.endPoint);
		}

		// 一定時間後に削除
		task.delay(this.beamDuration, () => {
			beam.Destroy();
		});
	}

	private createBeamPart(start: Vector3, endPoint: Vector3): Part {
		const distance = start.sub(endPoint).Magnitude;
		const midPoint = start.add(endPoint).div(2);

		const beam = new Instance("Part");
		beam.Name = "ShootBeam";
		beam.Anchored = true;
		beam.CanCollide = false;
		beam.Size = new Vector3(0.2, 0.2, distance);
		beam.CFrame = CFrame.lookAt(midPoint, endPoint);
		beam.Color = Color3.fromRGB(255, 255, 0); // 黄色
		beam.Material = Enum.Material.Neon;
		beam.Transparency = 0.3;
		beam.Parent = Workspace;

		return beam;
	}

	private showHitEffect(position: Vector3): void {
		// ヒットパーティクル（シンプルな赤い球）
		const hitPart = new Instance("Part");
		hitPart.Name = "HitEffect";
		hitPart.Anchored = true;
		hitPart.CanCollide = false;
		hitPart.Shape = Enum.PartType.Ball;
		hitPart.Size = new Vector3(2, 2, 2);
		hitPart.Position = position;
		hitPart.Color = Color3.fromRGB(255, 50, 50); // 赤色
		hitPart.Material = Enum.Material.Neon;
		hitPart.Transparency = 0.2;
		hitPart.Parent = Workspace;

		// 拡大しながらフェードアウト
		task.spawn(() => {
			for (let i = 0; i < 5; i++) {
				task.wait(0.02);
				hitPart.Size = hitPart.Size.add(new Vector3(0.5, 0.5, 0.5));
				hitPart.Transparency = hitPart.Transparency + 0.15;
			}
			hitPart.Destroy();
		});
	}
}
