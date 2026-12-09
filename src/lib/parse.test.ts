import { describe, expect, it } from "vitest";
import { parseAircraft } from "./parse";

describe("parseAircraft", () => {
  it("parses a full readsb record", () => {
    const p = parseAircraft({
      hex: "ABC123",
      flight: "BAW123  ",
      r: "G-EUOE",
      t: "A320",
      category: "A3",
      lat: 51.4,
      lon: -0.4,
      alt_baro: 35000,
      gs: 480,
      track: 122.5,
      baro_rate: 640,
      squawk: "1234",
      dbFlags: 3,
      seen_pos: 2.1,
    });
    expect(p).not.toBeNull();
    expect(p?.hex).toBe("abc123");
    expect(p?.callsign).toBe("BAW123");
    expect(p?.reg).toBe("G-EUOE");
    expect(p?.type).toBe("A320");
    expect(p?.category).toBe("A3");
    expect(p?.altFt).toBe(35000);
    expect(p?.gsKt).toBe(480);
    expect(p?.track).toBe(122.5);
    expect(p?.vsFpm).toBe(640);
    expect(p?.seenPosSec).toBe(2.1);
    expect(p?.onGround).toBe(false);
    expect(p?.military).toBe(true); // dbFlags & 1
    expect(p?.emergency).toBe(false);
  });

  it("handles alt_baro === 'ground'", () => {
    const p = parseAircraft({ hex: "123456", lat: 1, lon: 2, alt_baro: "ground" });
    expect(p?.onGround).toBe(true);
    expect(p?.altFt).toBeNull();
  });

  it("returns null without numeric lat/lon", () => {
    expect(parseAircraft({ hex: "123456" })).toBeNull();
    expect(parseAircraft({ hex: "123456", lat: "abc", lon: 2 })).toBeNull();
    expect(parseAircraft({ hex: "123456", lat: 95, lon: 2 })).toBeNull();
    expect(parseAircraft(null)).toBeNull();
    expect(parseAircraft("nonsense")).toBeNull();
  });

  it("returns null without a hex id", () => {
    expect(parseAircraft({ lat: 1, lon: 2 })).toBeNull();
    expect(parseAircraft({ hex: "  ", lat: 1, lon: 2 })).toBeNull();
  });

  it("flags emergency squawks", () => {
    for (const code of ["7500", "7600", "7700"]) {
      const p = parseAircraft({ hex: "123456", lat: 1, lon: 2, squawk: code });
      expect(p?.emergency).toBe(true);
      expect(p?.squawk).toBe(code);
    }
    const normal = parseAircraft({ hex: "123456", lat: 1, lon: 2, squawk: "1200" });
    expect(normal?.emergency).toBe(false);
  });

  it("coerces numeric strings and defaults seen_pos to 0", () => {
    const p = parseAircraft({
      hex: "123456",
      lat: "51.5",
      lon: "-0.1",
      alt_baro: "3500",
      gs: "210",
    });
    expect(p?.lat).toBe(51.5);
    expect(p?.lon).toBe(-0.1);
    expect(p?.altFt).toBe(3500);
    expect(p?.gsKt).toBe(210);
    expect(p?.seenPosSec).toBe(0);
    expect(p?.military).toBe(false);
    expect(p?.track).toBeUndefined();
  });
});
