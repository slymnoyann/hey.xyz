import {
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  keccak256,
  stringToBytes,
  zeroAddress
} from "viem";
import { describe, expect, it } from "vitest";
import { HEY_TREASURY, LENS_GLOBAL_FEED } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import { CREATE_POST_ABI } from "@/helpers/createPostAbi";
import { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import {
  buildSocialPaymentPostRuleAttachConfig,
  canPrepaidOriginalPostOnFeed,
  encodePayForInteraction,
  getOriginalPostSocialPaymentRuleContext,
  getSocialPaymentPostRuleFeeWei,
  isV2OriginalPostRuleContext,
  payForInteractionLastAddress,
  readSocialPaymentGroupAddressFromCreatePostRequest,
  redirectSelfPayoutToTreasury
} from "@/helpers/socialPaymentPostRule";
import { injectSocialPaymentPostRuleIntoCreatePostCalldata } from "@/helpers/socialPaymentPostRuleInject";

const ACCOUNT = "0x1111111111111111111111111111111111111111";
const PAYOUT_AUTHOR = "0x2222222222222222222222222222222222222222";
const FEED = "0x3333333333333333333333333333333333333333";
const ZERO_SALT =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

const lastCallAddress = (data: `0x${string}`) =>
  getAddress(`0x${data.slice(-40)}`);

describe("encodePayForInteraction", () => {
  it("encodes V2 last slot as the Lens account", () => {
    const lastAddress = payForInteractionLastAddress({
      account: ACCOUNT,
      payoutAuthor: PAYOUT_AUTHOR,
      ruleAddress: CONTRACTS.socialPaymentPostRule
    });
    expect(lastAddress).toBe(ACCOUNT);

    const data = encodePayForInteraction({
      actionType: SocialPaymentActionType.COMMENT,
      configSalt: ZERO_SALT,
      feed: FEED,
      lastAddress,
      rootPostId: 1n
    });
    expect(lastCallAddress(data).toLowerCase()).toBe(ACCOUNT.toLowerCase());
  });

  it("encodes original post without group as five arguments", () => {
    const withoutGroup = encodePayForInteraction({
      actionType: SocialPaymentActionType.POST,
      configSalt: ZERO_SALT,
      feed: FEED,
      lastAddress: ACCOUNT,
      rootPostId: 0n
    });
    const withGroup = encodePayForInteraction({
      actionType: SocialPaymentActionType.POST,
      configSalt: ZERO_SALT,
      feed: FEED,
      group: "0x4444444444444444444444444444444444444444",
      lastAddress: ACCOUNT,
      rootPostId: 0n
    });

    expect(lastCallAddress(withoutGroup).toLowerCase()).toBe(
      ACCOUNT.toLowerCase()
    );
    expect(withoutGroup.length).toBeLessThan(withGroup.length);
  });

  it("encodes V2 original-post group as the sixth argument", () => {
    const group = "0x4444444444444444444444444444444444444444";
    const data = encodePayForInteraction({
      actionType: SocialPaymentActionType.POST,
      configSalt: ZERO_SALT,
      feed: FEED,
      group,
      lastAddress: ACCOUNT,
      rootPostId: 0n
    });
    expect(lastCallAddress(data).toLowerCase()).toBe(group.toLowerCase());
  });

  it("encodes V1 last slot as payoutAuthor, including treasury self-redirect", () => {
    const redirected = redirectSelfPayoutToTreasury(ACCOUNT, ACCOUNT);
    expect(redirected?.toLowerCase()).toBe(HEY_TREASURY.toLowerCase());

    const lastAddress = payForInteractionLastAddress({
      account: ACCOUNT,
      payoutAuthor: redirected ?? PAYOUT_AUTHOR,
      ruleAddress: CONTRACTS.socialPaymentPostRuleV1
    });
    expect(lastAddress.toLowerCase()).toBe(HEY_TREASURY.toLowerCase());

    const data = encodePayForInteraction({
      actionType: SocialPaymentActionType.COMMENT,
      configSalt: ZERO_SALT,
      feed: FEED,
      lastAddress,
      rootPostId: 1n
    });
    expect(lastCallAddress(data).toLowerCase()).toBe(
      HEY_TREASURY.toLowerCase()
    );
  });
});

describe("getSocialPaymentPostRuleFeeWei", () => {
  it("charges a flat 0.09 GHO on V2 and keeps V1 action fees", () => {
    expect(
      getSocialPaymentPostRuleFeeWei({
        actionType: SocialPaymentActionType.COMMENT,
        ruleAddress: CONTRACTS.socialPaymentPostRule
      })
    ).toBe(9n * 10n ** 16n);

    expect(
      getSocialPaymentPostRuleFeeWei({
        actionType: SocialPaymentActionType.COMMENT,
        ruleAddress: CONTRACTS.socialPaymentPostRuleV1
      })
    ).toBe(2n * 10n ** 16n);

    expect(getSocialPaymentPostRuleFeeWei(SocialPaymentActionType.POST)).toBe(
      3n * 10n ** 16n
    );
  });
});

describe("original post V2 context", () => {
  it("uses entity id 0, zero salt, and the V2 attach address", () => {
    const context = getOriginalPostSocialPaymentRuleContext(FEED, ACCOUNT);
    expect(context).not.toBeNull();
    expect(context?.rootPostId).toBe(0n);
    expect(context?.configSalt).toBe(ZERO_SALT);
    expect(context?.ruleAddress).toBe(CONTRACTS.socialPaymentPostRule);
    expect(context?.actionType).toBe(SocialPaymentActionType.POST);
    expect(context?.feedAddress).toBe(FEED);
  });

  it("falls back to the Lens global feed when none is provided", () => {
    const context = getOriginalPostSocialPaymentRuleContext(null, ACCOUNT);
    expect(context?.feedAddress.toLowerCase()).toBe(
      LENS_GLOBAL_FEED.toLowerCase()
    );
    expect(context?.group).toBeUndefined();
    expect(
      context != null && canPrepaidOriginalPostOnFeed(context.feedAddress)
    ).toBe(true);

    expect(
      getOriginalPostSocialPaymentRuleContext(
        zeroAddress,
        ACCOUNT
      )?.feedAddress.toLowerCase()
    ).toBe(LENS_GLOBAL_FEED.toLowerCase());
  });

  it("keeps separate prepaid when a group is attached to a V2 original post", () => {
    const group = "0x4444444444444444444444444444444444444444";
    const context = getOriginalPostSocialPaymentRuleContext(
      FEED,
      ACCOUNT,
      group
    );
    expect(context).not.toBeNull();
    expect(context != null && isV2OriginalPostRuleContext(context)).toBe(true);
    expect(
      context != null && canPrepaidOriginalPostOnFeed(context.feedAddress)
    ).toBe(true);
    expect(
      readSocialPaymentGroupAddressFromCreatePostRequest({
        rules: {
          required: [
            { unknownRule: buildSocialPaymentPostRuleAttachConfig({ group }) }
          ]
        }
      })?.toLowerCase()
    ).toBe(group.toLowerCase());
  });

  it("keeps separate prepaid when the original post has no group", () => {
    const context = getOriginalPostSocialPaymentRuleContext(FEED, ACCOUNT);
    expect(context).not.toBeNull();
    expect(context != null && isV2OriginalPostRuleContext(context)).toBe(true);
    expect(
      readSocialPaymentGroupAddressFromCreatePostRequest({
        rules: {
          required: [{ unknownRule: buildSocialPaymentPostRuleAttachConfig() }]
        }
      })
    ).toBeUndefined();
  });
});

describe("buildSocialPaymentPostRuleAttachConfig", () => {
  it("attaches V2 without treasury or Action Hub params", () => {
    const config = buildSocialPaymentPostRuleAttachConfig();
    expect(config.address).toBe(CONTRACTS.socialPaymentPostRule);

    const keys = new Set(
      (config.params ?? []).flatMap((param) =>
        param.raw?.key ? [param.raw.key] : []
      )
    );
    expect(
      keys.has(keccak256(stringToBytes("lens.param.postsRestricted")))
    ).toBe(true);
    expect(keys.has(keccak256(stringToBytes("lens.param.treasury")))).toBe(
      false
    );
    expect(
      keys.has(keccak256(stringToBytes("lens.param.socialPaymentAction")))
    ).toBe(false);
  });

  it("includes lens.param.group when a group feed is selected", () => {
    const group = "0x4444444444444444444444444444444444444444";
    const config = buildSocialPaymentPostRuleAttachConfig({ group });
    const groupParam = (config.params ?? []).find(
      (param) => param.raw?.key === keccak256(stringToBytes("lens.param.group"))
    );

    expect(groupParam?.raw?.data?.toLowerCase()).toContain(
      group.slice(2).toLowerCase()
    );
  });
});

describe("original post prepaid feed", () => {
  it("allows prepaid on a real feed and rejects the zero feed", () => {
    expect(canPrepaidOriginalPostOnFeed(FEED)).toBe(true);
    expect(canPrepaidOriginalPostOnFeed(zeroAddress)).toBe(false);
    expect(canPrepaidOriginalPostOnFeed(null)).toBe(false);
  });
});

describe("createPost rule inject encoder", () => {
  const group = "0x4444444444444444444444444444444444444444";

  it("injects lens.param.group and the processCreatePost selector", () => {
    const injected = injectSocialPaymentPostRuleIntoCreatePostCalldata(
      encodeFunctionData({
        abi: CREATE_POST_ABI,
        args: [
          {
            author: ACCOUNT,
            contentURI: "lens://test",
            extraData: [],
            quotedPostId: 0n,
            repliedPostId: 0n,
            repostedPostId: 0n,
            ruleChanges: []
          },
          [],
          [],
          [],
          []
        ],
        functionName: "createPost"
      }),
      { group, ruleAddress: CONTRACTS.socialPaymentPostRule }
    );
    const parsed = decodeFunctionData({
      abi: CREATE_POST_ABI,
      data: injected
    });
    const ruleChange = parsed.args[0].ruleChanges[0];

    expect(ruleChange.ruleAddress.toLowerCase()).toBe(
      CONTRACTS.socialPaymentPostRule.toLowerCase()
    );
    expect(ruleChange.selectorChanges[0].ruleSelector).toBe("0x2194fb46");
    expect(
      ruleChange.configurationChanges.ruleParams.some((param) =>
        param.value.toLowerCase().includes(group.slice(2).toLowerCase())
      )
    ).toBe(true);
  });
});
