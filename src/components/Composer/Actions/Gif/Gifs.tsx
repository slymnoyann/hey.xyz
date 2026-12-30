import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect
} from "react";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import {
  buildGiphyPickerQueryKey,
  fetchGiphyPickerGifs,
  GIF_PICKER_GRID_CLASS,
  GIPHY_QUERY_STALE_MS,
  type GiphyPickerPage,
  type GiphyPickerSource,
  getGifPreviewUrl
} from "@/helpers/giphy";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { IGif } from "@/types/giphy";

interface GifsProps {
  lang: string;
  query: string;
  scrollRootRef: RefObject<HTMLDivElement | null>;
  setGifAttachment: (gif: IGif) => void;
  setSearchText: Dispatch<SetStateAction<string>>;
  setShowModal: Dispatch<SetStateAction<boolean>>;
  source: GiphyPickerSource;
}

const Gifs = ({
  lang,
  query,
  scrollRootRef,
  setGifAttachment,
  setSearchText,
  setShowModal,
  source
}: GifsProps) => {
  const { t } = useLocale();

  const handleSelectGif = (item: IGif) => {
    hapticSelection();
    setGifAttachment(item);
    setSearchText("");
    setShowModal(false);
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isError,
    isFetching,
    isFetchingNextPage,
    isPlaceholderData,
    refetch
  } = useInfiniteQuery({
    getNextPageParam: (lastPage: GiphyPickerPage) => lastPage.nextOffset,
    initialPageParam: 0,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }: { pageParam: number }) =>
      fetchGiphyPickerGifs({
        lang,
        offset: pageParam,
        query,
        source
      }),
    queryKey: buildGiphyPickerQueryKey(source, query, lang),
    staleTime: GIPHY_QUERY_STALE_MS
  });

  const gifs = data?.pages.flatMap((page) => page.gifs) ?? [];

  useEffect(() => {
    if (
      isPlaceholderData ||
      isFetching ||
      isFetchingNextPage ||
      !hasNextPage ||
      gifs.length >= 9
    ) {
      return;
    }

    void fetchNextPage();
  }, [
    fetchNextPage,
    gifs.length,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isPlaceholderData
  ]);

  if (isError && !gifs.length) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-text-secondary leading-snug">
          {t("home.composer.gifError")}
        </p>
        <button
          className="inline-flex min-h-11 items-center rounded-full px-4 font-medium text-brand-text text-sm transition-colors duration-150 ease-standard hover:bg-brand-500/10"
          onClick={() => {
            void refetch();
          }}
          type="button"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (
    !gifs.length &&
    !isError &&
    (isFetching || isFetchingNextPage || hasNextPage)
  ) {
    return (
      <div className={GIF_PICKER_GRID_CLASS}>
        {Array.from({ length: 9 }, (_, key) => (
          <Skeleton className="aspect-video w-full rounded-control" key={key} />
        ))}
      </div>
    );
  }

  if (!gifs.length) {
    return (
      <p className="flex min-h-44 items-center justify-center px-4 text-center text-sm text-text-secondary leading-snug">
        {t("home.composer.gifEmpty")}
      </p>
    );
  }

  return (
    <>
      <div className={GIF_PICKER_GRID_CLASS}>
        {gifs.map((gif, index) => {
          const label = gif.title || gif.slug || t("home.composer.gif");
          const isPriority = index < 6;

          return (
            <button
              aria-label={label}
              className={cn(
                cn("aspect-video w-full overflow-hidden", SURFACE_WELL_CLASS),
                "min-h-11 outline-none transition duration-150 ease-standard",
                "hover:opacity-95 active:scale-[0.98] motion-reduce:active:scale-100",
                "focus-visible:bg-surface-hover"
              )}
              key={`${gif.id}-${index}`}
              onClick={() => handleSelectGif(gif)}
              type="button"
            >
              <img
                alt=""
                className="h-full w-full object-contain object-center"
                decoding="async"
                draggable={false}
                fetchPriority={isPriority ? "high" : undefined}
                loading={isPriority ? "eager" : "lazy"}
                sizes="(max-width: 639px) 33vw, 180px"
                src={getGifPreviewUrl(gif)}
              />
            </button>
          );
        })}
      </div>
      {isFetchingNextPage ? (
        <div className={cn(GIF_PICKER_GRID_CLASS, "mt-1")}>
          {Array.from({ length: 3 }, (_, key) => (
            <Skeleton
              className="aspect-video w-full rounded-control"
              key={key}
            />
          ))}
        </div>
      ) : null}
      <ListLoadMoreFooter
        disabled={isPlaceholderData || (isFetching && !isFetchingNextPage)}
        hasMore={Boolean(hasNextPage) && !isPlaceholderData}
        isLoading={isFetchingNextPage}
        onLoadMore={() => {
          void fetchNextPage();
        }}
        scrollRootRef={scrollRootRef}
      />
    </>
  );
};

export default Gifs;
