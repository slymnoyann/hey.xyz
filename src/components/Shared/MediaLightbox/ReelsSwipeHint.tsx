import { ChevronUpIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { useLocale } from "@/hooks/useLocale";

const ReelsSwipeHint = () => {
  const { t } = useLocale();

  return (
    <output
      aria-live="polite"
      className="flex flex-col items-center gap-2 rounded-control bg-black/50 px-4 py-3 text-white shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-md"
    >
      <ChevronUpIcon
        aria-hidden
        className="size-icon-2xl stroke-[2.25] motion-safe:animate-reels-swipe-hint motion-reduce:animate-none"
      />
      <p className="max-w-[14rem] text-center font-semibold text-base text-white/95 leading-snug">
        {t("common.reels.swipeUpHint")}
      </p>
    </output>
  );
};

export default memo(ReelsSwipeHint);
