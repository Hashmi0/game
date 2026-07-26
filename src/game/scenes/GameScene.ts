import Phaser from "phaser";
import { BubbleGrid } from "../BubbleGrid";
import { storage } from "../StorageService";
import {
  BOARD_LEFT,
  BOARD_TOP,
  BUBBLE_RADIUS,
  DANGER_Y,
  GAME_WIDTH,
  LAUNCHER_X,
  LAUNCHER_Y,
  REEF_COLORS,
  SHOT_SPEED,
  TEXT_STYLE,
} from "../constants";
import type { GridCell, RunStatus } from "../types";
import { addOceanBackdrop, addTextButton } from "../ui";

interface Projectile {
  circle: Phaser.GameObjects.Arc;
  symbol: Phaser.GameObjects.Text;
  color: number;
  velocity: Phaser.Math.Vector2;
  banked: boolean;
}

export class GameScene extends Phaser.Scene {
  private grid = new BubbleGrid();
  private bubbleViews: Phaser.GameObjects.Container[] = [];
  private aimGraphics?: Phaser.GameObjects.Graphics;
  private projectile?: Projectile;
  private currentColor = 0;
  private nextColor = 0;
  private currentPreview?: Phaser.GameObjects.Container;
  private nextPreview?: Phaser.GameObjects.Container;
  private score = 0;
  private highScore = 0;
  private missesRemaining = 5;
  private rowsAdded = 0;
  private combo = 0;
  private status: RunStatus = "playing";
  private isAiming = false;
  private aimPoint = new Phaser.Math.Vector2(LAUNCHER_X, LAUNCHER_Y - 140);
  private scoreText?: Phaser.GameObjects.Text;
  private bestText?: Phaser.GameObjects.Text;
  private missText?: Phaser.GameObjects.Text;
  private depthText?: Phaser.GameObjects.Text;
  private warningLine?: Phaser.GameObjects.Graphics;
  private projectileAge = 0;
  private readonly handlePointerCancel = (event: PointerEvent): void => {
    event.preventDefault();
    this.releaseAim();
  };

  constructor() {
    super("game");
  }

  create(): void {
    this.resetRun();
    addOceanBackdrop(this);
    this.createBoardFrame();
    this.createHud();
    this.seedBoard();
    this.chooseNextColors();
    this.renderGrid();
    this.createLauncher();
    this.createInput();
    this.drawAimGuide();
    this.game.canvas.addEventListener("pointercancel", this.handlePointerCancel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    });
  }

  update(_time: number, delta: number): void {
    if (this.status !== "playing" || !this.projectile) return;
    this.projectileAge += delta;
    if (this.projectileAge > 4000) {
      this.recoverFromIncompleteShot();
      return;
    }
    this.updateProjectile(delta / 1000);
  }

  private resetRun(): void {
    this.grid.clear();
    this.bubbleViews = [];
    this.projectile = undefined;
    this.score = 0;
    this.highScore = storage.getHighScore();
    this.missesRemaining = 5;
    this.rowsAdded = 0;
    this.combo = 0;
    this.status = "playing";
    this.isAiming = false;
    this.projectileAge = 0;
  }

  private createBoardFrame(): void {
    const panel = this.add.graphics();
    panel.fillStyle(0x032f45, 0.58);
    panel.fillRoundedRect(14, 92, 422, 580, 24);
    panel.lineStyle(2, 0xb7fff0, 0.16);
    panel.strokeRoundedRect(14, 92, 422, 580, 24);

    this.warningLine = this.add.graphics();
    this.drawDangerLine(false);

    const caustic = this.add.rectangle(225, 103, 405, 5, 0xc9fff5, 0.35);
    this.tweens.add({
      targets: caustic,
      alpha: 0.08,
      scaleX: 0.84,
      duration: 1900,
      yoyo: true,
      repeat: -1,
    });
  }

  private createHud(): void {
    this.scoreText = this.add.text(24, 25, "0", {
      ...TEXT_STYLE,
      fontSize: "28px",
      fontStyle: "bold",
    });
    this.add.text(24, 57, "SCORE", {
      ...TEXT_STYLE,
      fontSize: "11px",
      color: "#9edbd4",
      letterSpacing: 2,
    });

    this.bestText = this.add.text(225, 29, `BEST ${this.highScore.toLocaleString()}`, {
      ...TEXT_STYLE,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#c9fff5",
    }).setOrigin(0.5, 0);

    this.depthText = this.add.text(426, 25, "0m", {
      ...TEXT_STYLE,
      fontSize: "22px",
      fontStyle: "bold",
      color: "#ffd166",
    }).setOrigin(1, 0);
    this.add.text(426, 55, "DEPTH", {
      ...TEXT_STYLE,
      fontSize: "11px",
      color: "#9edbd4",
      letterSpacing: 2,
    }).setOrigin(1, 0);

    this.missText = this.add.text(225, 76, "", {
      ...TEXT_STYLE,
      fontSize: "12px",
      fontStyle: "bold",
      color: "#d7fff6",
    }).setOrigin(0.5);
    this.updateHud();

    const pause = this.add.text(407, 73, "Ⅱ", {
      ...TEXT_STYLE,
      fontSize: "20px",
      fontStyle: "bold",
      color: "#d7fff6",
      backgroundColor: "#07506a",
      padding: { x: 11, y: 7 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    pause.on("pointerdown", () => this.showPause());
  }

  private seedBoard(): void {
    const colors = this.availableColors();
    for (let row = 0; row < 6; row += 1) {
      const columns = row % 2 === 0 ? 9 : 8;
      for (let col = 0; col < columns; col += 1) {
        if (row > 3 && Math.random() < 0.18) continue;
        this.grid.set({
          row,
          col,
          color: Phaser.Utils.Array.GetRandom(colors),
        });
      }
    }
  }

  private createLauncher(): void {
    this.add.circle(LAUNCHER_X, LAUNCHER_Y + 6, 47, 0x021f2d, 0.72)
      .setStrokeStyle(3, 0x85e8da, 0.35);
    this.add.rectangle(LAUNCHER_X, LAUNCHER_Y - 20, 11, 78, 0xa6eee2, 0.4)
      .setOrigin(0.5, 1)
      .setAngle(0);
    this.add.text(52, 706, "NEXT", {
      ...TEXT_STYLE,
      fontSize: "10px",
      fontStyle: "bold",
      color: "#9edbd4",
      letterSpacing: 2,
    }).setOrigin(0.5);
    this.refreshPreviews();
  }

  private createInput(): void {
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (this.status !== "playing" || this.projectile || pointer.y < 100) return;
      this.isAiming = true;
      this.setAim(pointer.x, pointer.y);
    });
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!this.isAiming || this.projectile) return;
      this.setAim(pointer.x, pointer.y);
    });
    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (!this.isAiming || this.projectile || this.status !== "playing") return;
      this.setAim(pointer.x, pointer.y);
      this.releaseAim();
    });
    this.input.on("pointerupoutside", () => this.releaseAim());
    this.input.on("gameout", () => {
      if (this.isAiming) this.releaseAim();
    });

    this.input.keyboard?.on("keydown-LEFT", () => this.nudgeAim(-0.08));
    this.input.keyboard?.on("keydown-RIGHT", () => this.nudgeAim(0.08));
    this.input.keyboard?.on("keydown-SPACE", () => {
      if (!this.projectile && this.status === "playing") this.fire();
    });
    this.input.keyboard?.on("keydown-ESC", () => this.showPause());
  }

  private setAim(x: number, y: number): void {
    const vector = new Phaser.Math.Vector2(x - LAUNCHER_X, y - LAUNCHER_Y);
    if (vector.lengthSq() < 1) return;
    vector.normalize();
    vector.y = Math.min(vector.y, -0.28);
    vector.x = Phaser.Math.Clamp(vector.x, -0.96, 0.96);
    vector.normalize();
    this.aimPoint.set(LAUNCHER_X + vector.x * 180, LAUNCHER_Y + vector.y * 180);
    this.drawAimGuide();
  }

  private nudgeAim(delta: number): void {
    const vector = new Phaser.Math.Vector2(
      this.aimPoint.x - LAUNCHER_X,
      this.aimPoint.y - LAUNCHER_Y,
    ).normalize().rotate(delta);
    if (vector.y > -0.28) return;
    this.aimPoint.set(LAUNCHER_X + vector.x * 180, LAUNCHER_Y + vector.y * 180);
    this.drawAimGuide();
  }

  private drawAimGuide(): void {
    this.aimGraphics?.destroy();
    this.aimGraphics = this.add.graphics().setDepth(4);
    const vector = new Phaser.Math.Vector2(
      this.aimPoint.x - LAUNCHER_X,
      this.aimPoint.y - LAUNCHER_Y,
    ).normalize();

    let x = LAUNCHER_X;
    let y = LAUNCHER_Y - 35;
    let dx = vector.x;
    const dy = vector.y;
    let banked = false;

    for (let index = 0; index < 18; index += 1) {
      x += dx * 20;
      y += dy * 20;
      if (x <= BOARD_LEFT + BUBBLE_RADIUS || x >= GAME_WIDTH - BOARD_LEFT - BUBBLE_RADIUS) {
        dx *= -1;
        banked = true;
        x = Phaser.Math.Clamp(
          x,
          BOARD_LEFT + BUBBLE_RADIUS,
          GAME_WIDTH - BOARD_LEFT - BUBBLE_RADIUS,
        );
      }
      if (y <= BOARD_TOP + BUBBLE_RADIUS || (banked && index > 15)) break;
      this.aimGraphics.fillStyle(0xe8fff9, 0.28 + index * 0.02);
      this.aimGraphics.fillCircle(x, y, index % 3 === 0 ? 3.3 : 2.2);
    }
  }

  private fire(): void {
    const direction = new Phaser.Math.Vector2(
      this.aimPoint.x - LAUNCHER_X,
      this.aimPoint.y - LAUNCHER_Y,
    ).normalize();
    if (direction.y > -0.25) return;

    const circle = this.add.circle(
      LAUNCHER_X,
      LAUNCHER_Y - 38,
      BUBBLE_RADIUS,
      REEF_COLORS[this.currentColor].value,
    ).setStrokeStyle(3, 0xffffff, 0.58).setDepth(8);
    const symbol = this.add.text(
      circle.x,
      circle.y,
      REEF_COLORS[this.currentColor].symbol,
      { ...TEXT_STYLE, fontSize: "14px", color: "#07384a" },
    ).setOrigin(0.5).setAlpha(0.65).setDepth(10);

    this.projectile = {
      circle,
      symbol,
      color: this.currentColor,
      velocity: direction.scale(SHOT_SPEED),
      banked: false,
    };
    this.projectileAge = 0;
    this.currentPreview?.setVisible(false);
    this.aimGraphics?.setVisible(false);
  }

  private releaseAim(): void {
    if (!this.isAiming || this.projectile || this.status !== "playing") return;
    this.isAiming = false;
    this.fire();
  }

  private recoverFromIncompleteShot(): void {
    this.projectile?.circle.destroy();
    this.projectile?.symbol.destroy();
    this.projectile = undefined;
    this.projectileAge = 0;
    this.isAiming = false;
    this.currentPreview?.setVisible(true);
    this.drawAimGuide();
  }

  private updateProjectile(delta: number): void {
    const shot = this.projectile;
    if (!shot) return;

    shot.circle.x += shot.velocity.x * delta;
    shot.circle.y += shot.velocity.y * delta;
    shot.symbol.setPosition(shot.circle.x, shot.circle.y);

    const left = BOARD_LEFT + BUBBLE_RADIUS;
    const right = GAME_WIDTH - BOARD_LEFT - BUBBLE_RADIUS;
    if (shot.circle.x <= left || shot.circle.x >= right) {
      shot.circle.x = Phaser.Math.Clamp(shot.circle.x, left, right);
      shot.velocity.x *= -1;
      shot.banked = true;
    }

    const collision = this.grid.findCollision({ x: shot.circle.x, y: shot.circle.y });
    if (shot.circle.y <= BOARD_TOP + BUBBLE_RADIUS) {
      this.settleProjectile();
    } else if (collision) {
      this.settleProjectile(collision);
    }
  }

  private settleProjectile(collision?: GridCell): void {
    const shot = this.projectile;
    if (!shot) return;

    const cellPosition = { x: shot.circle.x, y: shot.circle.y };
    const target = this.grid.nearestOpenTo(cellPosition, collision);
    shot.circle.destroy();
    shot.symbol.destroy();

    if (!target) {
      this.projectile = undefined;
      this.endRun();
      return;
    }

    const settled: GridCell = { row: target[0], col: target[1], color: shot.color };
    this.grid.set(settled);
    this.projectile = undefined;
    this.projectileAge = 0;
    try {
      this.resolveShot(settled, shot.banked);
    } catch (error) {
      console.error("Bubble Reef could not finish resolving the shot.", error);
      this.restoreLauncherAfterResolution();
    }
  }

  private resolveShot(settled: GridCell, banked: boolean): void {
    const matched = this.grid.connectedGroup(settled, true);
    let dropped: GridCell[] = [];

    if (matched.length >= 3) {
      matched.forEach((cell) => this.grid.remove(cell));
      dropped = this.grid.floatingCells();
      dropped.forEach((cell) => this.grid.remove(cell));
      this.combo += 1;

      const base = matched.length * 10;
      const dropBonus = dropped.length * 25;
      const comboBonus = Math.max(0, this.combo - 1) * 15;
      const bankBonus = banked ? 40 : 0;
      this.addScore(base + dropBonus + comboBonus + bankBonus);
      this.showScoreBurst(
        this.grid.position(settled.row, settled.col),
        dropped.length > 0 ? `DROP ×${dropped.length}` : banked ? "BANK SHOT" : `MATCH ×${matched.length}`,
      );
      this.vibrate(18);
    } else {
      this.combo = 0;
      this.missesRemaining -= 1;
      if (this.missesRemaining <= 0) {
        this.rowsAdded += 1;
        this.grid.addTopRow(this.availableColors());
        this.missesRemaining = Math.max(3, 5 - Math.floor(this.rowsAdded / 3));
        this.cameras.main.shake(180, 0.004);
      }
    }

    this.renderGrid();
    this.updateHud();

    if (this.hasReachedDanger()) {
      this.endRun();
      return;
    }

    this.currentColor = this.nextColor;
    this.nextColor = this.pickPlayableColor();
    this.restoreLauncherAfterResolution();
  }

  private renderGrid(): void {
    this.bubbleViews.forEach((view) => view.destroy());
    this.bubbleViews = this.grid.all().map((cell) => {
      const position = this.grid.position(cell.row, cell.col);
      const palette = REEF_COLORS[cell.color];
      const shell = this.add.circle(0, 0, BUBBLE_RADIUS, palette.value)
        .setStrokeStyle(2, 0xffffff, 0.48);
      const shade = this.add.circle(5, 7, BUBBLE_RADIUS - 6, 0x00384c, 0.12);
      const shine = this.add.circle(-7, -8, 6, 0xffffff, 0.42);
      const symbol = this.add.text(0, 1, palette.symbol, {
        ...TEXT_STYLE,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#07384a",
      }).setOrigin(0.5).setAlpha(0.6);
      const container = this.add.container(position.x, position.y, [shell, shade, shine, symbol])
        .setDepth(6);
      return container;
    });
    this.drawDangerLine(this.hasReachedWarningZone());
  }

  private chooseNextColors(): void {
    this.currentColor = Phaser.Math.Between(0, 3);
    this.nextColor = Phaser.Math.Between(0, 3);
  }

  private pickPlayableColor(): number {
    const activeColors = this.grid.activeColors();
    const eligible = REEF_COLORS
      .map((_entry, index) => ({ index }))
      .filter(({ index }) => index < this.activeColorCount() && activeColors.includes(index))
      .map(({ index }) => index);
    return Phaser.Utils.Array.GetRandom(eligible.length > 0 ? eligible : [0, 1, 2, 3]);
  }

  private availableColors(): number[] {
    return REEF_COLORS.slice(0, this.activeColorCount()).map((_entry, index) => index);
  }

  private activeColorCount(): number {
    if (this.rowsAdded >= 8) return 6;
    if (this.rowsAdded >= 4) return 5;
    return 4;
  }

  private refreshPreviews(): void {
    this.currentPreview?.destroy();
    this.nextPreview?.destroy();
    this.currentPreview = this.makePreview(LAUNCHER_X, LAUNCHER_Y - 38, this.currentColor, 1);
    this.nextPreview = this.makePreview(52, 742, this.nextColor, 0.68);
  }

  private makePreview(
    x: number,
    y: number,
    colorIndex: number,
    scale: number,
  ): Phaser.GameObjects.Container {
    const palette = REEF_COLORS[colorIndex];
    const circle = this.add.circle(0, 0, BUBBLE_RADIUS, palette.value)
      .setStrokeStyle(3, 0xffffff, 0.55);
    const shine = this.add.circle(-7, -8, 6, 0xffffff, 0.4);
    const symbol = this.add.text(0, 1, palette.symbol, {
      ...TEXT_STYLE,
      fontSize: "13px",
      color: "#07384a",
      fontStyle: "bold",
    }).setOrigin(0.5).setAlpha(0.62);
    return this.add.container(x, y, [circle, shine, symbol]).setScale(scale).setDepth(7);
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      storage.saveHighScore(this.highScore);
    }
  }

  private updateHud(): void {
    this.scoreText?.setText(this.score.toLocaleString());
    this.bestText?.setText(`BEST ${this.highScore.toLocaleString()}`);
    this.missText?.setText(`CURRENT  ${"●".repeat(this.missesRemaining)}${"○".repeat(5 - this.missesRemaining)}`);
    this.depthText?.setText(`${this.rowsAdded * 25}m`);
  }

  private showScoreBurst(position: { x: number; y: number }, label: string): void {
    const text = this.add.text(position.x, position.y, label, {
      ...TEXT_STYLE,
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffd166",
      stroke: "#033247",
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({
      targets: text,
      y: position.y - 55,
      alpha: 0,
      scale: 1.18,
      duration: 850,
      onComplete: () => text.destroy(),
    });
  }

  private hasReachedWarningZone(): boolean {
    return this.grid.all().some((cell) => this.grid.position(cell.row, cell.col).y > DANGER_Y - 95);
  }

  private hasReachedDanger(): boolean {
    return this.grid.all().some(
      (cell) => this.grid.position(cell.row, cell.col).y + BUBBLE_RADIUS >= DANGER_Y,
    );
  }

  private drawDangerLine(warning: boolean): void {
    this.warningLine?.clear();
    this.warningLine?.lineStyle(2, warning ? 0xff6f61 : 0x8ff3e3, warning ? 0.92 : 0.3);
    for (let x = 28; x < 422; x += 18) {
      this.warningLine?.lineBetween(x, DANGER_Y, x + 9, DANGER_Y);
    }
    if (warning) {
      this.warningLine?.fillStyle(0xff6f61, 0.08);
      this.warningLine?.fillRect(18, DANGER_Y - 70, 414, 72);
    }
  }

  private showPause(): void {
    if (this.status !== "playing" || this.projectile) return;
    this.status = "paused";
    const shade = this.add.rectangle(225, 400, 450, 800, 0x011923, 0.82)
      .setDepth(40)
      .setInteractive();
    const card = this.add.rectangle(225, 400, 340, 300, 0x06445a, 0.98)
      .setStrokeStyle(2, 0xb7fff0, 0.25)
      .setDepth(41);
    const title = this.add.text(225, 316, "PAUSED", {
      ...TEXT_STYLE,
      fontSize: "34px",
      fontStyle: "bold",
      color: "#ffd166",
    }).setOrigin(0.5).setDepth(42);
    const resume = addTextButton(this, 225, 402, "KEEP DIVING", () => {
      [shade, card, title, resume, menu].forEach((item) => item.destroy());
      this.status = "playing";
    }, 240).setDepth(42);
    const menu = this.add.text(225, 484, "RETURN TO MENU", {
      ...TEXT_STYLE,
      fontSize: "15px",
      fontStyle: "bold",
      color: "#c9fff5",
    }).setOrigin(0.5).setDepth(42).setInteractive({ useHandCursor: true });
    menu.on("pointerdown", () => this.scene.start("menu"));
  }

  private endRun(): void {
    this.status = "game-over";
    this.projectile?.circle.destroy();
    this.projectile?.symbol.destroy();
    this.projectile = undefined;
    this.currentPreview?.setVisible(false);
    this.aimGraphics?.setVisible(false);

    const isBest = this.score > 0 && this.score >= storage.getHighScore();
    storage.saveHighScore(Math.max(this.score, storage.getHighScore()));
    this.vibrate([40, 35, 80]);

    this.time.delayedCall(260, () => {
      this.add.rectangle(225, 400, 450, 800, 0x011923, 0.84).setDepth(40).setInteractive();
      this.add.rectangle(225, 400, 360, 410, 0x06445a, 0.98)
        .setStrokeStyle(2, 0xffd166, 0.42)
        .setDepth(41);
      this.add.text(225, 258, "THE REEF ROSE", {
        ...TEXT_STYLE,
        fontSize: "30px",
        fontStyle: "bold",
        color: "#ffd166",
      }).setOrigin(0.5).setDepth(42);
      this.add.text(225, 314, isBest ? "NEW BEST" : "FINAL SCORE", {
        ...TEXT_STYLE,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#9edbd4",
        letterSpacing: 3,
      }).setOrigin(0.5).setDepth(42);
      this.add.text(225, 350, this.score.toLocaleString(), {
        ...TEXT_STYLE,
        fontSize: "44px",
        fontStyle: "bold",
      }).setOrigin(0.5).setDepth(42);
      addTextButton(this, 225, 446, "DIVE AGAIN", () => this.scene.restart(), 250).setDepth(42);
      const menu = this.add.text(225, 526, "RETURN TO MENU", {
        ...TEXT_STYLE,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#c9fff5",
      }).setOrigin(0.5).setDepth(42).setInteractive({ useHandCursor: true });
      menu.on("pointerdown", () => this.scene.start("menu"));
    });
  }

  private vibrate(pattern: number | number[]): void {
    try {
      if (typeof navigator.vibrate === "function") navigator.vibrate(pattern);
    } catch {
      // Device feedback is optional and must never interrupt the game loop.
    }
  }

  private restoreLauncherAfterResolution(): void {
    this.projectile = undefined;
    this.projectileAge = 0;
    this.isAiming = false;
    this.refreshPreviews();
    this.drawAimGuide();
  }
}
