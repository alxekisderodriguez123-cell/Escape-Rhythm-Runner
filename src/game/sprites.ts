export type ActionSpriteKey =
  | 'sleep'
  | 'wake'
  | 'alert'
  | 'jump_anticipation'
  | 'jump_up'
  | 'fall_down'
  | 'land_squash'
  | 'spider_switch'
  | 'dead';

const ACTION_INDEX_MAP: Record<ActionSpriteKey, number> = {
  sleep: 0,
  wake: 1,
  alert: 2,
  jump_anticipation: 3,
  jump_up: 4,
  fall_down: 5,
  land_squash: 6,
  spider_switch: 7,
  dead: 8,
};

export interface SpriteSheetMeta {
  image: HTMLImageElement;
  loaded: boolean;
  cols: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
}

class CreatureSpriteBank {
  public runSheet: SpriteSheetMeta | null = null;
  public actionSheet: SpriteSheetMeta | null = null;
  private initialized = false;

  public preload(): void {
    if (this.initialized || typeof Image === 'undefined') return;
    this.initialized = true;

    const runImg = new Image();
    runImg.src = '/assets/sprites/creature_run.png';
    this.runSheet = {
      image: runImg,
      loaded: false,
      cols: 12,
      rows: 1,
      cellWidth: 192,
      cellHeight: 156,
    };
    runImg.onload = () => {
      if (this.runSheet) this.runSheet.loaded = true;
    };

    const actionImg = new Image();
    actionImg.src = '/assets/sprites/creature_actions.png';
    this.actionSheet = {
      image: actionImg,
      loaded: false,
      cols: 3,
      rows: 3,
      cellWidth: 192,
      cellHeight: 156,
    };
    actionImg.onload = () => {
      if (this.actionSheet) this.actionSheet.loaded = true;
    };
  }

  public isReady(): boolean {
    return Boolean(this.runSheet?.loaded && this.actionSheet?.loaded);
  }

  public drawRunFrame(
    ctx: CanvasRenderingContext2D,
    frameIndex: number,
    destX: number,
    destY: number,
    destW: number,
    destH: number
  ): boolean {
    const sheet = this.runSheet;
    if (!sheet || !sheet.loaded) return false;
    const idx = ((frameIndex % sheet.cols) + sheet.cols) % sheet.cols;
    const sx = idx * sheet.cellWidth;
    ctx.drawImage(
      sheet.image,
      sx,
      0,
      sheet.cellWidth,
      sheet.cellHeight,
      destX,
      destY,
      destW,
      destH
    );
    return true;
  }

  public drawActionFrame(
    ctx: CanvasRenderingContext2D,
    key: ActionSpriteKey,
    destX: number,
    destY: number,
    destW: number,
    destH: number
  ): boolean {
    const sheet = this.actionSheet;
    if (!sheet || !sheet.loaded) return false;
    const idx = ACTION_INDEX_MAP[key];
    const col = idx % sheet.cols;
    const row = Math.floor(idx / sheet.cols);
    const sx = col * sheet.cellWidth;
    const sy = row * sheet.cellHeight;
    ctx.drawImage(
      sheet.image,
      sx,
      sy,
      sheet.cellWidth,
      sheet.cellHeight,
      destX,
      destY,
      destW,
      destH
    );
    return true;
  }
}

export const creatureSprites = new CreatureSpriteBank();
