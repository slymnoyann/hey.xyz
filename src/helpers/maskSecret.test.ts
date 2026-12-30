import { describe, expect, it } from "vitest";
import { maskSecret } from "@/helpers/maskSecret";

describe("maskSecret", () => {
  it("masks empty values", () => {
    expect(maskSecret(null)).toBe("••••");
    expect(maskSecret("")).toBe("••••");
  });

  it("keeps only the last four characters", () => {
    expect(maskSecret("abcdefghijklmnopqrstuvwxyz")).toBe("•••• wxyz");
  });

  it("does not reveal short secrets", () => {
    expect(maskSecret("abcd")).toBe("••••");
  });
});
