import { PlayerRanking } from "../../shared/types/GameTypes";

export class HUDBuilder {
	private screenGui: ScreenGui;
	private hpBar?: Frame;
	private depthMeter?: TextLabel;
	private boostIndicator?: Frame;
	private resultScreen?: Frame;

	constructor(playerGui: PlayerGui) {
		this.screenGui = new Instance("ScreenGui");
		this.screenGui.Name = "GameHUD";
		this.screenGui.ResetOnSpawn = false;
		this.screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling;
		this.screenGui.Parent = playerGui;
	}

	buildHUD(): void {
		this.hpBar = this.createHPBar();
		this.depthMeter = this.createDepthMeter();
		this.boostIndicator = this.createBoostIndicator();
		this.resultScreen = this.createResultScreen();
	}

	private createHPBar(): Frame {
		const container = new Instance("Frame");
		container.Name = "HPBar";
		container.Size = new UDim2(0, 150, 0, 30);
		container.Position = new UDim2(0, 20, 0, 20);
		container.BackgroundColor3 = Color3.fromRGB(40, 40, 40);
		container.BorderSizePixel = 0;
		container.Parent = this.screenGui;

		// 角丸
		const corner = new Instance("UICorner");
		corner.CornerRadius = new UDim(0, 6);
		corner.Parent = container;

		// HP表示用の子フレーム（3つ）
		for (let i = 0; i < 3; i++) {
			const hpSegment = new Instance("Frame");
			hpSegment.Name = `HP_${i}`;
			hpSegment.Size = new UDim2(0.3, -4, 1, -8);
			hpSegment.Position = new UDim2(i * 0.333 + 0.0165, 0, 0, 4);
			hpSegment.BackgroundColor3 = Color3.fromRGB(0, 255, 100);
			hpSegment.BorderSizePixel = 0;
			hpSegment.Parent = container;

			const segmentCorner = new Instance("UICorner");
			segmentCorner.CornerRadius = new UDim(0, 4);
			segmentCorner.Parent = hpSegment;
		}

		return container;
	}

	private createDepthMeter(): TextLabel {
		const label = new Instance("TextLabel");
		label.Name = "DepthMeter";
		label.Size = new UDim2(0, 250, 0, 50);
		label.Position = new UDim2(0.5, -125, 0, 20);
		label.BackgroundTransparency = 1;
		label.TextColor3 = Color3.fromRGB(255, 255, 255);
		label.TextSize = 28;
		label.Font = Enum.Font.GothamBold;
		label.Text = "0m / 5000m";
		label.TextStrokeTransparency = 0.5;
		label.Parent = this.screenGui;

		return label;
	}

	private createBoostIndicator(): Frame {
		const indicator = new Instance("Frame");
		indicator.Name = "BoostIndicator";
		indicator.Size = new UDim2(0, 100, 0, 30);
		indicator.Position = new UDim2(0.5, -50, 0, 80);
		indicator.BackgroundColor3 = Color3.fromRGB(255, 200, 0);
		indicator.BorderSizePixel = 0;
		indicator.Visible = false;
		indicator.Parent = this.screenGui;

		const corner = new Instance("UICorner");
		corner.CornerRadius = new UDim(0, 15);
		corner.Parent = indicator;

		const label = new Instance("TextLabel");
		label.Name = "Label";
		label.Size = new UDim2(1, 0, 1, 0);
		label.BackgroundTransparency = 1;
		label.TextColor3 = Color3.fromRGB(0, 0, 0);
		label.TextSize = 18;
		label.Font = Enum.Font.GothamBold;
		label.Text = "BOOST!";
		label.Parent = indicator;

		return indicator;
	}

	private createResultScreen(): Frame {
		const screen = new Instance("Frame");
		screen.Name = "ResultScreen";
		screen.Size = new UDim2(0, 400, 0, 300);
		screen.Position = new UDim2(0.5, -200, 0.5, -150);
		screen.BackgroundColor3 = Color3.fromRGB(30, 30, 40);
		screen.BorderSizePixel = 0;
		screen.Visible = false;
		screen.Parent = this.screenGui;

		const corner = new Instance("UICorner");
		corner.CornerRadius = new UDim(0, 12);
		corner.Parent = screen;

		// タイトル
		const title = new Instance("TextLabel");
		title.Name = "Title";
		title.Size = new UDim2(1, 0, 0, 60);
		title.Position = new UDim2(0, 0, 0, 0);
		title.BackgroundTransparency = 1;
		title.TextColor3 = Color3.fromRGB(255, 255, 255);
		title.TextSize = 32;
		title.Font = Enum.Font.GothamBold;
		title.Text = "MATCH ENDED";
		title.Parent = screen;

		// ランキングコンテナ
		const rankingContainer = new Instance("Frame");
		rankingContainer.Name = "RankingContainer";
		rankingContainer.Size = new UDim2(1, -40, 1, -80);
		rankingContainer.Position = new UDim2(0, 20, 0, 70);
		rankingContainer.BackgroundTransparency = 1;
		rankingContainer.Parent = screen;

		const listLayout = new Instance("UIListLayout");
		listLayout.SortOrder = Enum.SortOrder.LayoutOrder;
		listLayout.Padding = new UDim(0, 5);
		listLayout.Parent = rankingContainer;

		return screen;
	}

	updateHP(currentHp: number): void {
		if (!this.hpBar) return;

		for (let i = 0; i < 3; i++) {
			const segment = this.hpBar.FindFirstChild(`HP_${i}`) as Frame | undefined;
			if (segment) {
				segment.BackgroundColor3 =
					i < currentHp ? Color3.fromRGB(0, 255, 100) : Color3.fromRGB(60, 60, 60);
			}
		}
	}

	updateDepth(current: number, max: number): void {
		if (!this.depthMeter) return;
		this.depthMeter.Text = `${math.floor(current)}m / ${max}m`;
	}

	setBoostIndicator(visible: boolean): void {
		if (!this.boostIndicator) return;
		this.boostIndicator.Visible = visible;
	}

	showResultScreen(rankings: PlayerRanking[], isWinner: boolean): void {
		if (!this.resultScreen) return;

		// タイトル更新
		const title = this.resultScreen.FindFirstChild("Title") as TextLabel;
		if (title) {
			title.Text = isWinner ? "YOU WIN!" : "MATCH ENDED";
			title.TextColor3 = isWinner ? Color3.fromRGB(255, 215, 0) : Color3.fromRGB(255, 255, 255);
		}

		// ランキング表示
		const container = this.resultScreen.FindFirstChild("RankingContainer") as Frame;
		if (container) {
			// 既存のエントリをクリア
			for (const child of container.GetChildren()) {
				if (child.IsA("Frame")) {
					child.Destroy();
				}
			}

			// ランキングエントリを作成
			for (let i = 0; i < rankings.size(); i++) {
				const ranking = rankings[i];
				if (!ranking) continue;

				const entry = new Instance("Frame");
				entry.Name = `Rank_${i}`;
				entry.Size = new UDim2(1, 0, 0, 30);
				entry.BackgroundColor3 = i === 0 ? Color3.fromRGB(255, 215, 0) : Color3.fromRGB(50, 50, 60);
				entry.BackgroundTransparency = i === 0 ? 0.3 : 0.5;
				entry.BorderSizePixel = 0;
				entry.LayoutOrder = i;
				entry.Parent = container;

				const entryCorner = new Instance("UICorner");
				entryCorner.CornerRadius = new UDim(0, 4);
				entryCorner.Parent = entry;

				const rankLabel = new Instance("TextLabel");
				rankLabel.Size = new UDim2(0, 30, 1, 0);
				rankLabel.Position = new UDim2(0, 5, 0, 0);
				rankLabel.BackgroundTransparency = 1;
				rankLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
				rankLabel.TextSize = 18;
				rankLabel.Font = Enum.Font.GothamBold;
				rankLabel.Text = `#${i + 1}`;
				rankLabel.TextXAlignment = Enum.TextXAlignment.Left;
				rankLabel.Parent = entry;

				const nameLabel = new Instance("TextLabel");
				nameLabel.Size = new UDim2(0.5, -40, 1, 0);
				nameLabel.Position = new UDim2(0, 40, 0, 0);
				nameLabel.BackgroundTransparency = 1;
				nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255);
				nameLabel.TextSize = 16;
				nameLabel.Font = Enum.Font.Gotham;
				nameLabel.Text = ranking.displayName;
				nameLabel.TextXAlignment = Enum.TextXAlignment.Left;
				nameLabel.Parent = entry;

				const depthLabel = new Instance("TextLabel");
				depthLabel.Size = new UDim2(0.3, 0, 1, 0);
				depthLabel.Position = new UDim2(0.7, 0, 0, 0);
				depthLabel.BackgroundTransparency = 1;
				depthLabel.TextColor3 = Color3.fromRGB(200, 200, 200);
				depthLabel.TextSize = 14;
				depthLabel.Font = Enum.Font.Gotham;
				depthLabel.Text = `${math.floor(ranking.depth)}m`;
				depthLabel.TextXAlignment = Enum.TextXAlignment.Right;
				depthLabel.Parent = entry;
			}
		}

		this.resultScreen.Visible = true;
	}

	hideResultScreen(): void {
		if (!this.resultScreen) return;
		this.resultScreen.Visible = false;
	}

	destroy(): void {
		this.screenGui.Destroy();
	}
}
