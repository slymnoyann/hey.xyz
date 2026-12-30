import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import type { TranslationKey } from "@/i18n/createTranslator";

export type ShareChannelId =
  | "copy"
  | "embed"
  | "email"
  | "telegram"
  | "whatsapp"
  | "x";

export interface ShareChannel {
  href?: string;
  id: ShareChannelId;
  labelKey: TranslationKey;
  trackEvent: string;
}

export interface SharePayload {
  text: string;
  title: string;
  url: string;
}

export type ShareTarget = "group" | "post";

interface GetShareChannelsOptions {
  includeEmbed?: boolean;
  target?: ShareTarget;
}

export const getShareChannels = (
  payload: SharePayload,
  options: GetShareChannelsOptions = {}
): ShareChannel[] => {
  const { target = "post", includeEmbed = false } = options;
  const cleanText = payload.text.trim();
  const cleanTitle = payload.title.trim();
  const cleanUrl = payload.url.trim();
  const encodedUrl = encodeURIComponentSafe(cleanUrl);
  const encodedText = encodeURIComponentSafe(cleanText);
  const encodedTitle = encodeURIComponentSafe(cleanTitle);
  const combinedBody = cleanText ? `${cleanText}\n\n${cleanUrl}` : cleanUrl;
  const encodedBody = encodeURIComponentSafe(combinedBody);

  const xHref = cleanText
    ? `https://x.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`
    : `https://x.com/intent/tweet?url=${encodedUrl}`;
  // Use api.whatsapp.com/send directly: wa.me/?text= routes through a redirector
  // that corrupts 4-byte UTF-8 emojis into U+FFFD () on desktop / WhatsApp Web.
  const whatsappHref = `https://api.whatsapp.com/send?text=${encodedBody}`;
  const telegramHref = cleanText
    ? `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`
    : `https://t.me/share/url?url=${encodedUrl}`;
  const emailHref = cleanTitle
    ? `mailto:?subject=${encodedTitle}&body=${encodedBody}`
    : `mailto:?body=${encodedBody}`;

  const channels: ShareChannel[] = [
    {
      id: "copy",
      labelKey: "post.menu.copyLink",
      trackEvent: `share_${target}_copy`
    }
  ];

  if (includeEmbed) {
    channels.push({
      id: "embed",
      labelKey: "post.menu.copyEmbedCode",
      trackEvent: `share_${target}_embed`
    });
  }

  channels.push(
    {
      href: xHref,
      id: "x",
      labelKey: "post.menu.shareViaX",
      trackEvent: `share_${target}_x`
    },
    {
      href: whatsappHref,
      id: "whatsapp",
      labelKey: "post.menu.shareViaWhatsapp",
      trackEvent: `share_${target}_whatsapp`
    },
    {
      href: telegramHref,
      id: "telegram",
      labelKey: "post.menu.shareViaTelegram",
      trackEvent: `share_${target}_telegram`
    },
    {
      href: emailHref,
      id: "email",
      labelKey: "post.menu.shareViaEmail",
      trackEvent: `share_${target}_email`
    }
  );

  return channels;
};
