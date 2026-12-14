// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PATTERN_FADE_SECONDS,
  PATTERN_HOLD_SECONDS,
  type Pattern,
  fadedColor,
  kaleidoscopeColor,
  patternFade,
  randomPattern,
  startKaleidoscope,
} from "./kaleidoscope";

/** A stand-in for the browser's drawing surface, which the simulated page doesn't have. */
function fakeDrawing() {
  const context = {
    createImageData: (width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
      width,
      height,
    }),
    putImageData: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as ImageBitmapRenderingContext);
  return context;
}

function preferReducedMotion(reduced: boolean) {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: reduced } as MediaQueryList);
}

/** The same "random" numbers every run, so a failure can be reproduced. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const PATTERNS: readonly Pattern[] = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => randomPattern(seededRandom(seed)));

/** Colors from across a laptop-sized window, at several moments. */
function sampleColors(pattern: Pattern): (readonly [number, number, number])[] {
  const colors: (readonly [number, number, number])[] = [];
  for (const time of [0, 300, 900]) {
    for (let x = -680; x <= 680; x += 17) {
      for (let y = -330; y <= 330; y += 17) colors.push(kaleidoscopeColor(x, y, time, pattern));
    }
  }
  return colors;
}

function colorDistance(a: readonly number[], b: readonly number[]): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

/** How bright a color looks, by the web's contrast formula (WCAG). */
function luminance([red, green, blue]: readonly number[]): number {
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/** Where a color sits on the color wheel, from 0 up to 360 degrees. */
function hueOf([red, green, blue]: readonly number[]): number {
  const [highest, lowest] = [Math.max(red, green, blue), Math.min(red, green, blue)];
  const range = highest - lowest || 1;
  if (highest === red) return (((green - blue) / range + 6) % 6) * 60;
  if (highest === green) return ((blue - red) / range + 2) * 60;
  return ((red - green) / range + 4) * 60;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("every kaleidoscope pattern", () => {
  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i isn't a mirror image of itself, left to right or top to bottom",
    (_index, pattern) => {
      const difference = (flipX: number, flipY: number) => {
        let total = 0;
        let count = 0;
        for (let x = 20; x <= 680; x += 40) {
          for (let y = 20; y <= 330; y += 40) {
            total += colorDistance(kaleidoscopeColor(x * flipX, y * flipY, 40, pattern), kaleidoscopeColor(x, y, 40, pattern));
            count++;
          }
        }
        return total / count;
      };
      expect(difference(-1, 1), "left half against right half").toBeGreaterThan(30);
      expect(difference(1, -1), "top half against bottom half").toBeGreaterThan(30);
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i flows in soft curves, with no hard edges between neighboring spots",
    (_index, pattern) => {
      for (let x = -680; x <= 680; x += 16) {
        for (let y = -330; y <= 330; y += 16) {
          const here = kaleidoscopeColor(x, y, 40, pattern);
          expect(colorDistance(kaleidoscopeColor(x + 4, y, 40, pattern), here)).toBeLessThan(120);
          expect(colorDistance(kaleidoscopeColor(x, y + 4, 40, pattern), here)).toBeLessThan(120);
        }
      }
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i has many colors on screen, not just two",
    (_index, pattern) => {
      for (const time of [0, 150]) {
        const hueFamilies = new Map<number, number>();
        for (let x = -680; x <= 680; x += 16) {
          for (let y = -330; y <= 330; y += 16) {
            const family = Math.floor(hueOf(kaleidoscopeColor(x, y, time, pattern)) / 40);
            hueFamilies.set(family, (hueFamilies.get(family) ?? 0) + 1);
          }
        }
        const total = [...hueFamilies.values()].reduce((sum, count) => sum + count, 0);
        const common = [...hueFamilies.values()].filter((count) => count / total > 0.03);
        expect(common.length, `color families at ${time} seconds`).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i shows more blue than purple, with some purple for contrast, as it moves",
    (_index, pattern) => {
      const shares: number[] = [];
      for (let time = 0; time <= 60; time += 15) {
        let purple = 0;
        let total = 0;
        for (let x = -680; x <= 680; x += 16) {
          for (let y = -330; y <= 330; y += 16) {
            const [red, , blue] = kaleidoscopeColor(x, y, time, pattern);
            if (red / blue > 0.4) purple++;
            total++;
          }
        }
        shares.push(purple / total);
      }
      const average = shares.reduce((sum, share) => sum + share, 0) / shares.length;
      expect(average, "average purple share").toBeGreaterThan(0.1);
      expect(average, "average purple share").toBeLessThan(0.4);
      expect(Math.max(...shares), "highest purple share at any moment").toBeLessThan(0.6);
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i has depth and is bright enough to see its colors",
    (_index, pattern) => {
      const brightness = sampleColors(pattern).map(luminance);
      const average = brightness.reduce((sum, value) => sum + value, 0) / brightness.length;
      expect(average).toBeGreaterThan(0.04);
      expect(Math.max(...brightness)).toBeGreaterThan(Math.min(...brightness) * 3);
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i never gets too bright for the game's outlined text on top of it",
    (_index, pattern) => {
      const lightText = [0xf4, 0xec, 0xd2];
      for (const color of sampleColors(pattern)) {
        const contrast = (luminance(lightText) + 0.05) / (luminance(color) + 0.05);
        expect(contrast).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it.each(PATTERNS.map((pattern, index) => [index, pattern] as const))(
    "pattern %i moves enough to notice within a few seconds, without flickering from frame to frame",
    (_index, pattern) => {
      const change = (seconds: number) => {
        let total = 0;
        let count = 0;
        for (let x = -680; x <= 680; x += 20) {
          for (let y = -330; y <= 330; y += 20) {
            total += colorDistance(kaleidoscopeColor(x, y, 100 + seconds, pattern), kaleidoscopeColor(x, y, 100, pattern));
            count++;
          }
        }
        return total / count;
      };
      expect(change(3)).toBeGreaterThan(25);
      expect(change(1 / 12)).toBeLessThan(6);
    },
  );
});

describe("a different pattern each time", () => {
  it("looks clearly different from one random pattern to the next", () => {
    for (let index = 1; index < PATTERNS.length; index++) {
      let total = 0;
      let count = 0;
      for (let x = -600; x <= 600; x += 40) {
        for (let y = -300; y <= 300; y += 40) {
          total += colorDistance(kaleidoscopeColor(x, y, 0, PATTERNS[index]), kaleidoscopeColor(x, y, 0, PATTERNS[index - 1]));
          count++;
        }
      }
      expect(total / count, `patterns ${index - 1} and ${index}`).toBeGreaterThan(40);
    }
  });

  it("draws a different picture each time the page loads", () => {
    const context = fakeDrawing();
    preferReducedMotion(true);
    startKaleidoscope();
    startKaleidoscope();
    const [first, second] = context.putImageData.mock.calls.map(([image]) => image.data as Uint8ClampedArray);
    expect(first.join()).not.toBe(second.join());
  });
});

describe("the slow fade between patterns", () => {
  it("holds a pattern, then eases into the next with no sudden jump", () => {
    expect(patternFade(0)).toBe(0);
    expect(patternFade(PATTERN_HOLD_SECONDS)).toBe(0);
    expect(patternFade(PATTERN_HOLD_SECONDS + PATTERN_FADE_SECONDS / 2)).toBeCloseTo(0.5);
    expect(patternFade(PATTERN_HOLD_SECONDS + PATTERN_FADE_SECONDS)).toBe(1);

    const frameTime = 1 / 12;
    let biggestStep = 0;
    for (let seconds = PATTERN_HOLD_SECONDS; seconds < PATTERN_HOLD_SECONDS + PATTERN_FADE_SECONDS; seconds += frameTime) {
      biggestStep = Math.max(biggestStep, patternFade(seconds + frameTime) - patternFade(seconds));
    }
    expect(biggestStep).toBeLessThan(0.03);
  });

  it("blends one pattern's colors into the next", () => {
    const [from, to] = [PATTERNS[0], PATTERNS[1]];
    const [fromColor, toColor] = [kaleidoscopeColor(50, 80, 10, from), kaleidoscopeColor(50, 80, 10, to)];
    expect(colorDistance(fadedColor(50, 80, 10, from, to, 0), fromColor)).toBe(0);
    expect(colorDistance(fadedColor(50, 80, 10, from, to, 1), toColor)).toBe(0);
    const middle = fadedColor(50, 80, 10, from, to, 0.5);
    expect(middle[0]).toBeCloseTo((fromColor[0] + toColor[0]) / 2);
  });

  it("moves on to a new pattern every so often while animating", () => {
    fakeDrawing();
    preferReducedMotion(false);
    const nextFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", nextFrame);
    const random = vi.spyOn(Math, "random");
    startKaleidoscope();
    const runFrameAt = (seconds: number) => nextFrame.mock.lastCall![0](seconds * 1000);

    runFrameAt(1);
    const startupCalls = random.mock.calls.length;
    runFrameAt(PATTERN_HOLD_SECONDS);
    expect(random.mock.calls.length).toBe(startupCalls);
    runFrameAt(PATTERN_HOLD_SECONDS + PATTERN_FADE_SECONDS + 1);
    expect(random.mock.calls.length).toBeGreaterThan(startupCalls);
  });
});

describe("the kaleidoscope background", () => {
  it("keeps animating for most players", () => {
    const context = fakeDrawing();
    preferReducedMotion(false);
    const nextFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", nextFrame);

    startKaleidoscope();

    expect(context.putImageData).toHaveBeenCalledOnce();
    expect(nextFrame).toHaveBeenCalledOnce();
  });

  it("redraws a few times a second, not on every frame the screen offers", () => {
    const context = fakeDrawing();
    preferReducedMotion(false);
    const nextFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", nextFrame);
    startKaleidoscope();
    const runFrameAt = (milliseconds: number) => nextFrame.mock.lastCall![0](milliseconds);

    runFrameAt(1000);
    expect(context.putImageData).toHaveBeenCalledTimes(2);
    runFrameAt(1016);
    expect(context.putImageData).toHaveBeenCalledTimes(2);
    runFrameAt(1200);
    expect(context.putImageData).toHaveBeenCalledTimes(3);
  });

  it("draws one still picture for players who turned off motion", () => {
    const context = fakeDrawing();
    preferReducedMotion(true);
    const nextFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", nextFrame);

    startKaleidoscope();

    expect(context.putImageData).toHaveBeenCalledOnce();
    expect(nextFrame).not.toHaveBeenCalled();
  });

  it("starts in a window 0 pixels wide (a hidden tab) without stopping the game from loading", () => {
    const context = fakeDrawing();
    // Like a real browser, refuse an image with no pixels.
    const createImageData = context.createImageData;
    context.createImageData = (width: number, height: number) => {
      if (width < 1 || height < 1) throw new RangeError("The source width is zero or not a number.");
      return createImageData(width, height);
    };
    preferReducedMotion(true);
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(0);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(0);
    expect(() => startKaleidoscope()).not.toThrow();
  });

  it("still gives a canvas when the browser can't draw on it, so the game runs on the plain table", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(startKaleidoscope().tagName).toBe("CANVAS");
  });
});
