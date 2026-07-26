export interface GridCell {
  row: number;
  col: number;
  color: number;
}

export interface Point {
  x: number;
  y: number;
}

export type RunStatus = "playing" | "paused" | "game-over";
