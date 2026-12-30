import { Menu, MenuButton } from "@headlessui/react";
import {
  type Dispatch,
  lazy,
  type ReactNode,
  type SetStateAction,
  Suspense,
  useRef
} from "react";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import type { PostActionChrome } from "@/components/Post/Actions/postActionStyles";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import { hapticPress } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useAutoOpenMenu } from "@/hooks/useAutoOpenMenu";
import type { LazyMenuProps } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import Quote from "./Quote";

const Repost = lazy(() => optionalImport(() => import("./Repost")));
const UndoRepost = lazy(() => optionalImport(() => import("./UndoRepost")));

export interface RepostMenuProps extends LazyMenuProps {
  buttonClassName: string;
  canQuote: boolean;
  canRepost: boolean;
  children: ReactNode;
  chrome: PostActionChrome;
  hasReposted: boolean;
  isSubmitting: boolean;
  post: AnyPostFragment;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
  targetPost: PostFragment;
  wrapperClassName: string;
}

const RepostMenu = ({
  autoOpen = false,
  buttonClassName,
  canQuote,
  canRepost,
  children,
  chrome,
  hasReposted,
  isSubmitting,
  post,
  setIsSubmitting,
  targetPost,
  wrapperClassName
}: RepostMenuProps) => {
  const { t } = useLocale();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useAutoOpenMenu(buttonRef, autoOpen);

  return (
    <Menu as="div" className={wrapperClassName}>
      {({ close, open }) => (
        <>
          <MenuButton
            aria-label={t("post.actions.repost")}
            className={buttonClassName}
            onClick={(e) => {
              stopEventPropagation(e);
              hapticPress();
              umami.track("open_share_menu");
            }}
            ref={buttonRef}
          >
            {children}
          </MenuButton>
          <OverflowMenuItems
            anchor="bottom start"
            close={close}
            dropdownClassName={cn(
              "z-menu mt-2 w-max min-w-44 origin-top-left focus:outline-hidden",
              SURFACE_FLOAT_DROPDOWN_CLASS,
              chrome === "reels" && "dark z-menu-overlay text-text-primary"
            )}
            open={open}
            origin="top-left"
            sheetClassName={
              chrome === "reels" ? "dark text-text-primary" : undefined
            }
            staticItems={false}
          >
            {open ? (
              <Suspense fallback={null}>
                <Web3Gate
                  fallback={
                    <div className="flex justify-center p-3">
                      <Spinner size="xs" />
                    </div>
                  }
                >
                  {canRepost ? (
                    <Repost
                      isSubmitting={isSubmitting}
                      post={targetPost}
                      setIsSubmitting={setIsSubmitting}
                    />
                  ) : null}
                  {canQuote ? <Quote post={targetPost} /> : null}
                  {hasReposted && targetPost.id !== post.id ? (
                    <UndoRepost
                      isSubmitting={isSubmitting}
                      post={post}
                      setIsSubmitting={setIsSubmitting}
                    />
                  ) : null}
                </Web3Gate>
              </Suspense>
            ) : null}
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default RepostMenu;
