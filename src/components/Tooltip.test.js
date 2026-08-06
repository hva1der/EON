import { describe, expect, it } from "vitest";
import {
  defaultTooltipCloseDistanceMultiplier,
  distanceFromRectangle,
  isPointerOutsideTooltipRange,
} from "./Tooltip.jsx";

const iconRectangle = {
  bottom: 117,
  left: 100,
  right: 117,
  top: 100,
  width: 17,
};

describe("tooltip pointer distance", () => {
  it("uses two icon widths as the default closing distance", () => {
    expect(defaultTooltipCloseDistanceMultiplier).toBe(2);
    expect(
      isPointerOutsideTooltipRange({ x: 151, y: 108 }, iconRectangle),
    ).toBe(false);
    expect(
      isPointerOutsideTooltipRange({ x: 152, y: 108 }, iconRectangle),
    ).toBe(true);
  });

  it("measures the shortest distance from the icon edge", () => {
    expect(distanceFromRectangle({ x: 108, y: 108 }, iconRectangle)).toBe(0);
    expect(distanceFromRectangle({ x: 120, y: 121 }, iconRectangle)).toBe(5);
  });
});
