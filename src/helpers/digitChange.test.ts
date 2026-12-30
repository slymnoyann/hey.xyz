import { describe, expect, it } from "vitest";
import { digitChange, NO_DIGIT_CHANGE } from "@/helpers/digitChange";

describe("digitChange", () => {
  it("moves only the digits that are new", () => {
    expect(digitChange("13", "14")).toEqual({ changed: [1], isFalling: false });
    expect(digitChange("138", "129")).toEqual({
      changed: [2, 1],
      isFalling: true
    });
  });

  it("counts places from the right when a digit is gained or lost", () => {
    expect(digitChange("99", "100")).toEqual({
      changed: [3, 2, 1],
      isFalling: false
    });
    expect(digitChange("210", "10")).toEqual({ changed: [], isFalling: true });
  });

  it("shows a value that was not there before without a movement", () => {
    expect(digitChange("", "48")).toBe(NO_DIGIT_CHANGE);
    expect(digitChange("1", "")).toBe(NO_DIGIT_CHANGE);
    expect(digitChange("7", "7")).toBe(NO_DIGIT_CHANGE);
  });
});
