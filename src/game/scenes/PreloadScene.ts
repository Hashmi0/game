import Phaser from "phaser";
import { addOceanBackdrop } from "../ui";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("preload");
  }

  create(): void {
    addOceanBackdrop(this);
    const title = this.add.text(225, 376, "BUBBLE REEF", {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: "36px",
      fontStyle: "bold",
      color: "#f2fffb",
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, alpha: 0.45, yoyo: true, duration: 550, repeat: 1 });
    this.time.delayedCall(950, () => this.scene.start("menu"));
  }
}
