import { lazy, Suspense, useState } from "react";
import cn from "@/helpers/cn";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import type { AccountLike } from "@/types/lensFragments";
import Avatar from "./Avatar";
import { useAccountRowContext } from "./context";
import Identity from "./Identity";
import { getLoadedAccountRowBio, loadAccountRowBio } from "./loadBio";
import { Actions, Root, Row } from "./Root";

const Bio = lazy(() => optionalImport(loadAccountRowBio));
const FollowActions = lazy(() =>
  firstScreenModule("FollowActions", () =>
    optionalImport(() => import("./FollowActions"))
  )
);

interface ProfileAccountRowProps {
  account: AccountLike;
  hideFollowWhenMissingRules?: boolean;
  showBio?: boolean;
}

interface BioSlotProps {
  className?: string;
  /** Words only: no links, no line breaks, no translate control. */
  isPlain?: boolean;
  size?: "md" | "lg";
}

interface FollowActionsSlotProps {
  compact?: boolean;
  hideFollowButton?: boolean;
  hideFollowWhenMissingRules?: boolean;
  hideUnfollowButton?: boolean;
  hideWhenSelf?: boolean;
  viewerAddress?: string | null;
}

/**
 * The bio as plain text in the same box while its chunk loads. With a `null`
 * fallback every row first painted without its bio and then grew by two or
 * three lines, pushing the whole list down (CLS 0.18 on Connect).
 */
const BioPlaceholder = ({ className, isPlain, size = "md" }: BioSlotProps) => {
  const { account } = useAccountRowContext();
  const bio =
    account.metadata && "bio" in account.metadata ? account.metadata.bio : null;

  if (!bio) {
    return null;
  }

  if (isPlain) {
    return <p className={className}>{markdownToPlainText(bio)}</p>;
  }

  return (
    <div
      className={cn(
        size === "lg" ? "text-sm sm:text-base" : "text-sm",
        "mt-2 whitespace-pre-line break-words leading-tight sm:leading-snug"
      )}
    >
      {bio}
    </div>
  );
};

const BioSlot = (props: BioSlotProps) => {
  // Chosen once per mount: swapping the lazy wrapper for the loaded component
  // while mounted would remount the bio and restart its translation.
  const [LoadedBio] = useState(getLoadedAccountRowBio);

  if (LoadedBio) {
    return <LoadedBio {...props} />;
  }

  return (
    <Suspense fallback={<BioPlaceholder {...props} />}>
      <Bio {...props} />
    </Suspense>
  );
};

/**
 * The button's place while its code loads. With nothing there every row was a
 * pixel shorter, and a long name first ran to the edge and then jumped back.
 */
const FollowActionsSlot = (props: FollowActionsSlotProps) => (
  <Suspense
    fallback={
      props.hideFollowButton ? null : (
        <span
          aria-hidden
          className="block min-h-9 w-[4.5rem] shrink-0 sm:min-h-10"
        />
      )
    }
  >
    <FollowActions {...props} />
  </Suspense>
);

const ProfileAccountRow = ({
  account,
  hideFollowWhenMissingRules = false,
  showBio = false
}: ProfileAccountRowProps) => (
  <Root account={account}>
    <Row>
      <Identity />
      <Actions>
        <FollowActionsSlot
          hideFollowWhenMissingRules={hideFollowWhenMissingRules}
          hideWhenSelf
        />
      </Actions>
    </Row>
    {showBio ? <BioSlot size="md" /> : null}
  </Root>
);

const AccountRow = {
  Actions,
  Avatar,
  Bio: BioSlot,
  FollowActions: FollowActionsSlot,
  Identity,
  ProfileAccountRow,
  Root,
  Row
};

export default AccountRow;
