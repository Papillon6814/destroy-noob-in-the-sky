import { Service, OnStart, Dependency } from "@flamework/core";
import { Players } from "@rbxts/services";
import { GameState, PlayerRanking } from "../../shared/types/GameTypes";
import { ServerRemotes } from "../../shared/network";
import { PlayerService } from "./PlayerService";
import { MapService } from "./MapService";
import { GameConfig } from "../../shared/constants/GameConfig";

@Service()
export class GameService implements OnStart {
	private state: GameState = GameState.Lobby;
	private playerService = Dependency<PlayerService>();
	private mapService = Dependency<MapService>();

	onStart(): void {
		// ゴール判定の設定
		task.defer(() => {
			this.setupGoalDetection();
		});

		// プレイヤー参加時にゲーム開始
		Players.PlayerAdded.Connect(() => {
			if (this.state === GameState.Lobby) {
				this.startGame();
			}
		});

		// 既にプレイヤーがいれば開始
		if (Players.GetPlayers().size() > 0) {
			this.startGame();
		}
	}

	private setupGoalDetection(): void {
		const goalTrigger = this.mapService.getGoalTrigger();
		if (!goalTrigger) {
			warn("[GameService] GoalTrigger not found!");
			return;
		}

		goalTrigger.Touched.Connect((hit) => {
			const character = hit.Parent as Model | undefined;
			if (!character) return;

			const player = Players.GetPlayerFromCharacter(character);
			if (!player) return;

			this.onPlayerReachedGoal(player);
		});

		print("[GameService] Goal detection setup complete");
	}

	private startGame(): void {
		if (this.state !== GameState.Lobby) return;

		print("[GameService] Starting game!");
		this.state = GameState.Playing;

		const gameStateRemote = ServerRemotes.getGameStateChanged();
		for (const player of Players.GetPlayers()) {
			gameStateRemote.FireClient(player, GameState.Playing);
		}
	}

	private onPlayerReachedGoal(player: Player): void {
		if (this.state !== GameState.Playing) return;

		print(`[GameService] ${player.Name} reached the goal!`);
		this.state = GameState.Finished;

		// ランキング計算
		const rankings: PlayerRanking[] = [];
		const depths = this.playerService.getAllPlayerDepths();

		for (const p of Players.GetPlayers()) {
			const depth = depths.get(p.UserId) ?? 0;
			rankings.push({
				playerId: p.UserId,
				displayName: p.DisplayName,
				depth: depth,
				finishTime: p.UserId === player.UserId ? os.clock() : undefined,
			});
		}

		// 深度でソート（大きい方が上位）
		table.sort(rankings, (a, b) => a.depth < b.depth);

		// 全プレイヤーに通知
		const matchEndedRemote = ServerRemotes.getMatchEnded();
		const gameStateRemote = ServerRemotes.getGameStateChanged();

		for (const p of Players.GetPlayers()) {
			matchEndedRemote.FireClient(p, rankings, player.UserId);
			gameStateRemote.FireClient(p, GameState.Finished);
		}

		// 数秒後にリスタート
		task.delay(GameConfig.matchRestartDelay, () => {
			this.restartMatch();
		});
	}

	private restartMatch(): void {
		print("[GameService] Restarting match...");
		this.state = GameState.Lobby;

		// 全プレイヤーをリスポーン
		for (const player of Players.GetPlayers()) {
			task.spawn(() => {
				player.LoadCharacter();
			});
		}

		// すぐに開始
		task.delay(1, () => {
			if (Players.GetPlayers().size() > 0) {
				this.startGame();
			}
		});
	}

	getState(): GameState {
		return this.state;
	}
}
