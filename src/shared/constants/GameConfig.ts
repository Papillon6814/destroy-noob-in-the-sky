export const GameConfig = {
	// 基本設定
	fallSpeed: 50, // 基本落下速度（studs/s）
	mapDepth: 1000, // マップ深度（studs）
	mapRadius: 100, // マップ半径（studs）

	// プレイヤー設定
	maxHp: 3,
	stunDuration: 0.5, // スタン時間（秒）
	respawnOffset: 200, // リスポーン時の上昇距離
	horizontalSpeed: 60, // 水平移動速度（studs/s）

	// 加速設定
	boostDuration: 1.5,
	boostMultiplier: 1.8,

	// CPU設定
	cpuSpawnInterval: 2.0,
	cpuMaxCount: 20,
	cpuFallSpeed: 40,

	// マッチ設定
	minPlayers: 1,
	maxPlayers: 8,
	matchRestartDelay: 5, // マッチ終了後の再開待ち時間（秒）

	// スポーン設定
	spawnHeight: 1000, // スポーン高度（マップ深度と同じ）
} as const;
