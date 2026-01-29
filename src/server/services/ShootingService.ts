import { Service, OnStart, Dependency } from "@flamework/core";
import { Players, Workspace } from "@rbxts/services";
import { ServerRemotes } from "../../shared/network";
import { WeaponConfig } from "../../shared/constants/WeaponConfig";
import { PlayerService } from "./PlayerService";

interface ShootResultData {
	origin: Vector3;
	endPoint: Vector3;
	hit: boolean;
	hitPlayerId?: number;
}

@Service()
export class ShootingService implements OnStart {
	private playerService = Dependency<PlayerService>();
	private lastShootTime = new Map<number, number>();

	onStart(): void {
		print("[ShootingService] Shooting system initialized");

		ServerRemotes.getShootRequest().OnServerEvent.Connect((player, dirX, dirY, dirZ) => {
			// 方向を検証
			if (typeIs(dirX, "number") && typeIs(dirY, "number") && typeIs(dirZ, "number")) {
				const direction = new Vector3(dirX, dirY, dirZ).Unit;
				this.handleShootRequest(player, direction);
			} else {
				// 方向が送られなかった場合は下方向
				this.handleShootRequest(player, new Vector3(0, -1, 0));
			}
		});
	}

	private handleShootRequest(player: Player, direction: Vector3): void {
		// クールダウンチェック
		const lastShoot = this.lastShootTime.get(player.UserId) ?? 0;
		const playerData = this.playerService.getPlayerData(player);
		if (!playerData) return;

		const weaponStats = WeaponConfig[playerData.weaponId];
		if (os.clock() - lastShoot < weaponStats.cooldown) {
			return;
		}

		// スタン中は射撃不可
		if (playerData.isStunned && os.clock() < playerData.stunEndTime) {
			return;
		}

		// 射撃起点取得
		const origin = this.playerService.getPlayerPosition(player);
		if (!origin) return;

		// クールダウン更新
		this.lastShootTime.set(player.UserId, os.clock());

		// レイキャスト実行（クライアントから受け取った方向を使用）
		const result = this.performRaycast(player, origin, direction, weaponStats.range);

		// 結果データ作成
		const shootResult: ShootResultData = {
			origin: origin,
			endPoint: result ? result.Position : origin.add(direction.mul(weaponStats.range)),
			hit: result !== undefined,
			hitPlayerId: undefined,
		};

		// ヒット処理
		if (result) {
			const hitPlayer = this.getPlayerFromHit(result.Instance);
			if (hitPlayer && hitPlayer !== player) {
				this.playerService.applyDamage(hitPlayer, weaponStats.damage);
				shootResult.hitPlayerId = hitPlayer.UserId;
				print(`[ShootingService] ${player.Name} hit ${hitPlayer.Name}`);
			}
		}

		// クライアントに結果送信（エフェクト用）
		ServerRemotes.getShootResult().FireClient(player, shootResult);
	}

	private performRaycast(
		shooter: Player,
		origin: Vector3,
		direction: Vector3,
		range: number,
	): RaycastResult | undefined {
		const raycastParams = new RaycastParams();
		raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

		// 射撃者自身を除外
		const filterList: Instance[] = [];
		if (shooter.Character) {
			filterList.push(shooter.Character);
		}
		raycastParams.FilterDescendantsInstances = filterList;

		// 指定方向にレイキャスト
		const rayDirection = direction.mul(range);
		return Workspace.Raycast(origin, rayDirection, raycastParams);
	}

	private getPlayerFromHit(hitPart: Instance): Player | undefined {
		// ヒットしたパーツからプレイヤーを特定
		const model = hitPart.FindFirstAncestorOfClass("Model");
		if (!model) return undefined;

		return Players.GetPlayerFromCharacter(model);
	}
}
