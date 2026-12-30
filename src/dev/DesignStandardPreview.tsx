import {
  ArrowUpOnSquareIcon,
  BookmarkIcon,
  ChatBubbleLeftIcon
} from "@heroicons/react/24/outline";
import { useState } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipCircleClassName,
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  getPostActionDiscClassName,
  getPostActionToneClassName,
  type PostActionAccent,
  postActionButtonClassName,
  postActionClusterClassName,
  postActionGlyphFrameClassName,
  postActionIconClassName,
  postActionsFeedChipItemClassName,
  postActionsFeedChipLayoutClassName,
  postActionsFeedChipLeadingGroupClassName,
  postActionsFeedChipTrailingGroupClassName,
  postActionsFeedChipTrailingItemClassName,
  postActionsReelsItemClassName,
  postActionsReelsLayoutClassName,
  postActionsReelsLeadingGroupClassName,
  postActionsReelsTrailingGroupClassName,
  postActionsReelsTrailingItemClassName,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { ViewsIcon } from "@/components/Shared/Icons/ViewsIcon";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import Checkbox from "@/components/Shared/UI/Checkbox";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Input from "@/components/Shared/UI/Input";
import TextArea from "@/components/Shared/UI/TextArea";
import Toggle from "@/components/Shared/UI/Toggle";
import { Caption } from "@/components/Shared/UI/Typography";
import WarningMessage from "@/components/Shared/UI/WarningMessage";
import cn from "@/helpers/cn";
import {
  SCRIM_FAINT_CLASS,
  SCRIM_MEDIA_CLASS,
  SCRIM_ON_MEDIA_CLASS,
  SCRIM_ON_MEDIA_SUBTLE_CLASS,
  SCRIM_STRONG_CLASS
} from "@/helpers/designSystem";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";

const noop = () => undefined;

/**
 * Reels keeps a larger mark than the feed, so the gallery has to ask the same
 * resolver the real chips use instead of pinning the feed size.
 */
const reelsIconClassName = resolvePostActionIconClassName("reels", false);

const PreviewAction = ({
  accent,
  children,
  count,
  isActive = false,
  label,
  showInlineCount = true
}: {
  accent: PostActionAccent;
  children: React.ReactNode;
  count?: number;
  isActive?: boolean;
  label: string;
  showInlineCount?: boolean;
}) => (
  <PostActionControl
    className={getPostActionToneClassName(accent, isActive)}
    count={count}
    showInlineCount={showInlineCount}
  >
    {(countNode) =>
      showInlineCount ? (
        <button
          aria-label={label}
          aria-pressed={isActive}
          className={postActionClusterClassName}
          type="button"
        >
          <span
            className={cn(
              getPostActionDiscClassName(accent),
              postActionGlyphFrameClassName
            )}
          >
            {children}
          </span>
          {countNode}
        </button>
      ) : (
        <button
          aria-label={label}
          aria-pressed={isActive}
          className={cn(
            getPostActionDiscClassName(accent),
            postActionButtonClassName
          )}
          type="button"
        >
          {children}
        </button>
      )
    }
  </PostActionControl>
);

/**
 * A motion recipe, shown at rest.
 *
 * The sample is rendered *without* the animation class until the reader asks
 * for it: an always-running animation inside the gallery would make the visual
 * snapshot depend on when the screenshot was taken, and the resting state is
 * what a snapshot should capture anyway.
 */
const MotionSample = ({
  duration,
  label,
  recipe
}: {
  duration: string;
  label: string;
  recipe: string;
}) => {
  const [runId, setRunId] = useState(0);

  return (
    <div className="space-y-2">
      <div className="flex h-20 items-center justify-center overflow-hidden rounded-control bg-surface-inset">
        <div
          className={cn(
            "size-8 rounded-avatar bg-brand-500",
            runId > 0 && recipe
          )}
          key={runId}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-secondary text-xs">
          {label} · {duration}
        </span>
        <button
          aria-label={`Play ${label}`}
          className="min-h-9 rounded-control px-2 font-medium text-brand-text text-xs transition-colors duration-150 ease-standard hover:bg-surface-hover"
          onClick={() => setRunId((value) => value + 1)}
          type="button"
        >
          Play
        </button>
      </div>
    </div>
  );
};

const ReelsAction = ({
  children,
  count,
  isActive = false,
  label
}: {
  children: React.ReactNode;
  count?: number;
  isActive?: boolean;
  label: string;
}) => (
  <PostActionControl chrome="reels" count={count}>
    {(countNode) => (
      <button
        aria-label={label}
        aria-pressed={isActive}
        className={cn(
          count
            ? getPostActionChipPillClassName("reels")
            : getPostActionChipCircleClassName("reels"),
          getPostActionChromeToneClassName("reels", "like", isActive)
        )}
        type="button"
      >
        <span className={getPostActionChipGlyphFrameClassName("reels", "like")}>
          {children}
        </span>
        {countNode}
      </button>
    )}
  </PostActionControl>
);

const Section = ({
  children,
  title
}: {
  children: React.ReactNode;
  title: string;
}) => (
  <Card variant="panel">
    <div className="space-y-3 px-5 py-4">
      <div className="font-semibold text-text-secondary text-xs uppercase tracking-wide">
        {title}
      </div>
      {children}
    </div>
  </Card>
);

/**
 * Static gallery of the primitives that carry the interaction standard.
 * Rendered only in dev and snapshotted by e2e/designStandard.visual.spec.ts,
 * so nothing here may animate or fetch.
 */
const DesignStandardPreview = () => {
  return (
    <div
      className={cn("min-h-dvh p-4", SURFACE_CANVAS_CLASS)}
      data-design-preview
    >
      <div className="mx-auto max-w-2xl space-y-4">
        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button>Medium</Button>
            <Button size="lg">Large</Button>
            <Button outline>Outline</Button>
            <Button disabled>Disabled</Button>
            <Button disabled outline>
              Disabled outline
            </Button>
          </div>
        </Section>

        <Section title="Fields">
          <div className="space-y-3">
            <Input label="Default" placeholder="Placeholder" />
            <Input
              errorMessage="This is what a field error looks like."
              label="Error"
              placeholder="Placeholder"
            />
            <Input disabled label="Disabled" placeholder="Placeholder" />
            <TextArea placeholder="Notes" rows={2} />
            <TextArea
              errorMessage="Notes with error"
              placeholder="Notes with error"
              rows={2}
            />
          </div>
        </Section>

        <Section title="Controls">
          <div className="flex flex-wrap items-center gap-5">
            <Toggle ariaLabel="Toggle off" on={false} setOn={noop} />
            <Toggle ariaLabel="Toggle on" on setOn={noop} />
            <Toggle ariaLabel="Toggle disabled" disabled on setOn={noop} />
            <Checkbox label="Checkbox" name="preview-checkbox" />
          </div>
        </Section>

        <Section title="Post actions">
          <div
            className={cn(
              postActionsFeedChipLayoutClassName,
              "w-full max-w-md"
            )}
            data-action-preview
          >
            {" "}
            <span className={postActionsFeedChipLeadingGroupClassName}>
              <span className={postActionsFeedChipItemClassName}>
                <PreviewAction accent="like" count={12} label="Comment">
                  <ChatBubbleLeftIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
              <span className={postActionsFeedChipItemClassName}>
                <PreviewAction accent="like" count={3} label="Repost">
                  <RepostIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
              <span className={postActionsFeedChipItemClassName}>
                <PreviewAction accent="like" count={128} isActive label="Liked">
                  <LikeIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
              <span className={postActionsFeedChipItemClassName}>
                <PreviewAction accent="like" count={2} label="Views">
                  <ViewsIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
            </span>
            <span className={postActionsFeedChipTrailingGroupClassName}>
              <span className={postActionsFeedChipTrailingItemClassName}>
                <PreviewAction
                  accent="neutral"
                  label="Bookmark"
                  showInlineCount={false}
                >
                  <BookmarkIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
              <span className={postActionsFeedChipTrailingItemClassName}>
                <PreviewAction
                  accent="neutral"
                  label="Share"
                  showInlineCount={false}
                >
                  <ArrowUpOnSquareIcon className={postActionIconClassName} />
                </PreviewAction>
              </span>
            </span>
          </div>
        </Section>

        <Section title="Reels actions">
          <div
            className={cn(
              "rounded-card bg-gradient-to-t from-black via-black/75 to-transparent px-4 py-4",
              "dark"
            )}
            data-reels-action-preview
          >
            <span className={postActionsReelsLayoutClassName}>
              <span className={postActionsReelsLeadingGroupClassName}>
                <span className={postActionsReelsItemClassName}>
                  <ReelsAction label="Comment">
                    <ChatBubbleLeftIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
                <span className={postActionsReelsItemClassName}>
                  <ReelsAction label="Repost">
                    <RepostIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
                <span className={postActionsReelsItemClassName}>
                  <ReelsAction count={1} isActive label="Liked">
                    <LikeIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
                <span className={postActionsReelsItemClassName}>
                  <ReelsAction count={7} label="Views">
                    <ViewsIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
              </span>
              <span className={postActionsReelsTrailingGroupClassName}>
                <span className={postActionsReelsTrailingItemClassName}>
                  <ReelsAction label="Bookmark">
                    <BookmarkIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
                <span className={postActionsReelsTrailingItemClassName}>
                  <ReelsAction label="Share">
                    <ArrowUpOnSquareIcon className={reelsIconClassName} />
                  </ReelsAction>
                </span>
              </span>
            </span>
          </div>
          <Caption className="mt-2">
            One chip geometry: 36px tall, one corner, one inset hairline. A
            counted action grows into a pill by exactly the width of its
            numeral; a zero count renders nothing, so no chip reserves an empty
            slot. Six chips share one row with equal gaps — no fixed grid, no
            negative overlap.
          </Caption>
        </Section>

        <Section title="State messages">
          <div className="space-y-3">
            <ErrorMessage
              error={{ message: "Failed to fetch" }}
              title="Couldn't load posts"
            />
            <WarningMessage
              message="Double-check this value."
              title="Warning"
            />
          </div>
        </Section>

        <Section title="Radius scale">
          <div className="flex flex-wrap items-end gap-3 text-text-secondary text-xs">
            <div className="space-y-1 text-center">
              <div className="flex size-16 items-center justify-center rounded-control bg-surface-inset">
                control
              </div>
              <div>14px</div>
            </div>
            <div className="space-y-1 text-center">
              <div className="flex size-16 items-center justify-center rounded-card bg-surface-inset">
                card
              </div>
              <div>18px</div>
            </div>
            <div className="space-y-1 text-center">
              <div className="flex size-16 items-center justify-center rounded-panel bg-surface-inset">
                panel
              </div>
              <div>22px</div>
            </div>
            <div className="space-y-1 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-surface-inset">
                full
              </div>
              <div>avatar · badge</div>
            </div>
          </div>
          <Caption className="mt-2">
            Corners are named by role: control 14px for buttons, fields, rows
            and wells; card 18px for media frames and quotes; panel 22px for
            cards, modals and sheets. The old size ladder is rejected.
          </Caption>
        </Section>

        <Section title="Card roles">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Card className="px-4 py-3" variant="panel">
                <div className="font-semibold text-sm text-text-primary">
                  variant="panel"
                </div>
                <div className="text-text-secondary text-xs">
                  framed surface: border, no shadow
                </div>
              </Card>
            </div>
            <div className="space-y-1 overflow-hidden">
              <Card className="px-4 py-3" variant="row">
                <div className="font-semibold text-sm text-text-primary">
                  variant="row"
                </div>
                <div className="text-text-secondary text-xs">
                  feed row: rules on mobile, flush from md
                </div>
              </Card>
            </div>
          </div>
          <Caption className="mt-2">
            A card is framed by a border or lifted by a shadow, never both.
            Elevation belongs to modals, dropdowns, toasts and sticky chrome.
          </Caption>
        </Section>

        <Section title="State text">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-medium text-brand-text">text-brand-text</span>
            <span className="font-medium text-danger-text">
              text-danger-text
            </span>
            <span className="font-medium text-success-text">
              text-success-text
            </span>
            <span className="font-medium text-warning-text">
              text-warning-text
            </span>
          </div>
          <Caption className="mt-2">
            One token per state; it resolves to the brighter tone in dark mode,
            so no call site writes a dark: pair.
          </Caption>
        </Section>

        <Section title="Scrim scale">
          <div className="flex flex-wrap items-start gap-3 text-xs">
            {[
              [SCRIM_FAINT_CLASS, "faint 25"],
              [SCRIM_MEDIA_CLASS, "media 50"],
              [SCRIM_STRONG_CLASS, "strong 70"],
              [SCRIM_ON_MEDIA_CLASS, "on-media 20"],
              [SCRIM_ON_MEDIA_SUBTLE_CLASS, "on-media 10"]
            ].map(([veilClass, label]) => (
              <div className="space-y-1" key={label}>
                <div
                  className={cn(
                    "size-20 rounded-control ring-1 ring-border-default",
                    veilClass
                  )}
                />
                <div className="text-text-secondary text-xs">{label}</div>
              </div>
            ))}
          </div>
          <Caption className="mt-2">
            Five veils total. A hand-picked 55 next to a 50 is the drift this
            scale removes.
          </Caption>
        </Section>

        <Section title="Motion">
          <div className="grid gap-4 sm:grid-cols-2">
            <MotionSample
              duration="200ms"
              label="Route enter"
              recipe="motion-route-enter"
            />
            <MotionSample
              duration="200ms"
              label="Overlay"
              recipe="motion-overlay"
            />
            <MotionSample
              duration="300ms"
              label="Sheet"
              recipe="motion-sheet"
            />
            <MotionSample
              duration="200ms"
              label="Dropdown"
              recipe="motion-dropdown"
            />
          </div>
          <Caption className="mt-2">
            One easing, four durations: 75 / 150 / 200 / 300. Nothing enters for
            longer than 300ms and nothing travels more than 8px. A navigation
            has exactly one owner — a view transition when the browser has it,
            the route rise otherwise, neither on a keep-alive reveal.
          </Caption>
          <Caption className="mt-2">
            Play buttons are deliberately manual: a gallery that animates on its
            own makes visual snapshots non-deterministic.
          </Caption>
        </Section>

        <Section title="Z ladder">
          <Caption>
            base 0 · raised 1 · tab 2 · inline 5 · sticky-pill 7 · local 10 ·
            sticky 20 · anchored 25 · chrome 30 · rail 40 · menu 50 · overlay 60
            · overlay-raised 61 · menu-overlay 70 · modal 80 · menu-modal 90 ·
            toast 100 · alert 110 · top 200
          </Caption>
          <Caption className="mt-2">
            Pick the semantic layer. A numeric or arbitrary z value fails
            check:design.
          </Caption>
        </Section>
      </div>
    </div>
  );
};

export default DesignStandardPreview;
