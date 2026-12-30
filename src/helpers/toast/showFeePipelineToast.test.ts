import { describe, expect, it } from "vitest";
import { splitFeePipelineToastMessage } from "@/helpers/toast/showFeePipelineToast";

describe("splitFeePipelineToastMessage", () => {
  it("splits on sentence boundaries", () => {
    expect(
      splitFeePipelineToastMessage(
        "Bekleyen ağ ücreti tamamlanamadı. Tekrar deneyin."
      )
    ).toEqual({
      description: "Tekrar deneyin.",
      title: "Bekleyen ağ ücreti tamamlanamadı."
    });
  });

  it("splits on em dashes", () => {
    expect(
      splitFeePipelineToastMessage(
        "You have a post with an incomplete network fee. Your post is saved — complete payment when ready."
      )
    ).toEqual({
      description: "complete payment when ready.",
      title:
        "You have a post with an incomplete network fee. Your post is saved"
    });
  });
});
