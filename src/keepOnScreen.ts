export interface Point {
  left: number;
  top: number;
}

export interface Size {
  width: number;
  height: number;
}

/**
 * Where to put a box whose top-left corner the player wants at `wanted`, so
 * that all of it stays inside the window. A box bigger than the window is
 * pinned to the window's top-left corner.
 */
export function keepOnScreen(wanted: Point, box: Size, window: Size): Point {
  return {
    left: Math.min(Math.max(0, wanted.left), Math.max(0, window.width - box.width)),
    top: Math.min(Math.max(0, wanted.top), Math.max(0, window.height - box.height)),
  };
}
