import { ReplicatedStorage } from "@rbxts/services";
import { GameState, PlayerRanking } from "./types/GameTypes";
import { PlayerData } from "./types/PlayerTypes";

// RemoteEventsフォルダを作成/取得
function getOrCreateRemotes(): Folder {
	let folder = ReplicatedStorage.FindFirstChild("Remotes") as Folder | undefined;
	if (!folder) {
		folder = new Instance("Folder");
		folder.Name = "Remotes";
		folder.Parent = ReplicatedStorage;
	}
	return folder;
}

function getOrCreateRemoteEvent(name: string): RemoteEvent {
	const folder = getOrCreateRemotes();
	let remote = folder.FindFirstChild(name) as RemoteEvent | undefined;
	if (!remote) {
		remote = new Instance("RemoteEvent");
		remote.Name = name;
		remote.Parent = folder;
	}
	return remote;
}

// Remote Event 名
export const RemoteNames = {
	// Client → Server
	ShootRequest: "ShootRequest",
	MoveInput: "MoveInput",

	// Server → Client
	GameStateChanged: "GameStateChanged",
	PlayerDataUpdated: "PlayerDataUpdated",
	MatchEnded: "MatchEnded",
	DepthsUpdated: "DepthsUpdated",
	ShootResult: "ShootResult",
} as const;

// サーバー側で使用するRemoteEvents
export namespace ServerRemotes {
	export function getGameStateChanged(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.GameStateChanged);
	}

	export function getPlayerDataUpdated(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.PlayerDataUpdated);
	}

	export function getMatchEnded(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.MatchEnded);
	}

	export function getDepthsUpdated(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.DepthsUpdated);
	}

	export function getShootRequest(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.ShootRequest);
	}

	export function getMoveInput(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.MoveInput);
	}

	export function getShootResult(): RemoteEvent {
		return getOrCreateRemoteEvent(RemoteNames.ShootResult);
	}
}

// クライアント側で使用するRemoteEvents
export namespace ClientRemotes {
	export function waitForRemote(name: string): RemoteEvent {
		const folder = ReplicatedStorage.WaitForChild("Remotes") as Folder;
		return folder.WaitForChild(name) as RemoteEvent;
	}

	export function getGameStateChanged(): RemoteEvent {
		return waitForRemote(RemoteNames.GameStateChanged);
	}

	export function getPlayerDataUpdated(): RemoteEvent {
		return waitForRemote(RemoteNames.PlayerDataUpdated);
	}

	export function getMatchEnded(): RemoteEvent {
		return waitForRemote(RemoteNames.MatchEnded);
	}

	export function getShootRequest(): RemoteEvent {
		return waitForRemote(RemoteNames.ShootRequest);
	}

	export function getMoveInput(): RemoteEvent {
		return waitForRemote(RemoteNames.MoveInput);
	}

	export function getShootResult(): RemoteEvent {
		return waitForRemote(RemoteNames.ShootResult);
	}
}

// 型定義のエクスポート
export type { GameState, PlayerRanking, PlayerData };
