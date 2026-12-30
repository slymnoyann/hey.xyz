import { getSimplePaymentDetails } from "@/helpers/rules";
import {
  type GroupFragment,
  type GroupRules,
  GroupRuleType,
  GroupRuleUnsatisfiedReason,
  type LoggedInGroupOperationsFragment
} from "@/indexer/generated";

type CanJoinOutcome = LoggedInGroupOperationsFragment["canJoin"];

type GroupJoinBlockReason = "banned" | "cannotJoin" | "tokenGated";

type GroupJoinAction =
  | { kind: "blocked"; reason: GroupJoinBlockReason }
  | { kind: "join" }
  | { kind: "request" }
  | { kind: "superJoin" };

const hasGroupRuleType = (
  rules: GroupRules | null | undefined,
  type: GroupRuleType
): boolean => {
  if (!rules) {
    return false;
  }

  return [...(rules.required ?? []), ...(rules.anyOf ?? [])].some(
    (rule) => rule.type === type
  );
};

export const groupRequiresMembershipApproval = (
  group: Pick<GroupFragment, "membershipApprovalEnabled" | "rules">
): boolean =>
  Boolean(group.membershipApprovalEnabled) ||
  hasGroupRuleType(group.rules as GroupRules, GroupRuleType.MembershipApproval);

const collectUnsatisfiedReasons = (
  canJoin: CanJoinOutcome | null | undefined
): GroupRuleUnsatisfiedReason[] => {
  if (canJoin?.__typename !== "GroupOperationValidationFailed") {
    return [];
  }

  const rules = canJoin.unsatisfiedRules;
  if (!rules) {
    return [];
  }

  return [...rules.required, ...rules.anyOf].map((item) => item.reason);
};

export const resolveGroupJoinAction = (
  group: GroupFragment
): GroupJoinAction => {
  if (group.operations?.isBanned) {
    return { kind: "blocked", reason: "banned" };
  }

  const { amount: requiredSimplePayment } = getSimplePaymentDetails(
    group.rules as GroupRules
  );
  if (requiredSimplePayment) {
    return { kind: "superJoin" };
  }

  const canJoin = group.operations?.canJoin;
  const isJoinFailed = canJoin?.__typename === "GroupOperationValidationFailed";
  const unsatisfiedReasons = collectUnsatisfiedReasons(canJoin);
  const isTokenGatedBlocked =
    unsatisfiedReasons.includes(
      GroupRuleUnsatisfiedReason.TokenGatedAccountJoiningNotATokenHolder
    ) ||
    (isJoinFailed &&
      hasGroupRuleType(group.rules as GroupRules, GroupRuleType.TokenGated));

  if (isTokenGatedBlocked) {
    return { kind: "blocked", reason: "tokenGated" };
  }

  const requiresApproval =
    groupRequiresMembershipApproval(group) ||
    unsatisfiedReasons.includes(
      GroupRuleUnsatisfiedReason.MembershipApprovalRequired
    );

  if (isJoinFailed && !requiresApproval) {
    return { kind: "blocked", reason: "cannotJoin" };
  }

  if (requiresApproval) {
    return { kind: "request" };
  }

  return { kind: "join" };
};
