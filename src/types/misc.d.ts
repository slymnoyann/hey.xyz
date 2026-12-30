import type {
  Maybe,
  MetadataLicenseType,
  PostMentionFragment
} from "@/indexer/generated";

export interface NewAttachment {
  file?: File;
  height?: number;
  id?: string;
  mimeType: string;
  previewUri: string;
  type: "Audio" | "Image" | "Video";
  uri?: string;
  width?: number;
}

export interface Emoji {
  aliases: string[];
  category: string;
  categoryKey?: string;
  description: string;
  emoji: string;
  search?: string;
  tags: string[];
  /** Local custom emoji image (picker + Markup shortcode expansion). */
  url?: string;
}

export interface EmojiOverride {
  description?: string;
  tags?: string[];
}

export type EmojiOverrides = Record<string, EmojiOverride>;

export interface MarkupLinkProps {
  interactiveLinks?: boolean;
  linkPreviewUrl?: string | null;
  /** Full post markup content — used to decide standalone preview-link hiding. */
  markupContent?: string;
  mentions?: PostMentionFragment[];
  title?: string;
}

export interface MetadataAsset {
  alt?: string;
  artist?: string;
  cover?: string;
  durationSeconds?: number;
  height?: number;
  license?: Maybe<MetadataLicenseType>;
  title?: string;
  type: "Audio" | "Image" | "Video";
  uri: string;
  width?: number;
}

export interface AttachmentData {
  alt?: string;
  artist?: string | null;
  coverUri?: string;
  height?: number;
  type: "Audio" | "Image" | "Video";
  uri: string;
  width?: number;
}
