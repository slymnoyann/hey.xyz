import type { MouseEvent } from "react";
import { memo, useState } from "react";
import { useFeedActive } from "@/components/Shared/Post/feedActiveContext";
import { useFeedTranslatePostId } from "@/components/Shared/Post/feedTranslateScopeContext";
import { useFeedPostVisibility } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Image from "@/components/Shared/UI/Image";
import Modal from "@/components/Shared/UI/Modal";
import { usePostEarningsThreadContext } from "@/context/PostEarningsThreadContext";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatNativeTokenAmountLabel } from "@/helpers/formatNativeTokenAmountLabel";
import getTokenImage from "@/helpers/getTokenImage";
import { hapticSelection } from "@/helpers/haptics";
import { resolveAuthorSocialPaymentDisplayWei } from "@/helpers/socialPaymentEarningsPostHelpers";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useVisibilityChange } from "@/hooks/browserHooks";
import useAuthorSocialPaymentEarningsWei from "@/hooks/useAuthorSocialPaymentEarningsWei";
import { useLocale } from "@/hooks/useLocale";
import type { ReferencedPostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const earningsActionFrameClassName =
  "relative z-sticky inline-flex h-12 min-h-12 w-fit max-w-full shrink-0 items-center justify-center px-2 font-semibold text-xs tabular-nums sm:text-sm md:text-xs";

/**
 * Stat variant lives in the detail page's stats row, so it takes the same 32px
 * frame and 12px type as the counted stats next to it.
 */
const earningsStatFrameClassName =
  "-mx-1 relative z-sticky inline-flex h-8 min-h-8 w-fit max-w-full cursor-pointer items-center rounded-control px-1.5 outline-none transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover";

interface AuthorSocialPaymentEarningsProps {
  className?: string;
  post: ReferencedPostFragment;
  showZeroBalance?: boolean;
  variant?: "action" | "stat";
}

const AuthorSocialPaymentEarnings = ({
  className,
  post,
  showZeroBalance = false,
  variant = "action"
}: AuthorSocialPaymentEarningsProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const documentVisible = useVisibilityChange();
  const [showModal, setShowModal] = useState(false);
  const feedActive = useFeedActive();
  const feedTranslatePostId = useFeedTranslatePostId();
  const postId = String(post.id);
  const { isPostVisible } = useFeedPostVisibility(postId, feedTranslatePostId);
  const shouldFetchEarnings = feedActive && isPostVisible && documentVisible;
  const postEarningsThread = usePostEarningsThreadContext();
  const {
    data: earningsBreakdown,
    isError,
    isPending
  } = useAuthorSocialPaymentEarningsWei(post, {
    enabled: shouldFetchEarnings
  });

  const frameClassName =
    variant === "stat"
      ? earningsStatFrameClassName
      : earningsActionFrameClassName;

  if (isPending) {
    return (
      <span
        aria-busy={true}
        className={cn(frameClassName, className)}
        // An on-chain read: the server's copy does not wait for it.
        data-late-slot
      >
        <Skeleton className="h-4 w-16 rounded-control" />
      </span>
    );
  }

  if (isError) {
    return (
      <span
        className={cn(frameClassName, "text-text-secondary", className)}
        title={t("account.socialPayment.title")}
      >
        —
      </span>
    );
  }

  if (earningsBreakdown === undefined) {
    return null;
  }

  const earningsWei = resolveAuthorSocialPaymentDisplayWei(
    post,
    earningsBreakdown,
    { threadRootAuthorAddress: postEarningsThread?.threadRootAuthorAddress }
  );

  if (!showZeroBalance && earningsWei === 0n) {
    return null;
  }

  const amountValue = formatNativeTokenAmountLabel(earningsWei);
  const amountLabel = `${amountValue} ${NATIVE_TOKEN_SYMBOL}`;
  const isAuthor = currentAccount?.address === post.author.address;
  const summaryLine = (
    isAuthor
      ? t("account.socialPayment.postSummaryOwner")
      : t("account.socialPayment.postSummaryOther")
  ).replace("{amount}", amountLabel);

  const handleOpenModal = (event: MouseEvent<HTMLButtonElement>): void => {
    stopEventPropagation(event);
    hapticSelection();
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  return (
    <>
      <button
        aria-label={t("account.socialPayment.openPostEarningsAria")}
        className={cn(
          frameClassName,
          variant === "stat"
            ? "border-0 bg-transparent"
            : "cursor-pointer rounded-control border-0 bg-transparent py-0 text-text-secondary underline-offset-2 outline-hidden transition-colors duration-150 ease-standard hover:text-text-primary hover:underline",
          className
        )}
        onClick={handleOpenModal}
        type="button"
      >
        {variant === "stat" ? (
          <span className="inline-flex items-center gap-x-1">
            <span className="text-text-primary text-xs tabular-nums leading-none">
              {amountValue}
            </span>
            <span className="text-text-secondary text-xs leading-none">
              {NATIVE_TOKEN_SYMBOL}
            </span>
          </span>
        ) : (
          `${amountValue} ${NATIVE_TOKEN_SYMBOL}`
        )}
      </button>
      <Modal
        onClose={handleCloseModal}
        show={showModal}
        size="xs"
        title={t("account.socialPayment.title")}
      >
        <div className="flex flex-col gap-y-4 p-5">
          <p className="inline-flex w-full items-center justify-center gap-2 text-center font-semibold text-2xl text-text-primary tabular-nums leading-none">
            <span>{amountValue}</span>
            <Image
              alt={NATIVE_TOKEN_SYMBOL}
              className="block size-[1em] shrink-0 rounded-full"
              height={24}
              src={getTokenImage(NATIVE_TOKEN_SYMBOL)}
              width={24}
            />
          </p>
          <p className="text-pretty text-left text-sm text-text-secondary leading-relaxed">
            {summaryLine} {t("account.socialPayment.detailsIntro")}{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.comments")}
            </span>
            ,{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.reposts")}
            </span>
            , {t("account.socialPayment.and")}{" "}
            <span className="font-medium text-text-primary">
              {t("account.socialPayment.quotes")}
            </span>
            {t("account.socialPayment.detailsOutro")}
          </p>
          <Button
            className="w-full"
            onClick={handleCloseModal}
            outline
            size="lg"
            type="button"
          >
            {t("account.socialPayment.close")}
          </Button>
        </div>
      </Modal>
    </>
  );
};

export default memo(AuthorSocialPaymentEarnings);
