import { describe, expect, it } from "vitest";
import knownDifferences from "../docs/pricing-sources/known-feed-differences.json";
import pricingTable from "../src/data/model-pricing.json";
import { splitKnownDifferences } from "./pricing-known-differences.mjs";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RATE_FIELDS = new Set(["input", "output", "cacheRead", "cacheWrite", "cacheWriteOneHour", "contextTiers(>200K)"]);

const known = [
  { model: "gpt-5.6-sol", field: "input", feed: "openrouter", feedValue: 2, reason: "Batch row", verifiedAt: "2026-10-01" },
  { model: "claude-mythos-preview", field: "deprecation", feed: "litellm", feedValue: "2026-06-09", reason: "Deprecation date, not shutdown", verifiedAt: "2026-10-01" },
];

const result = (mismatches, deprecations = []) => ({ mismatches, deprecations, unmatched: [], newModels: [] });

describe("splitKnownDifferences", () => {
  it("moves a mismatch whose feed value matches a known difference out of the findings", () => {
    const out = splitKnownDifferences(
      result([{ key: "gpt-5.6-sol", field: "input", ours: 4, theirs: 2, source: "openrouter:openai/gpt-5.6-sol" }]),
      known,
    );
    expect(out.mismatches).toEqual([]);
    expect(out.acknowledged).toHaveLength(1);
    expect(out.acknowledged[0].reason).toBe("Batch row");
  });

  it("keeps the mismatch when the feed value changed", () => {
    const out = splitKnownDifferences(
      result([{ key: "gpt-5.6-sol", field: "input", ours: 4, theirs: 3, source: "openrouter:openai/gpt-5.6-sol" }]),
      known,
    );
    expect(out.mismatches).toHaveLength(1);
    expect(out.acknowledged).toEqual([]);
  });

  it("keeps the mismatch when it comes from a different feed or field", () => {
    const out = splitKnownDifferences(
      result([
        { key: "gpt-5.6-sol", field: "input", ours: 4, theirs: 2, source: "litellm:gpt-5.6-sol" },
        { key: "gpt-5.6-sol", field: "output", ours: 20, theirs: 2, source: "openrouter:openai/gpt-5.6-sol" },
      ]),
      known,
    );
    expect(out.mismatches).toHaveLength(2);
  });

  it("acknowledges a known deprecation signal only for the recorded date", () => {
    const same = splitKnownDifferences(
      result([], [{ key: "claude-mythos-preview", ours: null, theirs: "2026-06-09", source: "litellm:claude-mythos-preview" }]),
      known,
    );
    expect(same.deprecations).toEqual([]);
    const moved = splitKnownDifferences(
      result([], [{ key: "claude-mythos-preview", ours: null, theirs: "2026-12-01", source: "litellm:claude-mythos-preview" }]),
      known,
    );
    expect(moved.deprecations).toHaveLength(1);
  });
});

describe("known-feed-differences.json", () => {
  it("is well-formed, has no duplicate key, and names only priced models", () => {
    const entries = knownDifferences.entries;
    expect(knownDifferences.note.length).toBeGreaterThan(0);
    expect(Array.isArray(entries) && entries.length > 0).toBe(true);
    for (const entry of entries) {
      expect(pricingTable.models).toHaveProperty(entry.model);
      expect(["openrouter", "litellm"]).toContain(entry.feed);
      expect(entry.verifiedAt).toMatch(ISO_DATE);
      expect(entry.reason.length).toBeGreaterThan(0);
      if (entry.field === "deprecation") {
        expect(typeof entry.feedValue).toBe("string");
      } else {
        expect(RATE_FIELDS.has(entry.field)).toBe(true);
        expect(typeof entry.feedValue).toBe("number");
      }
    }
    const keys = entries.map((entry) => `${entry.model}|${entry.field}|${entry.feed}|${entry.feedValue}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
