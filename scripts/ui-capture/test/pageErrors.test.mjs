// Page error filtering (#934): WebKit reports the ResizeObserver loop warning
// as an uncaught page error; only that exact message is ignored, every other
// page error still fails the page error check.

import { describe, expect, it } from "vitest";
import { unexpectedPageErrors } from "../lib/browser.mjs";

const WARNING = "ResizeObserver loop completed with undelivered notifications.";

describe("unexpectedPageErrors", () => {
  it("ignores the exact ResizeObserver loop warning", () => {
    expect(unexpectedPageErrors([WARNING, "TypeError: boom"])).toEqual(["TypeError: boom"]);
  });

  it("keeps messages that only resemble the warning", () => {
    const nearMisses = [
      `${WARNING} Extra`,
      "ResizeObserver loop limit exceeded",
      `Error: ${WARNING}`,
    ];
    expect(unexpectedPageErrors(nearMisses)).toEqual(nearMisses);
  });

  it("returns an empty list unchanged", () => {
    expect(unexpectedPageErrors([])).toEqual([]);
  });
});
