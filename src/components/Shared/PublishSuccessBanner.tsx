import { memo, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { hapticSelection } from "@/helpers/haptics";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import {
  type PublishSuccessKind,
  usePublishSuccessBannerStore
} from "@/store/non-persisted/post/usePublishSuccessBannerStore";

const SUCCESS_MESSAGE_KEY: Record<PublishSuccessKind, TranslationKey> = {
  comment: "post.publish.publishedSuccessComment",
  post: "post.publish.publishedSuccess",
  quote: "post.publish.publishedSuccessQuote",
  repost: "post.repost.success"
};

/** One slot: a newer publish replaces the previous confirmation in place. */
const PUBLISH_SUCCESS_TOAST_ID = "hey-publish-success";
const PUBLISH_SUCCESS_TOAST_MS = 5000;

/**
 * "Post / comment / quote published" and "Reposted" confirmations.
 *
 * Shown through the site's standard toast (same card, icon, placement and
 * timing as every other toast) instead of a separate pill. This component
 * stays mounted inside the router only so the "View" action can use the
 * router and the home-feed scroll capture.
 */
const PublishSuccessBanner = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();
  const { banner, dismiss } = usePublishSuccessBannerStore();

  // The toast outlives this render; its action must read the current route,
  // not the one at publish time.
  const latest = useRef({ captureHomeFeedBeforeNavigate, navigate, pathname });
  latest.current = { captureHomeFeedBeforeNavigate, navigate, pathname };

  const nonce = banner?.nonce;

  useEffect(() => {
    if (!banner) {
      return;
    }

    const path = banner.slug ? `/posts/${banner.slug}` : null;

    toast.success(t(SUCCESS_MESSAGE_KEY[banner.kind]), {
      action: path
        ? {
            label: t("post.publish.view"),
            onClick: () => {
              hapticSelection();
              dismiss();

              const current = latest.current;

              if (current.pathname === path) {
                return;
              }

              current.captureHomeFeedBeforeNavigate(path);
              current.navigate(path);
            }
          }
        : undefined,
      duration: PUBLISH_SUCCESS_TOAST_MS,
      id: PUBLISH_SUCCESS_TOAST_ID
    });
    // Re-run per publish (nonce), not when translations or the route change.
  }, [nonce]);

  return null;
};

export default memo(PublishSuccessBanner);
