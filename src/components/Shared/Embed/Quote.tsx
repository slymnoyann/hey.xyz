import QuotedPost from "@/components/Post/QuotedPost";
import type { PostFragment, QuoteEmbedPostFragment } from "@/indexer/generated";
import Wrapper from "./Wrapper";

interface QuoteProps {
  compactMedia?: boolean;
  post: PostFragment | QuoteEmbedPostFragment;
}

const Quote = ({ compactMedia = false, post }: QuoteProps) => {
  if (!post) {
    return null;
  }

  return (
    <Wrapper zeroPadding>
      <QuotedPost
        mediaDensity={compactMedia ? "quotedNested" : "quoted"}
        post={post}
      />
    </Wrapper>
  );
};

export default Quote;
