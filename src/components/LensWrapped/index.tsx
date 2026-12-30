import {
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  PhotoIcon,
  UserCircleIcon
} from "@heroicons/react/24/outline";
import { type FormEvent, useCallback, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import LensWrappedCard from "@/components/LensWrapped/LensWrappedCard";
import LensWrappedLoading from "@/components/LensWrapped/LensWrappedLoading";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import Input from "@/components/Shared/UI/Input";
import { SITE_URL, TRANSFORMS } from "@/data/constants";
import {
  LENS_WRAPPED_PATH,
  LENS_WRAPPED_SCAN_CEILING
} from "@/data/lensWrapped";
import { isActivePremiumTier, PREMIUM_TIER_BADGE_URLS } from "@/data/premium";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { applyLensFeedTotals } from "@/helpers/lensWrapped/buildLensWrapped";
import {
  buildLensWrappedCardData,
  buildLensWrappedPostText
} from "@/helpers/lensWrapped/lensWrappedCardData";
import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import { useLensWrappedScan } from "@/hooks/useLensWrappedScan";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getLensWrappedPage } from "@/i18n/locales/pages/lensWrapped";
import { useAccountQuery, useAccountStatsQuery } from "@/indexer/generated";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/** "@lens/stani", "lens/stani" and "stani" all mean the same account. */
const normalizeLookup = (value: string): string =>
  value
    .trim()
    .replace(/^@/, "")
    .replace(/^lens\//i, "")
    .toLowerCase();

const XLogoIcon = () => (
  <svg
    aria-hidden="true"
    className="size-4"
    fill="currentColor"
    viewBox="0 0 24 24"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const siteHost = (): string => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return "hey.xyz";
  }
};

const LensWrapped = () => {
  const { username: routeUsername } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { locale } = useLocale();
  const content = getLensWrappedPage(locale);
  const [lookup, setLookup] = useState("");
  const [isRendering, setIsRendering] = useState(false);
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const { handleUploadAttachments } = useUploadAttachments();

  const localName = routeUsername ? normalizeLookup(routeUsername) : null;
  // Without a username in the address, the card is the reader's own.
  const ownAddress = localName ? null : (currentAccount?.address ?? null);
  const year = new Date().getFullYear();

  const accountQuery = useAccountQuery({
    fetchPolicy: "cache-first",
    skip: !(localName || ownAddress),
    variables: {
      request: localName ? { username: { localName } } : { address: ownAddress }
    }
  });
  const account = accountQuery.data?.account ?? null;
  // The reader's own address is known before the account query lands, so the
  // scan starts at once.
  const address =
    (account?.address as string | undefined) ?? ownAddress ?? undefined;

  const statsQuery = useAccountStatsQuery({
    fetchPolicy: "cache-first",
    skip: !address,
    variables: { request: { account: address } }
  });
  const feedStats = statsQuery.data?.accountStats?.feedStats ?? null;
  const followers =
    statsQuery.data?.accountStats?.graphFollowStats?.followers ?? null;

  const scan = useLensWrappedScan(address, year);
  const premium = usePremiumTier(address);
  const badgeUrl =
    isActivePremiumTier(premium.tier) &&
    isPremiumSubscriptionActive(premium.expiry)
      ? `/premium/${PREMIUM_TIER_BADGE_URLS[premium.tier].split("/").pop()}`
      : null;

  const handle = account?.username?.localName ?? null;
  // A looked-up username can still be the reader's own account.
  const isOwnCard =
    Boolean(currentAccount && account) &&
    currentAccount?.address.toLowerCase() === account?.address.toLowerCase();
  // "Get yours" sends readers to make their own card, not to this one.
  const getYoursUrl = `${SITE_URL}${LENS_WRAPPED_PATH}`;

  // Every source must be final before anything is painted: the scan, Lens's
  // own totals and followers, and the premium seal.
  const isReady =
    scan.status === "ready" &&
    Boolean(account) &&
    !statsQuery.loading &&
    !premium.isLoading;

  const card = useMemo(
    () =>
      account && scan.report && isReady
        ? buildLensWrappedCardData({
            avatarUrl: getAvatar(account, TRANSFORMS.AVATAR_BIG),
            badgeUrl,
            createdAt:
              typeof account.createdAt === "string" ? account.createdAt : null,
            followers,
            handle,
            isPartial: scan.didHitCeiling,
            name: getAccount(account).name,
            report: applyLensFeedTotals(scan.report, feedStats),
            shareLabel: `${siteHost()}${LENS_WRAPPED_PATH}`,
            year
          })
        : null,
    [
      account,
      badgeUrl,
      feedStats,
      followers,
      handle,
      isReady,
      scan.didHitCeiling,
      scan.report,
      year
    ]
  );

  // Lens's own count leaves out community feeds, so it can be far below what
  // the scan finds. An easing curve keeps the bar moving instead of parking at
  // the end while the longest stream is still paging.
  const estimate = Math.max(feedStats?.posts ?? 0, 500);
  const progress = 1 - Math.exp(-scan.scanned / estimate);

  const handleLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = normalizeLookup(lookup);

    if (!next) {
      return;
    }

    hapticSelection();
    setLookup("");
    navigate(`${LENS_WRAPPED_PATH}/${encodeURIComponent(next)}`);
  };

  const renderImage = useCallback(async (): Promise<Blob | null> => {
    if (!card) {
      return null;
    }

    setIsRendering(true);

    try {
      const { renderLensWrappedCard } = await import(
        "@/helpers/lensWrapped/renderLensWrappedCard"
      );

      return await renderLensWrappedCard(card);
    } catch {
      toast.error(content.actions.imageFailed);
      return null;
    } finally {
      setIsRendering(false);
    }
  }, [card, content.actions.imageFailed]);

  const filename = `lens-wrapped-${year}${handle ? `-${handle}` : ""}.png`;

  /** Browsers without image clipboard support get the PNG as a download. */
  const downloadImage = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyImage = async () => {
    hapticSelection();

    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      const blob = await renderImage();

      if (blob) {
        downloadImage(blob);
      }

      return;
    }

    // The item takes a promise so Safari still counts the write as part of
    // the click while the card is being drawn.
    let didRender = false;
    const png = renderImage().then((blob) => {
      if (!blob) {
        throw new Error("lens-wrapped: image render failed");
      }

      didRender = true;
      return blob;
    });

    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": png })
      ]);
      toast.success(content.actions.imageCopied);
    } catch {
      // renderImage already reported a failed render.
      if (didRender) {
        toast.error(content.actions.copyFailed);
      }
    }
  };

  const handleShareOnX = () => {
    if (!card) {
      return;
    }

    hapticSelection();
    const text = encodeURIComponentSafe(
      buildLensWrappedPostText(card, getYoursUrl, {
        isOwn: isOwnCard,
        platform: "x"
      })
    );
    window.open(
      `https://x.com/intent/tweet?text=${text}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleShareOnHey = async () => {
    if (!card) {
      return;
    }

    hapticSelection();

    // Signed out: the button stays, and asks to log in first.
    if (!currentAccount) {
      setShowAuthModal(true, "login");
      return;
    }

    const blob = await renderImage();

    if (!blob) {
      return;
    }

    if (isComposerEmpty) {
      setPostContent(
        buildLensWrappedPostText(card, getYoursUrl, {
          isOwn: isOwnCard,
          platform: "hey"
        })
      );
    }

    openComposeModal();

    try {
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], filename, { type: "image/png" }));
      await handleUploadAttachments(transfer.files);
    } catch {
      toast.error(content.actions.imageFailed);
    }
  };

  const isAccountMissing =
    Boolean(localName) && !accountQuery.loading && !account;
  const needsLookup = !(localName || ownAddress);

  return (
    <PageLayoutFeed title={content.pageTitle}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        title={content.title}
        titleAs="h1"
      />
      <div className={PROFILE_SHELL_CLASS}>
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <p className="text-sm text-text-secondary leading-relaxed">
            {formatTranslation(content.intro, { year })}
          </p>

          <form className="flex items-end gap-2" onSubmit={handleLookup}>
            <Input
              aria-label={content.lookup.label}
              autoCapitalize="none"
              autoComplete="off"
              onChange={(event) => setLookup(event.target.value)}
              placeholder={content.lookup.placeholder}
              prefix="@"
              spellCheck={false}
              value={lookup}
              wrapperClassName="flex-1"
            />
            <Button
              className="shrink-0 whitespace-nowrap"
              disabled={!normalizeLookup(lookup)}
              outline
              type="submit"
            >
              {content.lookup.button}
            </Button>
          </form>

          {needsLookup ? (
            <EmptyState
              icon={<UserCircleIcon />}
              message={content.lookup.signedOut}
            />
          ) : isAccountMissing ? (
            <EmptyState
              icon={<MagnifyingGlassIcon />}
              message={content.notFound}
            />
          ) : scan.status === "error" ? (
            <EmptyState
              icon={<ExclamationTriangleIcon />}
              message={
                <span className="flex flex-col items-center gap-3">
                  {content.error}
                  <Button onClick={scan.retry} outline size="sm">
                    {content.retry}
                  </Button>
                </span>
              }
            />
          ) : card ? (
            <>
              <LensWrappedCard card={card} />

              {/* Fills the card width: three equal buttons, or Hey on its own row
                  above the other two on narrow screens. */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Button
                  className="col-span-2 w-full sm:col-span-1"
                  icon={
                    <img
                      alt=""
                      className="size-4"
                      height={16}
                      src="/logo-nav.png"
                      width={16}
                    />
                  }
                  loading={isRendering}
                  onClick={() => void handleShareOnHey()}
                  size="lg"
                >
                  {content.actions.shareOnHey}
                </Button>
                <Button
                  className="w-full"
                  icon={<XLogoIcon />}
                  onClick={handleShareOnX}
                  outline
                  size="lg"
                >
                  {content.actions.shareOnX}
                </Button>
                <Button
                  className="w-full"
                  icon={<PhotoIcon aria-hidden className="size-icon-sm" />}
                  onClick={() => void handleCopyImage()}
                  outline
                  size="lg"
                >
                  {content.actions.copyImage}
                </Button>
              </div>

              {scan.didHitCeiling ? (
                <p className="text-text-secondary text-xs">
                  {formatTranslation(content.partialNote, {
                    count: formatLocaleNumber(
                      LENS_WRAPPED_SCAN_CEILING,
                      {},
                      locale
                    )
                  })}
                </p>
              ) : null}
            </>
          ) : (
            <LensWrappedLoading
              progress={progress}
              status={formatTranslation(content.scanning, {
                count: formatLocaleNumber(scan.scanned, {}, locale)
              })}
              title={content.loadingTitle}
            />
          )}
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default LensWrapped;
