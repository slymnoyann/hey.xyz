import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface MediaErrorFallbackProps {
  className?: string;
}

const MediaErrorFallback = ({ className = "" }: MediaErrorFallbackProps) => {
  const { t } = useLocale();

  return (
    <output
      aria-live="polite"
      className={cn(
        "flex h-full min-h-0 w-full flex-col items-center justify-center gap-2 bg-surface-inset px-4 py-6 text-center",
        className
      )}
    >
      <ExclamationTriangleIcon
        aria-hidden
        className="size-icon-xl text-text-secondary"
      />
      <p className="text-sm text-text-secondary">
        {t("post.media.loadFailed")}
      </p>
    </output>
  );
};

export default MediaErrorFallback;
