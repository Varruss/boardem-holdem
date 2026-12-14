import { describe, expect, it } from "vitest";
import { keepOnScreen } from "./keepOnScreen";

const box = { width: 300, height: 200 };

describe("keepOnScreen", () => {
  it("leaves a box that fits where the player put it", () => {
    expect(keepOnScreen({ left: 100, top: 50 }, box, { width: 1200, height: 700 })).toEqual({ left: 100, top: 50 });
  });

  it("stops a box dragged past the top-left edges", () => {
    expect(keepOnScreen({ left: -80, top: -40 }, box, { width: 1200, height: 700 })).toEqual({ left: 0, top: 0 });
  });

  // Jonas dragged the tutorial box to the right, then shrank the window, and
  // the box ended up partly off-screen.
  it("pulls a box back in when the window shrinks around it", () => {
    expect(keepOnScreen({ left: 900, top: 450 }, box, { width: 800, height: 500 })).toEqual({ left: 500, top: 300 });
  });

  it("pins a box bigger than the window to the top-left corner", () => {
    expect(keepOnScreen({ left: 50, top: 50 }, box, { width: 250, height: 150 })).toEqual({ left: 0, top: 0 });
  });
});
