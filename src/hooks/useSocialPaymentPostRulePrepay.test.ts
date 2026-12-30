import type { Address } from "viem";
import { describe, expect, it, vi } from "vitest";
import type { SocialPaymentPostRuleContext } from "@/helpers/socialPaymentPostRule";
import {
  resolveVerifiedPostRulePlan,
  type SocialPaymentPostRulePrepayOutcome
} from "@/hooks/useSocialPaymentPostRulePrepay";

vi.mock("wagmi", () => ({ useConfig: () => ({}) }));

const ACCOUNT = "0x1111111111111111111111111111111111111111" as Address;
const OTHER = "0x2222222222222222222222222222222222222222" as Address;

type Plan = Extract<SocialPaymentPostRulePrepayOutcome, { kind: "postRule" }>;

const basePlan = (overrides: Partial<Plan> = {}): Plan => ({
  alreadyPrepaid: false,
  context: {} as SocialPaymentPostRuleContext,
  kind: "postRule",
  processingParams: [],
  ...overrides
});

describe("resolveVerifiedPostRulePlan", () => {
  it("reuses the pre-mutation read for the same payer", async () => {
    const hydrate = vi.fn();
    const plan = basePlan({ alreadyPrepaid: true, hydratedPayer: ACCOUNT });

    const result = await resolveVerifiedPostRulePlan(
      plan,
      ACCOUNT.toUpperCase().replace("0X", "0x") as Address,
      ACCOUNT,
      hydrate
    );

    expect(result).toBe(plan);
    expect(hydrate).not.toHaveBeenCalled();
  });

  it("reads again when the payer differs", async () => {
    const hydrated = basePlan({ alreadyPrepaid: true, hydratedPayer: OTHER });
    const hydrate = vi.fn().mockResolvedValue(hydrated);

    const result = await resolveVerifiedPostRulePlan(
      basePlan({ hydratedPayer: ACCOUNT }),
      OTHER,
      ACCOUNT,
      hydrate
    );

    expect(hydrate).toHaveBeenCalledWith(expect.anything(), OTHER);
    expect(result).toBe(hydrated);
  });

  it("reads again when the earlier read failed", async () => {
    const hydrate = vi.fn().mockResolvedValue(basePlan());

    await resolveVerifiedPostRulePlan(basePlan(), null, ACCOUNT, hydrate);

    expect(hydrate).toHaveBeenCalledWith(expect.anything(), ACCOUNT);
  });
});
