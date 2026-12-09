import { describe, expect, it } from "vitest";
import {
  deadReckon,
  greatCirclePoints,
  haversineM,
  haversineNm,
  initialBearingDeg,
  routeProgress,
} from "./geo";
import { compassLetters } from "./format";

// London Heathrow and Paris CDG, roughly 344 km apart.
const LHR: [number, number] = [51.47, -0.45];
const CDG: [number, number] = [48.86, 2.35];

describe("haversine", () => {
  it("measures London–Paris ~352 km", () => {
    const d = haversineM(LHR[0], LHR[1], CDG[0], CDG[1]);
    expect(d).toBeGreaterThan(348_000);
    expect(d).toBeLessThan(356_000);
  });

  it("converts to nautical miles", () => {
    const nm = haversineNm(LHR[0], LHR[1], CDG[0], CDG[1]);
    expect(nm).toBeGreaterThan(188);
    expect(nm).toBeLessThan(192);
  });

  it("is zero for identical points", () => {
    expect(haversineM(10, 20, 10, 20)).toBe(0);
  });
});

describe("initialBearingDeg", () => {
  it("points roughly south-east from London to Paris", () => {
    const b = initialBearingDeg(LHR[0], LHR[1], CDG[0], CDG[1]);
    expect(b).toBeGreaterThan(120);
    expect(b).toBeLessThan(160);
  });

  it("is 0 due north", () => {
    expect(initialBearingDeg(0, 0, 10, 0)).toBeCloseTo(0, 3);
  });
});

describe("greatCirclePoints", () => {
  it("interpolates 64 segments with exact endpoints", () => {
    const pts = greatCirclePoints(LHR[0], LHR[1], CDG[0], CDG[1], 64);
    expect(pts).toHaveLength(65);
    expect(pts[0][0]).toBeCloseTo(LHR[0], 5);
    expect(pts[0][1]).toBeCloseTo(LHR[1], 5);
    expect(pts[64][0]).toBeCloseTo(CDG[0], 5);
    expect(pts[64][1]).toBeCloseTo(CDG[1], 5);
    for (const [lat, lon] of pts) {
      expect(Math.abs(lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });

  it("returns a single point for identical endpoints", () => {
    const pts = greatCirclePoints(10, 20, 10, 20);
    expect(pts).toHaveLength(1);
  });
});

describe("deadReckon", () => {
  it("moves north when heading 0", () => {
    const [lat, lon] = deadReckon(0, 0, 0, 60, 60); // 60 kt for 60 s = 1852 m
    expect(lat).toBeGreaterThan(0);
    expect(lat).toBeCloseTo(0.0166, 3);
    expect(lon).toBeCloseTo(0, 5);
  });

  it("moves east when heading 90 at the equator", () => {
    const [lat, lon] = deadReckon(0, 0, 90, 60, 60);
    expect(lon).toBeGreaterThan(0);
    expect(lon).toBeCloseTo(0.0166, 3);
    expect(Math.abs(lat)).toBeLessThan(1e-6);
  });

  it("does not move at zero speed", () => {
    const [lat, lon] = deadReckon(45, 10, 270, 0, 30);
    expect(lat).toBeCloseTo(45, 10);
    expect(lon).toBeCloseTo(10, 10);
  });
});

describe("routeProgress", () => {
  it("is 0 at the origin and 1 at the destination", () => {
    expect(routeProgress(LHR[0], LHR[1], CDG[0], CDG[1], LHR[0], LHR[1])).toBeCloseTo(0, 5);
    expect(routeProgress(LHR[0], LHR[1], CDG[0], CDG[1], CDG[0], CDG[1])).toBeCloseTo(1, 5);
  });

  it("clamps overshoot to 1", () => {
    expect(routeProgress(LHR[0], LHR[1], CDG[0], CDG[1], 30, 20)).toBe(1);
  });
});

describe("compassLetters", () => {
  it("maps bearings to 8-point compass letters", () => {
    expect(compassLetters(0)).toBe("N");
    expect(compassLetters(45)).toBe("NE");
    expect(compassLetters(90)).toBe("E");
    expect(compassLetters(180)).toBe("S");
    expect(compassLetters(225)).toBe("SW");
    expect(compassLetters(360)).toBe("N");
  });
});
