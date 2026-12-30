import { useCallback, useMemo } from "react";
import {
  getShareChannels,
  type ShareChannelId,
  type SharePayload,
  type ShareTarget
} from "@/helpers/getShareChannels";
import { canUseNativeShare, shareViaNative } from "@/helpers/shareNative";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";

interface UseShareChannelsOptions {
  embedSnippet?: string;
  target?: ShareTarget;
}

const useShareChannels = (
  payload: SharePayload,
  options: UseShareChannelsOptions = {}
) => {
  const { t } = useLocale();
  const { embedSnippet = "", target = "post" } = options;
  const includeEmbed = embedSnippet.length > 0;
  const channels = useMemo(
    () => getShareChannels(payload, { includeEmbed, target }),
    [includeEmbed, payload, target]
  );
  const copyLink = useCopyToClipboard(payload.url, t("post.menu.linkCopied"));
  const copyEmbed = useCopyToClipboard(
    embedSnippet,
    t("post.menu.embedCodeCopied")
  );
  const supportsNativeShare = useMemo(
    () => canUseNativeShare(payload),
    [payload]
  );

  const shareViaChannel = useCallback(
    (channelId: ShareChannelId) => {
      const channel = channels.find(({ id }) => id === channelId);

      if (!channel) {
        return;
      }

      umami.track(channel.trackEvent);

      if (channelId === "copy") {
        copyLink();
        return;
      }

      if (channelId === "embed") {
        copyEmbed();
        return;
      }

      if (!channel.href) {
        return;
      }

      if (channel.href.startsWith("mailto:")) {
        window.location.assign(channel.href);
        return;
      }

      window.open(channel.href, "_blank", "noopener,noreferrer");
    },
    [channels, copyEmbed, copyLink]
  );

  const tryNativeShare = useCallback(
    async () => shareViaNative(payload, target),
    [payload, target]
  );

  return {
    channels,
    copyEmbed,
    copyLink,
    shareViaChannel,
    supportsNativeShare,
    tryNativeShare
  };
};

export default useShareChannels;
