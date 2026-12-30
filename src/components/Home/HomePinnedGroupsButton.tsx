import { PlusIcon } from "@heroicons/react/24/outline";
import { memo, Suspense, useState } from "react";
import SoftErrorBoundary from "@/components/Common/SoftErrorBoundary";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { lazyWithRetry } from "@/helpers/lazyWithRetry";
import { useLocale } from "@/hooks/useLocale";

const loadModal = () => import("./HomePinnedGroupsModal");
const HomePinnedGroupsModal = lazyWithRetry(loadModal);

interface HomePinnedGroupsButtonProps {
  className?: string;
}

const HomePinnedGroupsButton = ({
  className = ""
}: HomePinnedGroupsButtonProps) => {
  const { t } = useLocale();
  const [showModal, setShowModal] = useState(false);

  // Stays mounted after the first open so the close animation can play.
  const [hasOpened, setHasOpened] = useState(false);

  const handleOpen = () => {
    setHasOpened(true);
    setShowModal(true);
  };

  return (
    <>
      <Tooltip
        className="flex size-full min-w-0 items-center justify-center"
        content={t("home.feed.addGroupFeed")}
        placement="bottom"
      >
        <button
          aria-haspopup="dialog"
          aria-label={t("home.feed.addGroupFeed")}
          className={cn(
            "flex size-full min-h-0 min-w-0 cursor-pointer items-center justify-center rounded-none text-text-tertiary outline-hidden transition-colors",
            "hover:bg-surface-hover hover:text-text-secondary focus-visible:bg-surface-hover",
            className
          )}
          onClick={handleOpen}
          onPointerEnter={() => void loadModal().catch(() => undefined)}
          type="button"
        >
          <PlusIcon aria-hidden className="size-icon-md" />
        </button>
      </Tooltip>
      {hasOpened ? (
        <SoftErrorBoundary>
          <Suspense fallback={null}>
            <HomePinnedGroupsModal
              onClose={() => setShowModal(false)}
              show={showModal}
            />
          </Suspense>
        </SoftErrorBoundary>
      ) : null}
    </>
  );
};

export default memo(HomePinnedGroupsButton);
