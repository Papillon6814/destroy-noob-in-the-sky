import { Controller, OnStart } from "@flamework/core";
import { Players, UserInputService, Workspace } from "@rbxts/services";
import { ClientRemotes } from "../../shared/network";

@Controller()
export class InputController implements OnStart {
	private moveDirection = new Vector2(0, 0);

	onStart(): void {
		// 移動入力のバインド
		this.bindMoveInput();

		// 射撃入力のバインド
		this.bindShootInput();

		print("[InputController] Input bindings complete");
	}

	private bindMoveInput(): void {
		// WASD / 矢印キーの入力処理
		UserInputService.InputBegan.Connect((input, gameProcessed) => {
			if (gameProcessed) return;
			this.handleMoveInput(input.KeyCode, true);
		});

		UserInputService.InputEnded.Connect((input) => {
			this.handleMoveInput(input.KeyCode, false);
		});
	}

	private handleMoveInput(keyCode: Enum.KeyCode, pressed: boolean): void {
		switch (keyCode) {
			case Enum.KeyCode.W:
			case Enum.KeyCode.Up:
				this.moveDirection = new Vector2(this.moveDirection.X, pressed ? -1 : 0);
				break;
			case Enum.KeyCode.S:
			case Enum.KeyCode.Down:
				this.moveDirection = new Vector2(this.moveDirection.X, pressed ? 1 : 0);
				break;
			case Enum.KeyCode.A:
			case Enum.KeyCode.Left:
				this.moveDirection = new Vector2(pressed ? -1 : 0, this.moveDirection.Y);
				break;
			case Enum.KeyCode.D:
			case Enum.KeyCode.Right:
				this.moveDirection = new Vector2(pressed ? 1 : 0, this.moveDirection.Y);
				break;
		}

		this.applyMovement();
	}

	private applyMovement(): void {
		const player = Players.LocalPlayer;
		const character = player.Character;
		if (!character) return;

		const humanoid = character.FindFirstChild("Humanoid") as Humanoid | undefined;
		if (!humanoid) return;

		// 移動方向を正規化
		const direction = this.moveDirection.Magnitude > 0 ? this.moveDirection.Unit : new Vector2(0, 0);

		// サーバーに移動入力を送信
		ClientRemotes.getMoveInput().FireServer(direction.X, direction.Y);

		// ローカルでもHumanoid移動を適用（ゴール後の地上移動用）
		humanoid.Move(new Vector3(direction.X, 0, direction.Y));
	}

	private bindShootInput(): void {
		// マウスクリックまたはタッチで射撃
		UserInputService.InputBegan.Connect((input, gameProcessed) => {
			if (gameProcessed) return;

			if (
				input.UserInputType === Enum.UserInputType.MouseButton1 ||
				input.UserInputType === Enum.UserInputType.Touch
			) {
				this.shoot();
			}
		});
	}

	private shoot(): void {
		const player = Players.LocalPlayer;
		const character = player.Character;
		if (!character) return;

		const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (!humanoidRootPart) return;

		// マウス位置からレイキャストで3D座標を取得
		const camera = Workspace.CurrentCamera;
		if (!camera) return;

		// マウスのUnit Rayを取得
		const mouseLocation = UserInputService.GetMouseLocation();
		const unitRay = camera.ViewportPointToRay(mouseLocation.X, mouseLocation.Y);

		// 長い距離でレイキャストして交点を探す
		const raycastParams = new RaycastParams();
		raycastParams.FilterType = Enum.RaycastFilterType.Exclude;
		raycastParams.FilterDescendantsInstances = [character];

		const rayResult = Workspace.Raycast(unitRay.Origin, unitRay.Direction.mul(1000), raycastParams);

		// ターゲット位置を決定
		let targetPosition: Vector3;
		if (rayResult) {
			targetPosition = rayResult.Position;
		} else {
			// 何もヒットしなければ遠くの点を使用
			targetPosition = unitRay.Origin.add(unitRay.Direction.mul(1000));
		}

		// プレイヤー位置からターゲットへの方向を計算
		const origin = humanoidRootPart.Position;
		const direction = targetPosition.sub(origin).Unit;

		// サーバーに射撃方向を送信
		ClientRemotes.getShootRequest().FireServer(direction.X, direction.Y, direction.Z);
	}

	getMoveDirection(): Vector2 {
		return this.moveDirection;
	}
}
