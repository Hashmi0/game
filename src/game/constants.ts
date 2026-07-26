export const GAME_WIDTH = 450;
export const GAME_HEIGHT = 800;

export const BOARD_LEFT = 25;
export const BOARD_TOP = 112;
export const BUBBLE_RADIUS = 21;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const ROW_HEIGHT = 36;
export const BOARD_COLUMNS = 9;
export const DANGER_Y = 625;
export const LAUNCHER_X = GAME_WIDTH / 2;
export const LAUNCHER_Y = 726;
export const SHOT_SPEED = 720;

export const REEF_COLORS = [
  { value: 0xff6f61, symbol: "●", name: "coral" },
  { value: 0xffd166, symbol: "✦", name: "sun" },
  { value: 0x55d98d, symbol: "▲", name: "kelp" },
  { value: 0x6fc8ff, symbol: "◆", name: "lagoon" },
  { value: 0xb889ff, symbol: "✚", name: "urchin" },
  { value: 0xff8edb, symbol: "■", name: "pearl" },
] as const;

export const TEXT_STYLE = {
  fontFamily: '"Trebuchet MS", "Avenir Next", sans-serif',
  color: "#f2fffb",
} as const;
