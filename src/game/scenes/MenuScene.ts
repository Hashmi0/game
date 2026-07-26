import Phaser from "phaser";
import { storage } from "../StorageService";
import { TEXT_STYLE } from "../constants";
import { addOceanBackdrop, addTextButton } from "../ui";

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }

  create(): void {
    addOceanBackdrop(this);

    const reef = this.add.graphics();
    reef.fillStyle(0xff6f61, 0.72);
    reef.fillCircle(58, 744, 60);
    reef.fillCircle(400, 760, 78);
    reef.fillStyle(0x55d98d, 0.55);
    reef.fillTriangle(0, 800, 78, 800, 26, 635);
    reef.fillTriangle(350, 800, 450, 800, 419, 610);

    const orbit = this.add.circle(225, 248, 116, 0x99fff0, 0.09)
      .setStrokeStyle(2, 0xc9fff5, 0.18);
    this.tweens.add({ targets: orbit, scale: 1.08, alpha: 0.16, duration: 2400, yoyo: true, repeat: -1 });

    const sampleColors = [0xff6f61, 0xffd166, 0x55d98d, 0x6fc8ff, 0xb889ff];
    sampleColors.forEach((color, index) => {
      const angle = Phaser.Math.DegToRad(-135 + index * 68);
      const bubble = this.add.circle(
        225 + Math.cos(angle) * 88,
        248 + Math.sin(angle) * 88,
        28,
        color,
      ).setStrokeStyle(3, 0xffffff, 0.55);
      this.add.circle(bubble.x - 8, bubble.y - 9, 7, 0xffffff, 0.48);
      this.tweens.add({
        targets: bubble,
        y: bubble.y - 7,
        duration: 1300 + index * 180,
        yoyo: true,
        repeat: -1,
      });
    });

    this.add.text(225, 102, "BUBBLE", {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: "55px",
      fontStyle: "bold",
      color: "#f4fffb",
      stroke: "#064b61",
      strokeThickness: 7,
    }).setOrigin(0.5);
    this.add.text(225, 157, "REEF", {
      fontFamily: '"Trebuchet MS", sans-serif',
      fontSize: "40px",
      fontStyle: "bold",
      color: "#ffd166",
      letterSpacing: 10,
      stroke: "#064b61",
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(225, 395, "Match the reef. Hold the line.", {
      ...TEXT_STYLE,
      fontSize: "17px",
      color: "#d7fff6",
    }).setOrigin(0.5);

    addTextButton(this, 225, 480, "DIVE IN", () => this.scene.start("game"));

    this.add.text(225, 548, `BEST  ${storage.getHighScore().toLocaleString()}`, {
      ...TEXT_STYLE,
      fontSize: "18px",
      fontStyle: "bold",
      color: "#b8f7eb",
    }).setOrigin(0.5);

    const instructions = this.add.text(
      225,
      618,
      "Drag to aim · Release to shoot\nMatch 3+ · Drop loose bubbles",
      { ...TEXT_STYLE, fontSize: "15px", color: "#b8deda", align: "center", lineSpacing: 7 },
    ).setOrigin(0.5);
    instructions.setAlpha(0.9);

    const sound = this.add.text(225, 704, storage.isSoundEnabled() ? "SOUND  ON" : "SOUND  OFF", {
      ...TEXT_STYLE,
      fontSize: "14px",
      fontStyle: "bold",
      color: "#d7fff6",
      backgroundColor: "#06455c",
      padding: { x: 14, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    sound.on("pointerdown", () => {
      const enabled = !storage.isSoundEnabled();
      storage.setSoundEnabled(enabled);
      sound.setText(enabled ? "SOUND  ON" : "SOUND  OFF");
    });
  }
}
