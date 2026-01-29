import { Controller, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import { ClientRemotes } from "../../shared/network";
import { PlayerData } from "../../shared/types/PlayerTypes";
import { GameState, PlayerRanking } from "../../shared/types/GameTypes";
import { GameConfig } from "../../shared/constants/GameConfig";
import { HUDBuilder } from "../ui/HUDBuilder";

@Controller()
export class UIController implements OnStart {
	private hudBuilder?: HUDBuilder;
	private currentData?: PlayerData;

	onStart(): void {
		// HUD作成
		const playerGui = Players.LocalPlayer.WaitForChild("PlayerGui") as PlayerGui;
		this.hudBuilder = new HUDBuilder(playerGui);
		this.hudBuilder.buildHUD();

		// イベントリスナー設定
		this.setupEventListeners();

		print("[UIController] UI setup complete");
	}

	private setupEventListeners(): void {
		// プレイヤーデータ更新
		ClientRemotes.getPlayerDataUpdated().OnClientEvent.Connect((data: unknown) => {
			const playerData = data as PlayerData;
			this.currentData = playerData;
			this.updateHUD(playerData);
		});

		// ゲーム状態変更
		ClientRemotes.getGameStateChanged().OnClientEvent.Connect((state: unknown) => {
			const gameState = state as GameState;
			this.onGameStateChanged(gameState);
		});

		// マッチ終了
		ClientRemotes.getMatchEnded().OnClientEvent.Connect((rankings: unknown, winnerId: unknown) => {
			const rankingList = rankings as PlayerRanking[];
			const winner = winnerId as number;
			this.showMatchResult(rankingList, winner);
		});
	}

	private updateHUD(data: PlayerData): void {
		if (!this.hudBuilder) return;

		this.hudBuilder.updateHP(data.hp);
		this.hudBuilder.updateDepth(data.depth, GameConfig.mapDepth);

		// ブースト状態の表示
		const isBoosted = os.clock() < data.boostEndTime;
		this.hudBuilder.setBoostIndicator(isBoosted);
	}

	private onGameStateChanged(state: GameState): void {
		if (!this.hudBuilder) return;

		switch (state) {
			case GameState.Playing:
				this.hudBuilder.hideResultScreen();
				break;
			case GameState.Finished:
				// 結果画面は matchEnded で表示
				break;
		}
	}

	private showMatchResult(rankings: PlayerRanking[], winnerId: number): void {
		if (!this.hudBuilder) return;

		const localPlayer = Players.LocalPlayer;
		const isWinner = localPlayer.UserId === winnerId;

		this.hudBuilder.showResultScreen(rankings, isWinner);
	}

	getCurrentData(): PlayerData | undefined {
		return this.currentData;
	}
}
