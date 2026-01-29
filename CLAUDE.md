# Noob Skyfall - プロジェクトガイド

## ゲーム概要
「Noob Skyfall」は Roblox 向けの垂直落下シューティングレースゲーム。
プレイヤーは円筒形の塔の上（Y=5000）からスタートし、下方向に射撃しながら落下。最初にゴール（Y=0）に到達した者が勝利。

### コアルール
- 4〜8人マルチプレイ（ソロも対応）
- 1ラウンド 2〜3分
- HP3、被弾でスタン、HP0で少し上にリスポーン
- CPU敵は攻撃しない。撃破するとスピードブースト獲得
- ギミック: スピードブースト、スロウゾーン、ダメージトラップ

## 技術スタック
- **言語**: TypeScript (roblox-ts v2.2.0)
- **フレームワーク**: Flamework v1.2.4
- **トランスフォーマー**: rbxts-transformer-flamework v1.2.4
- **同期**: Rojo
- **UI**: 素の ScreenGui（Roact不使用、コード生成）

### 重要なバージョン制約
- roblox-ts は **v2.2.0** を使用（v2.3.0/v3.0.0はFlameworkと非互換）
- @flamework/core と @flamework/networking は **1.2.4** 固定（1.3.0以降はroblox-ts v3専用）
- @rbxts/compiler-types は **2.2.0-types.0**

## ビルド・開発コマンド
```bash
cd /Users/papillon/Documents/Github/destroy-noob-in-the-sky

npm run build     # 1回ビルド
npm run watch     # ファイル変更を監視して自動ビルド
rojo serve        # Rojo同期サーバー起動（別ターミナル）
```

## ディレクトリ構成
```
src/
├── server/
│   ├── runtime.server.ts          # サーバー起動エントリポイント（Flamework.ignite）
│   └── services/
│       ├── MapService.ts          # マップ生成・ゴールトリガー管理
│       ├── PlayerService.ts       # プレイヤーデータ・落下ロジック・ダメージ処理
│       └── GameService.ts         # ゲーム状態管理・勝利判定・マッチ再開
├── client/
│   ├── runtime.client.ts          # クライアント起動エントリポイント
│   ├── controllers/
│   │   ├── InputController.ts     # WASD移動・スペース/クリック射撃入力
│   │   ├── CameraController.ts    # 後方上からの第三者視点カメラ
│   │   └── UIController.ts        # HUD表示・ゲーム状態イベント処理
│   └── ui/
│       └── HUDBuilder.ts          # HP・深度メーター・ブースト・結果画面UI生成
└── shared/
    ├── network.ts                 # RemoteEvent管理（直接RemoteEvent方式）
    ├── constants/
    │   └── GameConfig.ts          # ゲーム定数（速度・マップサイズ・HP等）
    ├── types/
    │   ├── GameTypes.ts           # GameState列挙・PlayerRanking・MatchData型
    │   └── PlayerTypes.ts         # WeaponId列挙・PlayerData型
    └── builders/
        └── MapBuilder.ts          # 円筒形マップの手続き生成
```

## マップ座標系
- **スタート**: Y = 5000（spawnHeight）
- **ゴール**: Y = 0（GoalFloor）
- **壁**: Y=5000 から Y=0 まで円筒形に配置（16分割 × 10段）
- **半径**: 100 studs
- プレイヤーは上から下に落下する

## 通信方式
Flamework Networking は API互換の問題があったため、直接 RemoteEvent を使用。
- `ServerRemotes`: サーバー→クライアント通知
- `ClientRemotes`: クライアント→サーバーリクエスト

## 開発フェーズ
- [x] Phase 0: プロジェクトセットアップ
- [x] Phase 1: MVP（落下・移動・マップ・勝利判定・基本UI）
- [ ] Phase 2: 射撃システム / ダメージ・リスポーン / CPU敵
- [ ] Phase 3: ギミック（ブースト・スロウ・トラップ）/ 武器バリエーション
- [ ] Phase 4: ポリッシュ（ビジュアル・サウンド・バランス調整）

## トラブルシューティング
- **Flamework ignite エラー**: roblox-ts と Flamework のバージョン不一致が原因。必ず v2.2.0 系で統一する
- **tsbuildinfo エラー**: `rm -rf out/tsconfig.tsbuildinfo` でクリーンビルド
- **Rojo重複フォルダ**: 新しいPlaceを File → New で作成して再接続
- **TypeScript version differs 警告**: 無視して問題なし
