import {
  ArrowTrendingUpIcon,
  ChatBubbleBottomCenterTextIcon,
  ChatBubbleLeftIcon,
  PencilSquareIcon
} from "@heroicons/react/24/outline";
import { CheckIcon } from "@heroicons/react/24/solid";
import { type ComponentType, memo } from "react";
import { Link } from "react-router";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import cn from "@/helpers/cn";
import type {
  DailyHpTask,
  DailyHpTaskActionType
} from "@/helpers/supabase/dailyHpClaim";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

type TaskLabelKey =
  | "sidebar.dailyHpClaim.tasks.post"
  | "sidebar.dailyHpClaim.tasks.comment"
  | "sidebar.dailyHpClaim.tasks.repost"
  | "sidebar.dailyHpClaim.tasks.quote"
  | "sidebar.dailyHpClaim.tasks.stockTrade";

const TASK_META: Record<
  DailyHpTaskActionType,
  {
    href?: string;
    // Every icon here hides itself from assistive tech by default.
    Icon: ComponentType<{ className?: string }>;
    labelKey: TaskLabelKey;
    linkLabel?: string;
  }
> = {
  0: { Icon: PencilSquareIcon, labelKey: "sidebar.dailyHpClaim.tasks.post" },
  1: {
    Icon: ChatBubbleLeftIcon,
    labelKey: "sidebar.dailyHpClaim.tasks.comment"
  },
  2: { Icon: RepostIcon, labelKey: "sidebar.dailyHpClaim.tasks.repost" },
  3: {
    Icon: ChatBubbleBottomCenterTextIcon,
    labelKey: "sidebar.dailyHpClaim.tasks.quote"
  },
  4: {
    href: "/stock",
    Icon: ArrowTrendingUpIcon,
    labelKey: "sidebar.dailyHpClaim.tasks.stockTrade",
    linkLabel: "hey.xyz/stock"
  }
};

interface DailyHpTaskListProps {
  onCompose?: () => void;
  onTaskNavigate?: () => void;
  perTaskHp: number;
  tasks: DailyHpTask[];
  /** `compact` is the sidebar's two-column chips; `list` is the modal's rows. */
  variant?: "compact" | "list";
}

const DailyHpTaskList = ({
  onCompose,
  onTaskNavigate,
  perTaskHp,
  tasks,
  variant = "compact"
}: DailyHpTaskListProps) => {
  const { t } = useLocale();
  const isCompact = variant === "compact";
  const reward = formatTranslation(t("sidebar.dailyHpClaim.tasks.reward"), {
    hp: perTaskHp
  });

  const describe = (task: DailyHpTask): string =>
    task.claimed
      ? t("sidebar.dailyHpClaim.tasks.claimed")
      : task.done
        ? t("sidebar.dailyHpClaim.tasks.ready")
        : t("sidebar.dailyHpClaim.tasks.todo");

  // The rail is narrow and short: a two-column grid of chips, no icons, so the
  // label and the full "+N HP" both fit without growing the card. An odd last
  // chip spans both columns instead of leaving a hole beside it.
  if (isCompact) {
    return (
      <ul
        aria-label={t("sidebar.dailyHpClaim.tasks.aria")}
        className="grid grid-cols-2 gap-1.5"
      >
        {tasks.map((task, index) => {
          const label = t(TASK_META[task.actionType].labelKey);
          const isReady = task.done && !task.claimed;
          const spansRow = tasks.length % 2 === 1 && index === tasks.length - 1;

          return (
            <li
              aria-label={`${label}: ${describe(task)}, ${reward}`}
              className={cn(
                "flex min-w-0 items-center gap-1 rounded-well px-2 py-1 transition-colors duration-150 ease-standard",
                spansRow && "col-span-2",
                task.claimed
                  ? "bg-surface-inset/50 text-text-tertiary"
                  : isReady
                    ? "bg-surface-selected text-text-primary ring-1 ring-brand-500/70"
                    : "bg-surface-inset/60 text-text-secondary"
              )}
              key={task.actionType}
            >
              <span className="min-w-0 flex-1 truncate font-medium text-xs">
                {label}
              </span>
              {/* A paid task swaps its reward for a check, so the label keeps
                  its width in every language ("Comment" no longer clips). */}
              {task.claimed ? (
                <CheckIcon
                  aria-hidden
                  className="size-icon-sm shrink-0 text-brand-500"
                />
              ) : (
                <span
                  aria-hidden
                  className="shrink-0 whitespace-nowrap font-semibold text-brand-text text-xs tabular-nums"
                >
                  {reward}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul aria-label={t("sidebar.dailyHpClaim.tasks.aria")} className="space-y-1">
      {tasks.map((task) => {
        const { href, Icon, labelKey, linkLabel } = TASK_META[task.actionType];
        const label = t(labelKey);
        const isReady = task.done && !task.claimed;
        const stateLabel = describe(task);

        return (
          <li
            aria-label={`${label}: ${stateLabel}, ${reward}`}
            className={cn(
              "flex min-w-0 items-center gap-2.5 rounded-control px-2 transition-colors duration-150 ease-standard",
              "py-1.5",
              isReady ? "bg-surface-selected" : "bg-surface-inset/60"
            )}
            key={task.actionType}
          >
            <span
              aria-hidden
              className={cn(
                "flex shrink-0 items-center justify-center rounded-full",
                "size-7",
                task.claimed
                  ? "bg-brand-500 text-white"
                  : isReady
                    ? "bg-brand-500/15 text-brand-text"
                    : "bg-surface-chrome text-text-secondary"
              )}
            >
              {task.claimed ? (
                <CheckIcon className="size-icon-sm" />
              ) : (
                <Icon className="size-icon-sm" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span
                  className={cn(
                    "truncate font-medium text-sm",
                    task.claimed ? "text-text-secondary" : "text-text-primary"
                  )}
                >
                  {label}
                </span>
                {href && linkLabel ? (
                  <Link
                    className="shrink-0 font-medium text-brand-text text-xs underline-offset-2 hover:underline"
                    onClick={onTaskNavigate}
                    to={href}
                  >
                    {linkLabel}
                  </Link>
                ) : task.actionType === 0 &&
                  !task.done &&
                  !task.claimed &&
                  onCompose ? (
                  <button
                    className="shrink-0 cursor-pointer font-medium text-brand-text text-xs underline-offset-2 hover:underline"
                    onClick={onCompose}
                    type="button"
                  >
                    {t("sidebar.dailyHpClaim.card.composeButton")}
                  </button>
                ) : null}
              </span>
              <span className="block truncate text-text-secondary text-xs">
                {stateLabel}
              </span>
            </span>
            <span
              aria-hidden
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-semibold text-xs tabular-nums",
                task.claimed
                  ? "bg-surface-chrome text-text-secondary"
                  : isReady
                    ? "bg-brand-500 text-white"
                    : "bg-surface-chrome text-brand-text"
              )}
            >
              {reward}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export default memo(DailyHpTaskList);
