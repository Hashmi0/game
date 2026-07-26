import Phaser from "phaser";
import {
  BOARD_COLUMNS,
  BOARD_LEFT,
  BOARD_TOP,
  BUBBLE_DIAMETER,
  BUBBLE_RADIUS,
  ROW_HEIGHT,
} from "./constants";
import type { GridCell, Point } from "./types";

const keyOf = (row: number, col: number) => `${row}:${col}`;

export class BubbleGrid {
  private cells = new Map<string, GridCell>();

  clear(): void {
    this.cells.clear();
  }

  all(): GridCell[] {
    return [...this.cells.values()];
  }

  get(row: number, col: number): GridCell | undefined {
    return this.cells.get(keyOf(row, col));
  }

  has(row: number, col: number): boolean {
    return this.cells.has(keyOf(row, col));
  }

  set(cell: GridCell): void {
    this.cells.set(keyOf(cell.row, cell.col), cell);
  }

  remove(cell: GridCell): void {
    this.cells.delete(keyOf(cell.row, cell.col));
  }

  position(row: number, col: number): Point {
    const offset = row % 2 === 0 ? 0 : BUBBLE_RADIUS;
    return {
      x: BOARD_LEFT + BUBBLE_RADIUS + offset + col * BUBBLE_DIAMETER,
      y: BOARD_TOP + BUBBLE_RADIUS + row * ROW_HEIGHT,
    };
  }

  validColumn(row: number, col: number): boolean {
    const count = row % 2 === 0 ? BOARD_COLUMNS : BOARD_COLUMNS - 1;
    return col >= 0 && col < count;
  }

  neighbors(cell: Pick<GridCell, "row" | "col">): GridCell[] {
    return this.neighborCoordinates(cell.row, cell.col)
      .map(([row, col]) => this.get(row, col))
      .filter((candidate): candidate is GridCell => Boolean(candidate));
  }

  openNeighbors(cell: Pick<GridCell, "row" | "col">): Array<[number, number]> {
    return this.neighborCoordinates(cell.row, cell.col).filter(
      ([row, col]) => this.validColumn(row, col) && !this.has(row, col),
    );
  }

  nearestOpenTo(point: Point, around?: GridCell): [number, number] | null {
    const candidates = around
      ? this.openNeighbors(around)
      : Array.from({ length: BOARD_COLUMNS }, (_, col) => [0, col] as [number, number]).filter(
          ([row, col]) => !this.has(row, col),
        );

    if (candidates.length === 0) return null;

    return candidates.reduce((best, candidate) => {
      const bestPoint = this.position(best[0], best[1]);
      const candidatePoint = this.position(candidate[0], candidate[1]);
      return Phaser.Math.Distance.Between(point.x, point.y, candidatePoint.x, candidatePoint.y) <
        Phaser.Math.Distance.Between(point.x, point.y, bestPoint.x, bestPoint.y)
        ? candidate
        : best;
    });
  }

  findCollision(point: Point): GridCell | undefined {
    return this.all().find((cell) => {
      const position = this.position(cell.row, cell.col);
      return Phaser.Math.Distance.Between(point.x, point.y, position.x, position.y) <=
        BUBBLE_DIAMETER - 3;
    });
  }

  connectedGroup(start: GridCell, sameColorOnly = true): GridCell[] {
    const visited = new Set<string>();
    const queue = [start];
    const result: GridCell[] = [];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      const key = keyOf(current.row, current.col);
      if (visited.has(key)) continue;
      visited.add(key);
      result.push(current);

      for (const neighbor of this.neighbors(current)) {
        if (!sameColorOnly || neighbor.color === start.color) queue.push(neighbor);
      }
    }

    return result;
  }

  floatingCells(): GridCell[] {
    const connected = new Set<string>();
    const queue = this.all().filter((cell) => cell.row === 0);

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      const key = keyOf(current.row, current.col);
      if (connected.has(key)) continue;
      connected.add(key);
      queue.push(...this.neighbors(current));
    }

    return this.all().filter((cell) => !connected.has(keyOf(cell.row, cell.col)));
  }

  addTopRow(colors: readonly number[]): void {
    const shifted = this.all()
      .sort((a, b) => b.row - a.row)
      .map((cell) => ({ ...cell, row: cell.row + 1 }));
    this.clear();
    shifted.forEach((cell) => this.set(cell));

    for (let col = 0; col < BOARD_COLUMNS; col += 1) {
      this.set({
        row: 0,
        col,
        color: Phaser.Utils.Array.GetRandom([...colors]),
      });
    }
  }

  activeColors(): number[] {
    return [...new Set(this.all().map((cell) => cell.color))];
  }

  private neighborCoordinates(row: number, col: number): Array<[number, number]> {
    const diagonal = row % 2 === 0
      ? [[-1, -1], [-1, 0], [1, -1], [1, 0]]
      : [[-1, 0], [-1, 1], [1, 0], [1, 1]];

    return [
      [row, col - 1],
      [row, col + 1],
      ...diagonal.map(([rowDelta, colDelta]) => [row + rowDelta, col + colDelta]),
    ] as Array<[number, number]>;
  }
}
