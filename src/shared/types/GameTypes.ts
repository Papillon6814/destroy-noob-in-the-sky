export const enum GameState {
	Lobby = "Lobby",
	Playing = "Playing",
	Finished = "Finished",
}

export interface PlayerRanking {
	playerId: number;
	displayName: string;
	depth: number;
	finishTime?: number;
}

export interface MatchData {
	state: GameState;
	startTime: number;
	winnerId?: number;
	rankings: PlayerRanking[];
}
