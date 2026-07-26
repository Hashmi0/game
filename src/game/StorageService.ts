const HIGH_SCORE_KEY = "bubble-reef.high-score";
const SOUND_KEY = "bubble-reef.sound";

export class StorageService {
  private memoryHighScore = 0;
  private memorySound = true;

  getHighScore(): number {
    try {
      return Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) ?? "0", 10) || 0;
    } catch {
      return this.memoryHighScore;
    }
  }

  saveHighScore(score: number): void {
    this.memoryHighScore = Math.max(this.memoryHighScore, score);
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(score));
    } catch {
      // The in-memory value keeps this session functional.
    }
  }

  isSoundEnabled(): boolean {
    try {
      return localStorage.getItem(SOUND_KEY) !== "off";
    } catch {
      return this.memorySound;
    }
  }

  setSoundEnabled(enabled: boolean): void {
    this.memorySound = enabled;
    try {
      localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
    } catch {
      // The in-memory value keeps this session functional.
    }
  }
}

export const storage = new StorageService();
