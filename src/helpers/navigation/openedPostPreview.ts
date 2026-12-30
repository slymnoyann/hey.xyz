import type { ComponentType } from "react";
import type { AnyPostFragment } from "@/indexer/generated";

type OpenedPostPreview = ComponentType<{ post: AnyPostFragment }>;

let preview: OpenedPostPreview | null = null;

/**
 * The feed hands over how it draws a post. The post page's stand-in is part of
 * the shell and must not import the feed's code; whoever taps a post in a feed
 * has that code already, and sees the same post instead of grey boxes while the
 * page itself is still on its way.
 */
export const registerOpenedPostPreview = (component: OpenedPostPreview) => {
  preview = component;
};

export const getOpenedPostPreview = (): OpenedPostPreview | null => preview;
