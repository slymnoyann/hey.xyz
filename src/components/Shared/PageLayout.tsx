import type { ReactNode } from "react";
import { memo } from "react";
import { useLocation } from "react-router";
import MetaTags, {
  type OgType,
  type TwitterLabelValue
} from "@/components/Common/MetaTags";
import {
  PAGE_LAYOUT_ROW_CLASS,
  pageFeedColumnClass
} from "@/components/Shared/layoutShell";
import MobileTopBar from "@/components/Shared/Navbar/MobileTopBar";
import cn from "@/helpers/cn";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import {
  normalizeCanonicalPath,
  type OgImageTag
} from "@/helpers/seo/buildPageMeta";
import { SURFACE_STICKY_CLASS } from "@/helpers/surfaceLayers";
import useClearHeyPrerenderWhenReady from "@/hooks/useClearHeyPrerenderWhenReady";
import PageSidebar from "./PageSidebar";
import Sidebar from "./Sidebar";

interface PageLayoutProps {
  hideAuthButtons?: boolean;
  hideMobileMenuTrigger?: boolean;
  hideSidebar?: boolean;
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogType?: OgType;
  ogImage?: string;
  ogImages?: string[];
  ogImageTags?: OgImageTag[];
  ogVideo?: string;
  ogVideoWidth?: number;
  ogVideoHeight?: number;
  twitterPlayer?: string;
  twitterPlayerWidth?: number;
  twitterPlayerHeight?: number;
  twitterCard?: "summary" | "summary_large_image";
  twitterLabels?: TwitterLabelValue[];
  articlePublishedTime?: string;
  articleModifiedTime?: string;
  articleTags?: string[];
  profileUsername?: string;
  oembedUrl?: string;
  rssUrl?: string;
  noIndex?: boolean;
  noFollow?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  children: ReactNode;
  hideSearch?: boolean;
  /** Page-specific cards at the top of the right rail. */
  sidebarCards?: ReactNode;
  zeroTopMargin?: boolean;
  compactSpacing?: boolean;
  /** Cold navigations only — keep-alive reveals should skip rise-in. */
  enableEnterAnimation?: boolean;
  /** Keep-alive layers under overlays should not fight the active route for head tags. */
  skipMetaTags?: boolean;
  /**
   * Clear SSR prerender after mount. Feed routes set false and clear when data
   * is ready so shimmer does not create a content gap.
   */
  clearSsrPrerender?: boolean;
}

const PageLayout = ({
  sidebarCards,
  title,
  children,
  description,
  canonicalPath,
  ogType,
  ogImage,
  ogImages,
  ogImageTags,
  ogVideo,
  ogVideoWidth,
  ogVideoHeight,
  twitterPlayer,
  twitterPlayerWidth,
  twitterPlayerHeight,
  twitterCard,
  twitterLabels,
  articlePublishedTime,
  articleModifiedTime,
  articleTags,
  profileUsername,
  oembedUrl,
  rssUrl,
  noIndex,
  noFollow,
  jsonLd,
  hideAuthButtons: _hideAuthButtons = false,
  hideSearch = false,
  hideMobileMenuTrigger = false,
  hideSidebar = false,
  zeroTopMargin = false,
  compactSpacing = false,
  enableEnterAnimation = true,
  skipMetaTags = false,
  clearSsrPrerender = true
}: PageLayoutProps) => {
  const { pathname } = useLocation();
  const resolvedCanonicalPath =
    canonicalPath ?? normalizeCanonicalPath(pathname);
  useClearHeyPrerenderWhenReady(clearSsrPrerender && !skipMetaTags);

  const overlayPort = resolveDetailOverlayPortContent(pathname);
  // Overlay shells already cover the feed — skip rise-in on the detail column.
  const resolvedEnableEnterAnimation =
    enableEnterAnimation && overlayPort == null;

  const feedColumn = (
    <div
      className={pageFeedColumnClass({
        compactSpacing,
        enableEnterAnimation: resolvedEnableEnterAnimation,
        // The phone's own bar starts at the very top; a margin above it left a
        // grey strip and moved the logo when switching pages.
        zeroTopMargin: zeroTopMargin || !hideMobileMenuTrigger
      })}
      // BootSplashRemover: there is a page to show.
      data-page-shell=""
    >
      {hideMobileMenuTrigger ? null : (
        <MobileTopBar
          className={cn(
            // No gap below it: the column's spacing left a grey strip here.
            "sticky top-0 z-sticky mb-0 border-b pb-2 md:backdrop-blur-md",
            SURFACE_STICKY_CLASS
          )}
        />
      )}
      {children}
    </div>
  );

  return (
    <>
      {skipMetaTags ? null : (
        <MetaTags
          articleModifiedTime={articleModifiedTime}
          articlePublishedTime={articlePublishedTime}
          articleTags={articleTags}
          canonicalPath={resolvedCanonicalPath}
          description={description}
          jsonLd={jsonLd}
          noFollow={noFollow}
          noIndex={noIndex}
          oembedUrl={oembedUrl}
          ogImage={ogImage}
          ogImages={ogImages}
          ogImageTags={ogImageTags}
          ogType={ogType}
          ogVideo={ogVideo}
          ogVideoHeight={ogVideoHeight}
          ogVideoWidth={ogVideoWidth}
          profileUsername={profileUsername}
          rssUrl={rssUrl}
          title={title}
          twitterCard={twitterCard}
          twitterLabels={twitterLabels}
          twitterPlayer={twitterPlayer}
          twitterPlayerHeight={twitterPlayerHeight}
          twitterPlayerWidth={twitterPlayerWidth}
        />
      )}
      {hideSidebar ? (
        feedColumn
      ) : (
        <div className={PAGE_LAYOUT_ROW_CLASS}>
          {feedColumn}
          {/* The sidebar carries one invitation card (see Sidebar), so the
              extra button row is gone: the same screen showed up to four
              prompts, and Home and Post suppressed this row entirely, which
              left them with no sidebar invitation at all. */}
          <PageSidebar
            authButtons={null}
            hideSearch={hideSearch}
            sidebar={<Sidebar pageCards={sidebarCards} />}
          />
        </div>
      )}
    </>
  );
};

export default memo(PageLayout);
