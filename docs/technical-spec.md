# Noob Skyfall - 技術仕様書

## 技術スタック

| 項目 | 選択 |
|------|------|
| 言語 | TypeScript (roblox-ts) |
| フレームワーク | Flamework |
| UI | 素のScreenGui（コード生成） |
| パッケージマネージャ | npm |
| ビルド | rbxtsc |

---

## 設計思想: コードファースト

### 目的
Roblox Studio AIへの依存を最小化し、可能な限りコードでオブジェクトを生成する。

### コードで生成するもの
| 対象 | 生成方法 | 理由 |
|------|----------|------|
| マップ（塔の壁・床） | プロシージャル生成 | 筒状構造は数学的に定義可能 |
| ギミック | Factoryパターン | 配置ロジックもコードで制御 |
| UI全般 | コード生成 | 動的更新・状態管理が容易 |
| 弾・エフェクト | オブジェクトプール | パフォーマンス最適化 |
| CPU敵 | オブジェクトプール | 動的生成が必須 |

### Studioで用意するもの（最小限）
| 対象 | 理由 |
|------|------|
| 基本フォルダ構造 | roblox-tsの慣習 |
| Lighting | 雰囲気調整はGUIが効率的 |
| StarterPlayer設定 | カメラ設定等 |

---

## システムアーキテクチャ

### Flameworkベースの構成

```
┌─────────────────────────────────────────────────────────────┐
│                     SERVER (Services)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │ GameService │  │MatchService │  │ CPUService  │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │PlayerService│  │CombatService│  │GimmickService│        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│  ┌─────────────┐                                           │
│  │ MapService  │  ← プロシージャルマップ生成               │
│  └─────────────┘                                           │
└─────────────────────────────────────────────────────────────┘
                          │
                   Flamework.Networking
                          │
┌─────────────────────────────────────────────────────────────┐
│                   CLIENT (Controllers)                      │
│  ┌──────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │InputController│ │ UIController│  │  FXController│       │
│  └──────────────┘  └─────────────┘  └─────────────┘       │
│  ┌──────────────┐                                          │
│  │CameraController│ ← 落下カメラ制御                       │
│  └──────────────┘                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## フォルダ構成

```
destroy-noob-in-the-sky/
├── src/
│   ├── server/
│   │   ├── services/
│   │   │   ├── GameService.ts        # ゲーム状態管理
│   │   │   ├── MatchService.ts       # マッチ進行管理
│   │   │   ├── PlayerService.ts      # プレイヤーデータ管理
│   │   │   ├── CombatService.ts      # 射撃・ダメージ処理
│   │   │   ├── CPUService.ts         # CPU敵管理
│   │   │   ├── GimmickService.ts     # ギミック管理
│   │   │   └── MapService.ts         # マップ生成
│   │   ├── factories/
│   │   │   ├── BulletFactory.ts      # 弾生成
│   │   │   ├── CPUFactory.ts         # CPU敵生成
│   │   │   └── GimmickFactory.ts     # ギミック生成
│   │   └── runtime.server.ts         # Flameworkエントリポイント
│   │
│   ├── client/
│   │   ├── controllers/
│   │   │   ├── InputController.ts    # 入力処理
│   │   │   ├── UIController.ts       # UI管理
│   │   │   ├── FXController.ts       # エフェクト管理
│   │   │   └── CameraController.ts   # カメラ制御
│   │   ├── ui/
│   │   │   ├── HUDBuilder.ts         # HUD生成
│   │   │   ├── ResultScreenBuilder.ts# 結果画面生成
│   │   │   └── components/           # UI部品
│   │   └── runtime.client.ts         # Flameworkエントリポイント
│   │
│   └── shared/
│       ├── constants/
│       │   ├── GameConfig.ts         # ゲーム設定値
│       │   ├── WeaponConfig.ts       # 武器定義
│       │   └── GimmickConfig.ts      # ギミック定義
│       ├── network.ts                # Flamework Networking定義
│       ├── types/
│       │   ├── GameTypes.ts          # ゲーム関連型
│       │   ├── PlayerTypes.ts        # プレイヤー関連型
│       │   └── CombatTypes.ts        # 戦闘関連型
│       └── builders/
│           ├── MapBuilder.ts         # マップ構造生成
│           ├── WallBuilder.ts        # 壁生成
│           └── PlatformBuilder.ts    # 足場生成（将来用）
│
├── docs/
│   ├── game-design-document.md
│   └── technical-spec.md
│
├── default.project.json              # Rojoプロジェクト設定
├── package.json
├── tsconfig.json
└── README.md
```

---

## 型定義

### ゲーム状態
```typescript
// src/shared/types/GameTypes.ts

export const enum GameState {
    Lobby = "Lobby",
    Playing = "Playing",
    Finished = "Finished",
}

export interface MatchData {
    state: GameState;
    startTime: number;
    winnerId?: number;
    rankings: PlayerRanking[];
}

export interface PlayerRanking {
    playerId: number;
    depth: number;
    finishTime?: number;
}
```

### プレイヤーデータ
```typescript
// src/shared/types/PlayerTypes.ts

export interface PlayerData {
    hp: number;
    maxHp: number;
    depth: number;
    isStunned: boolean;
    stunEndTime: number;
    weaponId: WeaponId;
    boostEndTime: number;
    killCount: number;
}

export const enum WeaponId {
    NormalShot = "NormalShot",
    RapidShot = "RapidShot",
    PowerShot = "PowerShot",
}
```

### 戦闘関連
```typescript
// src/shared/types/CombatTypes.ts

export interface BulletData {
    id: string;
    ownerId: number;
    position: Vector3;
    velocity: Vector3;
    damage: number;
    createdAt: number;
}

export interface DamageInfo {
    targetId: number;
    attackerId: number;
    damage: number;
    newHp: number;
}
```

---

## 設定値

### ゲーム設定
```typescript
// src/shared/constants/GameConfig.ts

export const GameConfig = {
    // 基本設定
    fallSpeed: 50,              // 基本落下速度（studs/s）
    mapDepth: 5000,             // マップ深度（studs）
    mapRadius: 100,             // マップ半径（studs）

    // プレイヤー設定
    maxHp: 3,
    stunDuration: 0.5,          // スタン時間（秒）
    respawnOffset: 200,         // リスポーン時の上昇距離
    horizontalSpeed: 30,        // 水平移動速度（studs/s）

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
    matchRestartDelay: 5,       // マッチ終了後の再開待ち時間
} as const;
```

### 武器設定
```typescript
// src/shared/constants/WeaponConfig.ts

import { WeaponId } from "../types/PlayerTypes";

export interface WeaponStats {
    damage: number;
    cooldown: number;           // 発射間隔（秒）
    bulletSpeed: number;        // 弾速（studs/s）
    bulletSize: number;         // 弾の半径
}

export const WeaponConfig: Record<WeaponId, WeaponStats> = {
    [WeaponId.NormalShot]: {
        damage: 1,
        cooldown: 0.5,
        bulletSpeed: 100,
        bulletSize: 1,
    },
    [WeaponId.RapidShot]: {
        damage: 1,
        cooldown: 0.25,
        bulletSpeed: 120,
        bulletSize: 0.8,
    },
    [WeaponId.PowerShot]: {
        damage: 2,
        cooldown: 1.0,
        bulletSpeed: 80,
        bulletSize: 1.5,
    },
};
```

### ギミック設定
```typescript
// src/shared/constants/GimmickConfig.ts

export const enum GimmickType {
    SpeedBoost = "SpeedBoost",
    SlowZone = "SlowZone",
    DamageTrap = "DamageTrap",
}

export interface GimmickStats {
    type: GimmickType;
    duration?: number;          // 効果時間（該当する場合）
    multiplier?: number;        // 速度倍率（該当する場合）
    damage?: number;            // ダメージ（該当する場合）
    size: Vector3;              // 当たり判定サイズ
    color: Color3;              // 視覚的な色
}

export const GimmickConfig: Record<GimmickType, GimmickStats> = {
    [GimmickType.SpeedBoost]: {
        type: GimmickType.SpeedBoost,
        duration: 2.0,
        multiplier: 1.5,
        size: new Vector3(8, 4, 8),
        color: Color3.fromRGB(0, 255, 100),
    },
    [GimmickType.SlowZone]: {
        type: GimmickType.SlowZone,
        multiplier: 0.5,
        size: new Vector3(15, 10, 15),
        color: Color3.fromRGB(100, 100, 255),
    },
    [GimmickType.DamageTrap]: {
        type: GimmickType.DamageTrap,
        damage: 1,
        size: new Vector3(5, 2, 5),
        color: Color3.fromRGB(255, 50, 50),
    },
};
```

---

## Flamework Networking

```typescript
// src/shared/network.ts

import { Networking } from "@flamework/networking";
import { GameState, PlayerRanking } from "./types/GameTypes";
import { DamageInfo } from "./types/CombatTypes";

interface ServerEvents {
    // クライアントからサーバーへ
    shootRequest(): void;
    moveInput(direction: Vector2): void;
}

interface ClientEvents {
    // サーバーからクライアントへ
    gameStateChanged(state: GameState): void;
    playerDamaged(info: DamageInfo): void;
    playerRespawned(playerId: number, position: Vector3): void;
    playerBoosted(playerId: number, duration: number): void;
    matchEnded(rankings: PlayerRanking[]): void;
    cpuSpawned(cpuId: string, position: Vector3): void;
    cpuDestroyed(cpuId: string, destroyerId: number): void;
    depthUpdated(playerId: number, depth: number): void;
}

interface ServerFunctions {
    // クライアントからサーバーへ（戻り値あり）
    getPlayerData(): PlayerData | undefined;
    getMatchData(): MatchData;
}

export const GlobalEvents = Networking.createEvent<ServerEvents, ClientEvents>();
export const GlobalFunctions = Networking.createFunction<ServerFunctions, {}>();
```

---

## プロシージャルマップ生成

### MapBuilder
```typescript
// src/shared/builders/MapBuilder.ts

import { GameConfig } from "../constants/GameConfig";

export interface MapSection {
    startDepth: number;
    endDepth: number;
    parts: BasePart[];
}

export class MapBuilder {
    private readonly radius = GameConfig.mapRadius;
    private readonly depth = GameConfig.mapDepth;
    private readonly wallThickness = 5;
    private readonly wallSegmentHeight = 100;

    /**
     * 塔全体を生成
     */
    buildTower(parent: Instance): Model {
        const tower = new Instance("Model");
        tower.Name = "Tower";

        // 壁を生成（円筒状）
        this.buildCylindricalWall(tower);

        // 床（ゴール地点）を生成
        this.buildFloor(tower);

        // スタート地点の足場
        this.buildStartPlatform(tower);

        tower.Parent = parent;
        return tower;
    }

    private buildCylindricalWall(parent: Model): void {
        const segments = 12; // 円を12分割
        const angleStep = (math.pi * 2) / segments;

        for (let i = 0; i < segments; i++) {
            const angle = i * angleStep;
            const nextAngle = (i + 1) * angleStep;

            // 壁セグメントの位置計算
            const midAngle = (angle + nextAngle) / 2;
            const x = math.cos(midAngle) * this.radius;
            const z = math.sin(midAngle) * this.radius;

            // 壁セグメントの幅（弧の長さの近似）
            const segmentWidth = 2 * this.radius * math.sin(angleStep / 2);

            // 縦方向のセグメント分割
            const verticalSegments = math.ceil(this.depth / this.wallSegmentHeight);

            for (let j = 0; j < verticalSegments; j++) {
                const y = -(j * this.wallSegmentHeight + this.wallSegmentHeight / 2);

                const wall = new Instance("Part");
                wall.Name = `Wall_${i}_${j}`;
                wall.Size = new Vector3(segmentWidth, this.wallSegmentHeight, this.wallThickness);
                wall.Position = new Vector3(x, y, z);
                wall.Orientation = new Vector3(0, math.deg(midAngle) + 90, 0);
                wall.Anchored = true;
                wall.Material = Enum.Material.SmoothPlastic;
                wall.Color = Color3.fromRGB(80, 80, 90);
                wall.Parent = parent;
            }
        }
    }

    private buildFloor(parent: Model): void {
        const floor = new Instance("Part");
        floor.Name = "GoalFloor";
        floor.Size = new Vector3(this.radius * 2, 5, this.radius * 2);
        floor.Position = new Vector3(0, -this.depth - 2.5, 0);
        floor.Anchored = true;
        floor.Material = Enum.Material.Neon;
        floor.Color = Color3.fromRGB(0, 255, 100);
        floor.Parent = parent;
    }

    private buildStartPlatform(parent: Model): void {
        const platform = new Instance("Part");
        platform.Name = "StartPlatform";
        platform.Size = new Vector3(this.radius * 1.5, 2, this.radius * 1.5);
        platform.Position = new Vector3(0, 5, 0);
        platform.Anchored = true;
        platform.Transparency = 0.5;
        platform.CanCollide = false;
        platform.Material = Enum.Material.ForceField;
        platform.Parent = parent;
    }
}
```

### ギミック配置
```typescript
// src/server/factories/GimmickFactory.ts

import { GimmickConfig, GimmickType, GimmickStats } from "../../shared/constants/GimmickConfig";
import { GameConfig } from "../../shared/constants/GameConfig";

export class GimmickFactory {
    private gimmicks: Map<string, BasePart> = new Map();
    private idCounter = 0;

    /**
     * マップ全体にギミックを配置
     */
    populateMap(parent: Instance): void {
        const depth = GameConfig.mapDepth;
        const radius = GameConfig.mapRadius;

        // 深度に応じてギミックを配置
        // 上部: ブースト多め、下部: トラップ多め
        const gimmickCount = 30;

        for (let i = 0; i < gimmickCount; i++) {
            const depthRatio = i / gimmickCount;
            const gimmickDepth = depth * depthRatio * 0.9 + depth * 0.05;

            // 深度に応じてギミックタイプを決定
            let gimmickType: GimmickType;
            if (depthRatio < 0.3) {
                gimmickType = GimmickType.SpeedBoost;
            } else if (depthRatio < 0.7) {
                gimmickType = math.random() > 0.5 ? GimmickType.SpeedBoost : GimmickType.SlowZone;
            } else {
                gimmickType = math.random() > 0.3 ? GimmickType.DamageTrap : GimmickType.SlowZone;
            }

            // ランダムな位置
            const angle = math.random() * math.pi * 2;
            const distance = math.random() * (radius - 20);
            const x = math.cos(angle) * distance;
            const z = math.sin(angle) * distance;

            this.createGimmick(gimmickType, new Vector3(x, -gimmickDepth, z), parent);
        }
    }

    createGimmick(gimmickType: GimmickType, position: Vector3, parent: Instance): BasePart {
        const config = GimmickConfig[gimmickType];
        const id = `gimmick_${this.idCounter++}`;

        const part = new Instance("Part");
        part.Name = id;
        part.Size = config.size;
        part.Position = position;
        part.Anchored = true;
        part.CanCollide = false;
        part.Transparency = 0.3;
        part.Material = Enum.Material.Neon;
        part.Color = config.color;

        // ギミックタイプをAttributeに保存
        part.SetAttribute("GimmickType", gimmickType);

        part.Parent = parent;
        this.gimmicks.set(id, part);

        return part;
    }

    getGimmick(id: string): BasePart | undefined {
        return this.gimmicks.get(id);
    }

    getAllGimmicks(): BasePart[] {
        return [...this.gimmicks.values()];
    }
}
```

---

## UI生成（コードベース）

```typescript
// src/client/ui/HUDBuilder.ts

export class HUDBuilder {
    private screenGui: ScreenGui;

    constructor(playerGui: PlayerGui) {
        this.screenGui = new Instance("ScreenGui");
        this.screenGui.Name = "GameHUD";
        this.screenGui.ResetOnSpawn = false;
        this.screenGui.Parent = playerGui;
    }

    buildHUD(): {
        hpBar: Frame;
        depthMeter: TextLabel;
        rankDisplay: TextLabel;
        cooldownGauge: Frame;
    } {
        return {
            hpBar: this.createHPBar(),
            depthMeter: this.createDepthMeter(),
            rankDisplay: this.createRankDisplay(),
            cooldownGauge: this.createCooldownGauge(),
        };
    }

    private createHPBar(): Frame {
        const container = new Instance("Frame");
        container.Name = "HPBar";
        container.Size = new UDim2(0, 150, 0, 30);
        container.Position = new UDim2(0, 20, 0, 20);
        container.BackgroundColor3 = Color3.fromRGB(40, 40, 40);
        container.BorderSizePixel = 0;
        container.Parent = this.screenGui;

        // HP表示用の子フレーム（3つ）
        for (let i = 0; i < 3; i++) {
            const hpSegment = new Instance("Frame");
            hpSegment.Name = `HP_${i}`;
            hpSegment.Size = new UDim2(0.3, -2, 1, -4);
            hpSegment.Position = new UDim2(i * 0.33 + 0.01, 0, 0, 2);
            hpSegment.BackgroundColor3 = Color3.fromRGB(0, 255, 100);
            hpSegment.BorderSizePixel = 0;
            hpSegment.Parent = container;

            const corner = new Instance("UICorner");
            corner.CornerRadius = new UDim(0, 4);
            corner.Parent = hpSegment;
        }

        const corner = new Instance("UICorner");
        corner.CornerRadius = new UDim(0, 6);
        corner.Parent = container;

        return container;
    }

    private createDepthMeter(): TextLabel {
        const label = new Instance("TextLabel");
        label.Name = "DepthMeter";
        label.Size = new UDim2(0, 200, 0, 40);
        label.Position = new UDim2(0.5, -100, 0, 20);
        label.BackgroundTransparency = 1;
        label.TextColor3 = Color3.fromRGB(255, 255, 255);
        label.TextSize = 24;
        label.Font = Enum.Font.GothamBold;
        label.Text = "0m / 5000m";
        label.Parent = this.screenGui;

        return label;
    }

    private createRankDisplay(): TextLabel {
        const label = new Instance("TextLabel");
        label.Name = "RankDisplay";
        label.Size = new UDim2(0, 100, 0, 50);
        label.Position = new UDim2(1, -120, 0, 20);
        label.BackgroundTransparency = 1;
        label.TextColor3 = Color3.fromRGB(255, 215, 0);
        label.TextSize = 36;
        label.Font = Enum.Font.GothamBold;
        label.Text = "#1";
        label.Parent = this.screenGui;

        return label;
    }

    private createCooldownGauge(): Frame {
        const container = new Instance("Frame");
        container.Name = "CooldownGauge";
        container.Size = new UDim2(0, 60, 0, 60);
        container.Position = new UDim2(0.5, -30, 1, -100);
        container.BackgroundColor3 = Color3.fromRGB(40, 40, 40);
        container.BorderSizePixel = 0;
        container.Parent = this.screenGui;

        const fill = new Instance("Frame");
        fill.Name = "Fill";
        fill.Size = new UDim2(1, -4, 0, 0); // 高さはスクリプトで制御
        fill.Position = new UDim2(0, 2, 1, -2);
        fill.AnchorPoint = new Vector2(0, 1);
        fill.BackgroundColor3 = Color3.fromRGB(0, 200, 255);
        fill.BorderSizePixel = 0;
        fill.Parent = container;

        const corner1 = new Instance("UICorner");
        corner1.CornerRadius = new UDim(0.5, 0);
        corner1.Parent = container;

        const corner2 = new Instance("UICorner");
        corner2.CornerRadius = new UDim(0, 4);
        corner2.Parent = fill;

        return container;
    }

    updateHP(currentHp: number): void {
        const hpBar = this.screenGui.FindFirstChild("HPBar") as Frame;
        if (!hpBar) return;

        for (let i = 0; i < 3; i++) {
            const segment = hpBar.FindFirstChild(`HP_${i}`) as Frame;
            if (segment) {
                segment.BackgroundColor3 = i < currentHp
                    ? Color3.fromRGB(0, 255, 100)
                    : Color3.fromRGB(60, 60, 60);
            }
        }
    }

    updateDepth(current: number, max: number): void {
        const meter = this.screenGui.FindFirstChild("DepthMeter") as TextLabel;
        if (meter) {
            meter.Text = `${math.floor(current)}m / ${max}m`;
        }
    }

    updateRank(rank: number): void {
        const display = this.screenGui.FindFirstChild("RankDisplay") as TextLabel;
        if (display) {
            display.Text = `#${rank}`;
        }
    }

    updateCooldown(progress: number): void {
        const gauge = this.screenGui.FindFirstChild("CooldownGauge") as Frame;
        const fill = gauge?.FindFirstChild("Fill") as Frame;
        if (fill) {
            fill.Size = new UDim2(1, -4, progress, -4);
        }
    }

    destroy(): void {
        this.screenGui.Destroy();
    }
}
```

---

## 処理フロー

### 1. ゲーム初期化フロー
```
1. サーバー起動
2. MapService: プロシージャルマップ生成
3. GimmickService: ギミック配置
4. GameService: LOBBY状態で待機

5. プレイヤー参加
6. PlayerService: プレイヤーデータ初期化
7. 即座にPLAYING状態へ（途中参加形式）
8. CPUService: CPU生成開始
```

### 2. クライアント初期化フロー
```
1. Flamework起動
2. InputController: 入力バインド
3. UIController: HUD生成
4. CameraController: カメラ設定
5. サーバーからMatchData取得
6. ゲームループ開始
```

### 3. 射撃フロー
```
1. InputController: 射撃入力検出
2. GlobalEvents.shootRequest()送信
3. CombatService: クールダウン確認
4. CombatService: 弾生成
5. CombatService: 当たり判定（Raycast）
6. 命中時: PlayerService経由でダメージ処理
7. GlobalEvents.playerDamaged()送信
8. FXController: エフェクト表示
```

### 4. 勝利判定フロー
```
1. PlayerServiceが深度を監視
2. depth >= mapDepth到達を検出
3. GameService: FINISHED状態へ
4. MatchService: 順位計算
5. GlobalEvents.matchEnded()送信
6. UIController: 結果画面表示
7. 5秒後: 新マッチ開始
```

---

## パフォーマンス最適化

### オブジェクトプール
```typescript
// 弾とCPUはプールで管理
// 生成/破棄のコストを削減

class ObjectPool<T extends Instance> {
    private available: T[] = [];
    private inUse: Set<T> = new Set();

    acquire(): T | undefined {
        const obj = this.available.pop();
        if (obj) {
            this.inUse.add(obj);
        }
        return obj;
    }

    release(obj: T): void {
        if (this.inUse.delete(obj)) {
            this.available.push(obj);
        }
    }
}
```

### 当たり判定最適化
- 弾: サーバーサイドRaycast（1フレーム分の移動距離）
- ギミック: Touched イベント + デバウンス
- CPU: 空間分割（将来的にQuadtree）

### ネットワーク最適化
- 移動入力: 0.05秒間隔でスロットリング
- 深度更新: 10スタッド変化ごとに送信
- 不要なレプリケーション無効化

---

## エラーハンドリング

### 切断対応
```typescript
Players.PlayerRemoving.Connect((player) => {
    // プレイヤーデータクリーンアップ
    PlayerService.removePlayer(player);
    // マッチから除外
    MatchService.removeFromMatch(player);
});
```

### 不正対策（将来実装）
- 移動速度サーバーサイド検証
- 射撃間隔サーバーサイド検証
- 深度進行の妥当性チェック

---

## 開発環境セットアップ

### 必要なパッケージ
```json
{
    "devDependencies": {
        "@rbxts/compiler-types": "^2.3.0",
        "@rbxts/types": "^1.0.0",
        "roblox-ts": "^2.3.0",
        "typescript": "^5.0.0"
    },
    "dependencies": {
        "@rbxts/services": "^1.5.0",
        "@flamework/core": "^1.2.0",
        "@flamework/components": "^1.2.0",
        "@flamework/networking": "^1.2.0"
    }
}
```

### Rojoプロジェクト設定
```json
{
    "name": "destroy-noob-in-the-sky",
    "tree": {
        "$className": "DataModel",
        "ServerScriptService": {
            "$className": "ServerScriptService",
            "TS": {
                "$path": "out/server"
            }
        },
        "ReplicatedStorage": {
            "$className": "ReplicatedStorage",
            "TS": {
                "$path": "out/shared"
            }
        },
        "StarterPlayer": {
            "$className": "StarterPlayer",
            "StarterPlayerScripts": {
                "$className": "StarterPlayerScripts",
                "TS": {
                    "$path": "out/client"
                }
            }
        },
        "Workspace": {
            "$className": "Workspace",
            "$properties": {
                "Gravity": 0
            }
        },
        "Lighting": {
            "$className": "Lighting",
            "$properties": {
                "Ambient": [0.3, 0.3, 0.4],
                "Brightness": 2,
                "ColorShift_Top": [0.1, 0.1, 0.2]
            }
        }
    }
}
```
