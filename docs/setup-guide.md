# roblox-ts + Flamework 環境構築ガイド

TypeScript で Roblox ゲームを開発するための環境構築手順です。
このガイドでは roblox-ts と Flamework フレームワークを使ったプロジェクトのセットアップ方法を説明します。

---

## 前提条件

以下のツールが事前にインストールされている必要があります。

| ツール | 用途 | インストール方法 |
|--------|------|-----------------|
| **Node.js** (v18以上) | TypeScript のビルド環境 | [https://nodejs.org/](https://nodejs.org/) |
| **Roblox Studio** | ゲームの実行・テスト | [https://create.roblox.com/](https://create.roblox.com/) |
| **Rojo** (v7) | コードを Roblox Studio に同期 | 下記参照 |
| **VSCode**（推奨） | コードエディタ | [https://code.visualstudio.com/](https://code.visualstudio.com/) |

### Node.js のインストール確認

ターミナルで以下を実行して、バージョンが表示されれば OK です。

```bash
node -v   # v18.x.x 以上
npm -v    # 9.x.x 以上
```

### Rojo のインストール

#### 方法 1: Aftman を使う（推奨）

```bash
# Aftman のインストール（まだの場合）
# https://github.com/LPGhatguy/aftman

aftman add rojo-rbx/rojo@7
```

#### 方法 2: Foreman を使う

```bash
foreman install
```

#### 方法 3: GitHub Releases から直接ダウンロード

[https://github.com/rojo-rbx/rojo/releases](https://github.com/rojo-rbx/rojo/releases) から OS に合ったバイナリをダウンロードしてパスを通してください。

#### インストール確認

```bash
rojo --version  # 7.x.x
```

### Rojo プラグイン（Roblox Studio 側）

Roblox Studio に Rojo プラグインをインストールする必要があります。

1. Roblox Studio を開く
2. **Plugins** タブ → **Manage Plugins**
3. 「Rojo」で検索してインストール
4. または [https://www.roblox.com/library/13916111004/Rojo-7](https://www.roblox.com/library/13916111004/Rojo-7) から直接取得

---

## プロジェクトのセットアップ

### 1. リポジトリのクローン

```bash
git clone <リポジトリURL>
cd <プロジェクトフォルダ>
```

### 2. 依存パッケージのインストール

```bash
npm install
```

以下のパッケージがインストールされます。

**本番依存（dependencies）:**
| パッケージ | バージョン | 用途 |
|-----------|-----------|------|
| `@flamework/core` | 1.2.4 | サービス/コントローラーのDIフレームワーク |
| `@flamework/networking` | 1.2.4 | ネットワーク通信（RemoteEvent管理） |
| `@rbxts/services` | ^1.5.5 | Roblox サービスの型安全なアクセス |

**開発依存（devDependencies）:**
| パッケージ | バージョン | 用途 |
|-----------|-----------|------|
| `roblox-ts` | 2.2.0 | TypeScript → Luau コンパイラ |
| `@rbxts/compiler-types` | 2.2.0-types.0 | roblox-ts のコンパイラ型定義 |
| `@rbxts/types` | ^1.0.813 | Roblox API の型定義 |
| `rbxts-transformer-flamework` | ^1.2.4 | Flamework のデコレータ変換 |
| `typescript` | ^5.5.4 | TypeScript コンパイラ |

> **重要:** roblox-ts と Flamework のバージョンは固定です。`^` がついていないバージョンは変更しないでください（理由は後述の「トラブルシューティング」参照）。

### 3. ビルド

```bash
npm run build
```

初回ビルド時に以下の警告が出ますが、**無視して問題ありません**。

```
[Flamework]: TypeScript version differs
[Flamework]: Flamework: v5.9.3, roblox-ts: v5.2.2
[Flamework]: Flamework will switch to v5.2.2, ...
```

ビルドが成功すると以下が生成されます:
- `out/` - コンパイルされた Luau コード
- `include/` - roblox-ts ランタイムライブラリ

### 4. Rojo の起動と Roblox Studio への同期

**ターミナル 1: Rojo サーバー起動**

```bash
rojo serve
```

> `rojo serve` は常時起動しておく必要があります。ファイルの変更を検知して自動で Studio に反映します。

**Roblox Studio 側:**

1. Roblox Studio で **File → New** で新しい Place を作成
2. **Plugins** タブの **Rojo** をクリック
3. **Connect** ボタンをクリック
4. 「Connected!」と表示されれば同期完了

### 5. テスト実行

Studio 上部の **Play**（▶）ボタンをクリックしてゲームを実行します。

---

## 開発ワークフロー

日常的な開発は以下の流れで行います。

```
ターミナル 1                    ターミナル 2
─────────────────               ─────────────────
npm run watch                   rojo serve
（TypeScript を監視＆自動ビルド）  （Studio へ自動同期）
```

1. **ターミナル 1** で `npm run watch` を実行（ファイル保存時に自動ビルド）
2. **ターミナル 2** で `rojo serve` を実行
3. Roblox Studio で Rojo に接続
4. VSCode でコードを編集 → 保存 → 自動で Studio に反映
5. Studio で **Play** してテスト

---

## プロジェクト構成

```
プロジェクトルート/
├── src/                          # TypeScript ソースコード
│   ├── server/                   # サーバー側コード
│   │   ├── runtime.server.ts     # サーバー起動エントリポイント
│   │   └── services/             # Flamework サービス（サーバーロジック）
│   ├── client/                   # クライアント側コード
│   │   ├── runtime.client.ts     # クライアント起動エントリポイント
│   │   ├── controllers/          # Flamework コントローラー（クライアントロジック）
│   │   └── ui/                   # UI 構築クラス
│   └── shared/                   # サーバー・クライアント共通コード
│       ├── network.ts            # RemoteEvent 通信定義
│       ├── constants/            # ゲーム定数
│       ├── types/                # 型定義
│       └── builders/             # マップ生成等
├── out/                          # ビルド出力（git管理外）
├── include/                      # roblox-ts ランタイム（git管理外）
├── node_modules/                 # npm パッケージ（git管理外）
├── package.json                  # プロジェクト設定・依存関係
├── tsconfig.json                 # TypeScript 設定
└── default.project.json          # Rojo プロジェクト設定
```

### 重要な設定ファイル

#### `default.project.json`（Rojo設定）

このファイルは、ファイルシステムのフォルダと Roblox Studio の Explorer ツリーのマッピングを定義します。

| ファイルシステム | Roblox Studio 上の場所 |
|-----------------|----------------------|
| `out/server/` | `ServerScriptService.TS` |
| `out/client/` | `StarterPlayer.StarterPlayerScripts.TS` |
| `out/shared/` | `ReplicatedStorage.TS` |
| `include/RuntimeLib.lua` | `ReplicatedStorage.rbxts_include.RuntimeLib` |
| `node_modules/@rbxts/` | `ReplicatedStorage.rbxts_include.node_modules.@rbxts` |
| `node_modules/@flamework/` | `ReplicatedStorage.rbxts_include.node_modules.@flamework` |

#### `tsconfig.json`（TypeScript設定）

- `plugins` に `rbxts-transformer-flamework` を指定（Flameworkのデコレータ変換に必須）
- `typeRoots` に `@rbxts` と `@flamework` の両方を指定
- パスエイリアス: `@server/*`, `@client/*`, `@shared/*`

---

## Flamework の基本

### サービス（サーバー側）

```typescript
import { Service, OnStart } from "@flamework/core";

@Service()
export class MyService implements OnStart {
    onStart() {
        print("サービスが起動しました");
    }
}
```

### コントローラー（クライアント側）

```typescript
import { Controller, OnStart } from "@flamework/core";

@Controller()
export class MyController implements OnStart {
    onStart() {
        print("コントローラーが起動しました");
    }
}
```

### エントリポイント

サーバー側 (`src/server/runtime.server.ts`):
```typescript
import { Flamework } from "@flamework/core";
Flamework.addPaths("src/server/services");
Flamework.addPaths("src/shared");
Flamework.ignite();
```

クライアント側 (`src/client/runtime.client.ts`):
```typescript
import { Flamework } from "@flamework/core";
Flamework.addPaths("src/client/controllers");
Flamework.addPaths("src/shared");
Flamework.ignite();
```

> `addPaths` に指定したフォルダ内の `@Service()` / `@Controller()` デコレータ付きクラスが自動的に検出・起動されます。

---

## トラブルシューティング

### ビルドエラー: `Flamework cannot be built in a dirty environment`

tsbuildinfo ファイルを削除して再ビルドしてください。

```bash
rm -rf out/tsconfig.tsbuildinfo
npm run build
```

### ランタイムエラー: `attempt to call a nil value`

**原因:** roblox-ts と Flamework のバージョン不一致。

Flamework のコンパイル済みコードと roblox-ts のランタイムが異なるバージョンを想定しています。

**解決方法:** 以下のバージョンの組み合わせを守ってください。

| パッケージ | バージョン |
|-----------|-----------|
| `roblox-ts` | 2.2.0 |
| `@rbxts/compiler-types` | 2.2.0-types.0 |
| `@flamework/core` | 1.2.4 |
| `@flamework/networking` | 1.2.4 |
| `rbxts-transformer-flamework` | 1.2.4 |

```bash
rm -rf node_modules package-lock.json out include
npm install
npm run build
```

### Rojo 同期後に Studio で重複フォルダが表示される

古い Place ファイルにキャッシュが残っている場合があります。

**解決方法:**
1. Studio で **File → New** で新しい Place を作成
2. Rojo プラグインで再接続

### Rojo に接続できない

```bash
# Rojo が起動しているか確認
rojo --version

# ポートが使われていないか確認
lsof -i :34872
```

### `npm install` でバージョンエラーが出る

`package-lock.json` を削除して再インストールしてください。

```bash
rm package-lock.json
npm install
```

---

## 参考リンク

| リソース | URL |
|---------|-----|
| roblox-ts 公式ドキュメント | [https://roblox-ts.com/](https://roblox-ts.com/) |
| Flamework 公式ドキュメント | [https://flamework.fireboltofdeath.dev/](https://flamework.fireboltofdeath.dev/) |
| Rojo 公式ドキュメント | [https://rojo.space/](https://rojo.space/) |
| Roblox Creator Hub | [https://create.roblox.com/docs](https://create.roblox.com/docs) |
