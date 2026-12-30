import { describe, expect, it } from "vitest";
import {
  groupRequiresMembershipApproval,
  resolveGroupJoinAction
} from "@/helpers/resolveGroupJoinAction";
import {
  type GroupFragment,
  GroupRuleType,
  GroupRuleUnsatisfiedReason
} from "@/indexer/generated";

const emptyRules = { anyOf: [], required: [] };

const group = (
  overrides: Partial<GroupFragment> & {
    operations?: GroupFragment["operations"];
    rules?: GroupFragment["rules"];
  } = {}
): GroupFragment =>
  ({
    address: "0xgroup",
    membershipApprovalEnabled: false,
    operations: null,
    owner: "0xowner",
    rules: emptyRules,
    ...overrides
  }) as GroupFragment;

describe("groupRequiresMembershipApproval", () => {
  it("is true when the group flag is set", () => {
    expect(
      groupRequiresMembershipApproval(
        group({ membershipApprovalEnabled: true })
      )
    ).toBe(true);
  });

  it("is true when a membership approval rule exists", () => {
    expect(
      groupRequiresMembershipApproval(
        group({
          rules: {
            anyOf: [],
            required: [{ id: "1", type: GroupRuleType.MembershipApproval }]
          } as GroupFragment["rules"]
        })
      )
    ).toBe(true);
  });
});

describe("resolveGroupJoinAction", () => {
  it("blocks banned accounts", () => {
    expect(
      resolveGroupJoinAction(
        group({
          operations: {
            canJoin: { __typename: "GroupOperationValidationPassed" },
            hasRequestedMembership: false,
            id: "ops",
            isBanned: true,
            isMember: false
          }
        })
      )
    ).toEqual({ kind: "blocked", reason: "banned" });
  });

  it("opens super join when a payment is required", () => {
    expect(
      resolveGroupJoinAction(
        group({
          rules: {
            anyOf: [],
            required: [
              {
                config: [
                  {
                    __typename: "BigDecimalKeyValue",
                    bigDecimal: "1",
                    key: "amount"
                  }
                ],
                id: "pay",
                type: GroupRuleType.SimplePayment
              }
            ]
          } as GroupFragment["rules"]
        })
      )
    ).toEqual({ kind: "superJoin" });
  });

  it("blocks token-gated failures", () => {
    expect(
      resolveGroupJoinAction(
        group({
          operations: {
            canJoin: {
              __typename: "GroupOperationValidationFailed",
              reason: "Token gated",
              unsatisfiedRules: {
                anyOf: [],
                required: [
                  {
                    message: "Not a token holder",
                    reason:
                      GroupRuleUnsatisfiedReason.TokenGatedAccountJoiningNotATokenHolder
                  }
                ]
              }
            },
            hasRequestedMembership: false,
            id: "ops",
            isBanned: false,
            isMember: false
          }
        })
      )
    ).toEqual({ kind: "blocked", reason: "tokenGated" });
  });

  it("uses the request flow when approval is required", () => {
    expect(
      resolveGroupJoinAction(group({ membershipApprovalEnabled: true }))
    ).toEqual({ kind: "request" });
  });

  it("blocks other failed canJoin outcomes", () => {
    expect(
      resolveGroupJoinAction(
        group({
          operations: {
            canJoin: {
              __typename: "GroupOperationValidationFailed",
              reason: "Not allowed"
            },
            hasRequestedMembership: false,
            id: "ops",
            isBanned: false,
            isMember: false
          }
        })
      )
    ).toEqual({ kind: "blocked", reason: "cannotJoin" });
  });

  it("allows join when canJoin passed", () => {
    expect(
      resolveGroupJoinAction(
        group({
          operations: {
            canJoin: { __typename: "GroupOperationValidationPassed" },
            hasRequestedMembership: false,
            id: "ops",
            isBanned: false,
            isMember: false
          }
        })
      )
    ).toEqual({ kind: "join" });
  });
});
