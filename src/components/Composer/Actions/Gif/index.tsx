import { GifIcon } from "@heroicons/react/24/outline";
import { useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName
} from "@/components/Composer/composerToolbarStyles";
import Skeleton from "@/components/Shared/Skeleton";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { MAX_IMAGE_UPLOAD } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  buildGiphyPickerQueryKey,
  fetchGiphyPickerGifs,
  GIPHY_QUERY_STALE_MS,
  type GiphyPickerPage,
  resolveGiphyLang
} from "@/helpers/giphy";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import type { IGif } from "@/types/giphy";

/** Picker body (grid, infinite query, search) loads on first open. */
const GifSelector = lazy(() => import("./GifSelector"));

interface GifProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
  setGifAttachment: (gif: IGif) => void;
}

const Gif = ({
  autoOpen = false,
  onAutoOpenHandled,
  setGifAttachment
}: GifProps) => {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const { attachments } = usePostAttachmentStore();
  const [showModal, setShowModal] = useState(false);
  const disable =
    attachments.some((attachment) => attachment.type !== "Image") ||
    attachments.length >= MAX_IMAGE_UPLOAD;

  const prefetchTrending = useCallback(() => {
    const lang = resolveGiphyLang(locale);

    void queryClient.prefetchInfiniteQuery({
      getNextPageParam: (lastPage: GiphyPickerPage) => lastPage.nextOffset,
      initialPageParam: 0,
      queryFn: ({ pageParam }: { pageParam: number }) =>
        fetchGiphyPickerGifs({
          lang,
          offset: pageParam,
          query: "",
          source: "trending"
        }),
      queryKey: buildGiphyPickerQueryKey("trending", "", lang),
      staleTime: GIPHY_QUERY_STALE_MS
    });
  }, [locale, queryClient]);

  useEffect(() => {
    if (!autoOpen || disable) {
      return;
    }

    onAutoOpenHandled?.();
    prefetchTrending();
    setShowModal(true);
  }, [autoOpen, disable, onAutoOpenHandled, prefetchTrending]);

  const handleOpen = () => {
    prefetchTrending();
    setShowModal((previous) => !previous);
  };

  return (
    <>
      <Tooltip content={t("home.composer.gif")} placement="top" withDelay>
        <button
          aria-expanded={showModal}
          aria-haspopup="dialog"
          aria-label={t("home.composer.gif")}
          className={cn(
            composerToolbarActionClassName,
            showModal && composerToolbarActionActiveClassName
          )}
          disabled={disable}
          onClick={() => {
            hapticSelection();
            umami.track("open_gif_picker");
            handleOpen();
          }}
          onFocus={prefetchTrending}
          onPointerEnter={prefetchTrending}
          type="button"
        >
          <GifIcon className="size-icon-lg" />
        </button>
      </Tooltip>
      <Modal
        onClose={() => setShowModal(false)}
        show={showModal}
        size="md"
        title={t("home.composer.gifSelect")}
      >
        <Suspense
          fallback={
            <div aria-busy="true" className="space-y-3 p-4">
              <Skeleton className="h-10 w-full rounded-control" />
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton
                    className="aspect-[4/3] w-full rounded-control"
                    key={`gif-skeleton-${index}`}
                  />
                ))}
              </div>
            </div>
          }
        >
          <GifSelector
            setGifAttachment={setGifAttachment}
            setShowModal={setShowModal}
          />
        </Suspense>
      </Modal>
    </>
  );
};

export default Gif;
