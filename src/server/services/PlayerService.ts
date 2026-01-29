import { Service, OnStart, OnTick } from "@flamework/core";
import { Players } from "@rbxts/services";
import { GameConfig } from "../../shared/constants/GameConfig";
import { PlayerData, createDefaultPlayerData } from "../../shared/types/PlayerTypes";
import { ServerRemotes } from "../../shared/network";

@Service()
export class PlayerService implements OnStart, OnTick {
	private playerData = new Map<number, PlayerData>();
	private lastDepthUpdate = new Map<number, number>();
	private characterReady = new Map<number, boolean>();
	private moveInput = new Map<number, Vector2>();

	onStart(): void {
		Players.PlayerAdded.Connect((player) => this.onPlayerAdded(player));
		Players.PlayerRemoving.Connect((player) => this.onPlayerRemoving(player));

		// 移動入力の受信
		ServerRemotes.getMoveInput().OnServerEvent.Connect((player, x, y) => {
			if (typeIs(x, "number") && typeIs(y, "number")) {
				this.moveInput.set(player.UserId, new Vector2(x, y));
			}
		});

		// 既存プレイヤーの処理
		for (const player of Players.GetPlayers()) {
			this.onPlayerAdded(player);
		}
	}

	onTick(dt: number): void {
		// 各プレイヤーの落下処理
		for (const player of Players.GetPlayers()) {
			this.updatePlayerFall(player, dt);
		}
	}

	private onPlayerAdded(player: Player): void {
		print(`[PlayerService] Player joined: ${player.Name}`);

		// プレイヤーデータ初期化
		const data = createDefaultPlayerData();
		this.playerData.set(player.UserId, data);

		// キャラクター生成時の処理
		player.CharacterAdded.Connect((character) => {
			this.onCharacterAdded(player, character);
		});

		// 既存キャラクターの処理
		if (player.Character) {
			this.onCharacterAdded(player, player.Character);
		}
	}

	private onCharacterAdded(player: Player, character: Model): void {
		// 準備完了フラグをリセット
		this.characterReady.set(player.UserId, false);

		// スポーン位置に移動
		const humanoidRootPart = character.WaitForChild("HumanoidRootPart") as Part;
		const spawnPosition = new Vector3(0, GameConfig.spawnHeight, 0);
		humanoidRootPart.CFrame = new CFrame(spawnPosition);

		// Humanoidの設定
		const humanoid = character.WaitForChild("Humanoid") as Humanoid;
		humanoid.WalkSpeed = GameConfig.horizontalSpeed;

		// 深度・ゴールフラグリセット
		const data = this.playerData.get(player.UserId);
		if (data) {
			data.depth = 0;
			data.hasReachedGoal = false;
			this.sendPlayerData(player, data);
		}

		// 準備完了
		this.characterReady.set(player.UserId, true);
	}

	private onPlayerRemoving(player: Player): void {
		print(`[PlayerService] Player left: ${player.Name}`);
		this.playerData.delete(player.UserId);
		this.lastDepthUpdate.delete(player.UserId);
		this.characterReady.delete(player.UserId);
		this.moveInput.delete(player.UserId);
	}

	private updatePlayerFall(player: Player, dt: number): void {
		const character = player.Character;
		if (!character) return;

		// キャラクターが準備完了するまでスキップ
		if (!this.characterReady.get(player.UserId)) return;

		const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (!humanoidRootPart) return;

		const data = this.playerData.get(player.UserId);
		if (!data) return;

		// ゴール到達済みなら落下処理をスキップ
		if (data.hasReachedGoal) return;

		// ゴール到達判定（Y ≤ 10でゴールとみなす）
		if (humanoidRootPart.Position.Y <= 10) {
			data.hasReachedGoal = true;
			data.depth = GameConfig.spawnHeight;

			// 床の上にテレポート（Y=3はHumanoidRootPartの高さを考慮）
			const currentPos = humanoidRootPart.Position;
			humanoidRootPart.CFrame = new CFrame(currentPos.X, 3, currentPos.Z);

			// Velocityをリセット（落下を完全停止）
			humanoidRootPart.AssemblyLinearVelocity = new Vector3(0, 0, 0);

			// 着地状態に遷移
			const humanoid = character.FindFirstChild("Humanoid") as Humanoid | undefined;
			if (humanoid) {
				humanoid.ChangeState(Enum.HumanoidStateType.Running);
			}

			this.sendPlayerData(player, data);
			return;
		}

		// スタン中は落下しない
		if (data.isStunned && os.clock() < data.stunEndTime) {
			return;
		} else if (data.isStunned) {
			data.isStunned = false;
		}

		// 落下速度計算（ブースト考慮）
		let fallSpeed = GameConfig.fallSpeed;
		if (os.clock() < data.boostEndTime) {
			fallSpeed *= GameConfig.boostMultiplier;
		}

		// 水平移動の計算
		const input = this.moveInput.get(player.UserId) ?? new Vector2(0, 0);
		const horizontalSpeed = GameConfig.horizontalSpeed;
		const deltaX = input.X * horizontalSpeed * dt;
		const deltaZ = input.Y * horizontalSpeed * dt; // Vector2.Y → Z軸

		// 現在位置から新しい位置を計算
		const currentPos = humanoidRootPart.Position;
		const newX = currentPos.X + deltaX;
		const newY = math.max(0, currentPos.Y - fallSpeed * dt); // Y=0で停止
		const newZ = currentPos.Z + deltaZ;

		// CFrame更新（回転を保持）
		humanoidRootPart.CFrame = new CFrame(newX, newY, newZ).mul(
			humanoidRootPart.CFrame.sub(humanoidRootPart.Position),
		);

		// 深度更新
		const newDepth = GameConfig.spawnHeight - newY;
		data.depth = math.max(0, newDepth);

		// 一定間隔でクライアントに通知
		const lastUpdate = this.lastDepthUpdate.get(player.UserId) ?? 0;
		if (os.clock() - lastUpdate > 0.1) {
			this.sendPlayerData(player, data);
			this.lastDepthUpdate.set(player.UserId, os.clock());
		}
	}

	private sendPlayerData(player: Player, data: PlayerData): void {
		ServerRemotes.getPlayerDataUpdated().FireClient(player, data);
	}

	getPlayerData(player: Player): PlayerData | undefined {
		return this.playerData.get(player.UserId);
	}

	getPlayerPosition(player: Player): Vector3 | undefined {
		const character = player.Character;
		if (!character) return undefined;

		const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (!humanoidRootPart) return undefined;

		return humanoidRootPart.Position;
	}

	getAllPlayerDepths(): Map<number, number> {
		const depths = new Map<number, number>();
		for (const [userId, data] of this.playerData) {
			depths.set(userId, data.depth);
		}
		return depths;
	}

	respawnPlayer(player: Player): void {
		const data = this.playerData.get(player.UserId);
		if (!data) return;

		const character = player.Character;
		if (!character) return;

		const humanoidRootPart = character.FindFirstChild("HumanoidRootPart") as Part | undefined;
		if (!humanoidRootPart) return;

		// 少し上にリスポーン
		const currentY = humanoidRootPart.Position.Y;
		const newY = currentY + GameConfig.respawnOffset;
		humanoidRootPart.CFrame = new CFrame(0, newY, 0);

		// HP回復・ゴールフラグリセット
		data.hp = data.maxHp;
		data.depth = GameConfig.spawnHeight - newY;
		data.hasReachedGoal = false;

		this.sendPlayerData(player, data);
	}

	applyDamage(player: Player, damage: number): void {
		const data = this.playerData.get(player.UserId);
		if (!data) return;

		data.hp = math.max(0, data.hp - damage);
		data.isStunned = true;
		data.stunEndTime = os.clock() + GameConfig.stunDuration;

		this.sendPlayerData(player, data);

		if (data.hp <= 0) {
			this.respawnPlayer(player);
		}
	}

	applyBoost(player: Player): void {
		const data = this.playerData.get(player.UserId);
		if (!data) return;

		data.boostEndTime = os.clock() + GameConfig.boostDuration;
		this.sendPlayerData(player, data);
	}
}
