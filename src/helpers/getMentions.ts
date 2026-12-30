import { extractAccountMentionTextTokens } from "@/helpers/extractPastedAccountMentionHandles";
import type {
  AccountMentionFragment,
  PostMentionFragment
} from "@/indexer/generated";

const getMentions = (text: string): PostMentionFragment[] => {
  if (!text) {
    return [];
  }

  return extractAccountMentionTextTokens(text).map((token) => {
    const handle = `@${token.localName}`;

    return {
      __typename: "AccountMention",
      account: "",
      namespace: "",
      replace: { from: handle, to: handle }
    } as AccountMentionFragment;
  });
};

export default getMentions;
