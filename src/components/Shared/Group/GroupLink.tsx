import { useApolloClient } from "@apollo/client";
import {
  type ComponentProps,
  createContext,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState
} from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router";
import { afterNextPaint } from "@/helpers/afterNextPaint";
import cn from "@/helpers/cn";
import {
  type GroupNavigationTarget,
  prepareGroupFeedViewTransition,
  releaseGroupFeedViewTransition
} from "@/helpers/navigation/groupFeedViewTransition";
import { shouldUseSharedElementMorph } from "@/helpers/navigation/sharedElementMorph";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import { warmGroupNavigationIntent } from "@/helpers/warmNavigationIntent";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import useGroupPath from "@/hooks/useGroupPath";
import { groupLinkStore } from "@/store/non-persisted/navigation/useGroupLinkStore";

interface GroupLinkProps extends Omit<ComponentProps<typeof Link>, "to"> {
  address: string;
  children: ReactNode;
  group?: GroupNavigationTarget | null;
}

const GroupViewTransitionSourceContext = createContext(false);

export const useGroupLinkViewTransitionSource = (): boolean =>
  useContext(GroupViewTransitionSourceContext);

const hasNavigationModifier = (event: {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}): boolean =>
  Boolean(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const GroupLink = ({
  address,
  children,
  group = null,
  onClick,
  onPointerDown,
  className,
  ...props
}: GroupLinkProps) => {
  const apolloClient = useApolloClient();
  const navigate = useNavigate();
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();
  const href = useGroupPath(address);
  const [isViewTransitionSource, setIsViewTransitionSource] = useState(false);

  const prefetchGroupTarget = useCallback(() => {
    warmGroupNavigationIntent(apolloClient, address, group);
  }, [address, apolloClient, group]);

  const {
    handlePointerDown: handleHoverPrefetchPointerDown,
    handlePointerEnter,
    handlePointerLeave
  } = useDeferredHoverPrefetch(prefetchGroupTarget);

  useEffect(() => {
    if (!isViewTransitionSource) {
      return;
    }

    return groupLinkStore.subscribe((state) => {
      if (state.viewTransitionGroupAddress === null) {
        setIsViewTransitionSource(false);
      }
    });
  }, [isViewTransitionSource]);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLAnchorElement>) => {
      onPointerDown?.(event);

      if (event.defaultPrevented) {
        return;
      }

      if (event.button === 0 && !hasNavigationModifier(event)) {
        handleHoverPrefetchPointerDown(event);
      }
    },
    [handleHoverPrefetchPointerDown, onPointerDown]
  );

  const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.stopPropagation();
    afterNextPaint(prefetchGroupTarget);

    if (hasNavigationModifier(event) || event.button !== 0) {
      onClick?.(event);
      return;
    }

    event.preventDefault();
    if (shouldUseSharedElementMorph()) {
      flushSync(() => {
        setIsViewTransitionSource(true);
      });
      prepareGroupFeedViewTransition(address);
    }
    captureHomeFeedBeforeNavigate(href);
    safeStartViewTransition(() => {
      navigate(href);
    });
    releaseGroupFeedViewTransition(address);
    onClick?.(event);
  };

  return (
    <GroupViewTransitionSourceContext.Provider value={isViewTransitionSource}>
      <Link
        className={cn(className)}
        to={href}
        {...props}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {children}
      </Link>
    </GroupViewTransitionSourceContext.Provider>
  );
};

export default GroupLink;
