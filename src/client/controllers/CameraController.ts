import { Controller, OnStart, OnRender } from "@flamework/core";
import { Players, Workspace } from "@rbxts/services";

@Controller()
export class CameraController implements OnStart, OnRender {
	private camera = Workspace.CurrentCamera!;

	// カメラ設定
	private cameraHeight = 50; // プレイヤーの上方向オフセット
	private cameraBack = 10; // プレイヤーの後方オフセット

	onStart(): void {
		this.camera.CameraType = Enum.CameraType.Scriptable;
		print("[CameraController] Camera setup complete - Top-down view");
	}

	onRender(dt: number): void {
		const player = Players.LocalPlayer;
		const character = player.Character;
		if (!character) return;

		const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (!humanoidRootPart) return;

		// プレイヤーの位置
		const targetPosition = humanoidRootPart.Position;

		// カメラをプレイヤーの上方・やや後方に配置
		const cameraPosition = targetPosition.add(new Vector3(0, this.cameraHeight, this.cameraBack));

		// カメラをプレイヤーに向ける（見下ろし視点）
		this.camera.CFrame = CFrame.lookAt(cameraPosition, targetPosition);
	}
}
