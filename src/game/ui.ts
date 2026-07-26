import Phaser from "phaser";
import { TEXT_STYLE } from "./constants";

export function addTextButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 230,
): Phaser.GameObjects.Container {
  const shadow = scene.add.rectangle(0, 7, width, 62, 0x001824, 0.36).setOrigin(0.5);
  const plate = scene.add.rectangle(0, 0, width, 62, 0xffd166, 1)
    .setOrigin(0.5)
    .setStrokeStyle(2, 0xfff1b8, 0.8);
  const text = scene.add.text(0, 0, label, {
    ...TEXT_STYLE,
    color: "#153543",
    fontSize: "22px",
    fontStyle: "bold",
  }).setOrigin(0.5);

  const button = scene.add.container(x, y, [shadow, plate, text])
    .setSize(width, 68)
    .setInteractive({ useHandCursor: true });

  button.on("pointerover", () => plate.setFillStyle(0xffdf7d));
  button.on("pointerout", () => plate.setFillStyle(0xffd166));
  button.on("pointerdown", () => {
    button.setScale(0.97);
    onClick();
  });
  button.on("pointerup", () => button.setScale(1));

  return button;
}

export function addOceanBackdrop(scene: Phaser.Scene): void {
  const graphics = scene.add.graphics();
  graphics.fillGradientStyle(0x2ecdc4, 0x2ecdc4, 0x075477, 0x03283a, 1);
  graphics.fillRect(0, 0, 450, 800);

  for (let index = 0; index < 18; index += 1) {
    const x = Phaser.Math.Between(20, 430);
    const y = Phaser.Math.Between(30, 780);
    const radius = Phaser.Math.Between(2, 8);
    const bubble = scene.add.circle(x, y, radius, 0xc9fff5, Phaser.Math.FloatBetween(0.08, 0.24));
    scene.tweens.add({
      targets: bubble,
      y: y - Phaser.Math.Between(80, 180),
      alpha: 0,
      duration: Phaser.Math.Between(5000, 9500),
      repeat: -1,
      delay: Phaser.Math.Between(0, 4000),
    });
  }

  const floor = scene.add.graphics();
  floor.fillStyle(0x063648, 0.65);
  floor.fillEllipse(225, 825, 620, 150);
}
