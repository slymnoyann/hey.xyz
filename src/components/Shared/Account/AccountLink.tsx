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
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import {
  prepareAccountFeedViewTransition,
  releaseAccountFeedViewTransition
} from "@/helpers/navigation/accountFeedViewTransition";
import { shouldUseSharedElementMorph } from "@/helpers/navigation/sharedElementMorph";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import {
  prefetchAccountNavigationIntent,
  warmAccountNavigationIntent
} from "@/helpers/warmNavigationIntent";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import { accountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import type { AccountLike } from "@/types/lensFragments";

interface AccountLinkProps extends Omit<ComponentProps<typeof Link>, "to"> {
  account: AccountLike;
  children: ReactNode;
}

const AccountViewTransitionSourceContext = createContext(false);

export const useAccountLinkViewTransitionSource = (): boolean =>
  useContext(AccountViewTransitionSourceContext);

const hasNavigationModifier = (event: {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}): boolean =>
  Boolean(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const AccountLink = ({
  account,
  children,
  onClick,
  onPointerDown,
  className,
  ...props
}: AccountLinkProps) => {
  const apolloClient = useApolloClient();
  const navigate = useNavigate();
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();
  const { link } = getAccount(account);
  const [isViewTransitionSource, setIsViewTransitionSource] = useState(false);

  const prefetchAccountTarget = useCallback(() => {
    prefetchAccountNavigationIntent(apolloClient, account);
  }, [account, apolloClient]);

  const {
    handlePointerDown: handleHoverPrefetchPointerDown,
    handlePointerEnter,
    handlePointerLeave
  } = useDeferredHoverPrefetch(prefetchAccountTarget);

  useEffect(() => {
    if (!isViewTransitionSource) {
      return;
    }

    return accountLinkStore.subscribe((state) => {
      if (state.viewTransitionAccountId === null) {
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
    warmAccountNavigationIntent(apolloClient, account);
    if (hasNavigationModifier(event) || event.button !== 0) {
      onClick?.(event);
      return;
    }

    if (!link) {
      onClick?.(event);
      return;
    }

    event.preventDefault();
    if (shouldUseSharedElementMorph()) {
      flushSync(() => {
        setIsViewTransitionSource(true);
      });
      prepareAccountFeedViewTransition(account.address);
    }
    captureHomeFeedBeforeNavigate(link);
    safeStartViewTransition(() => {
      navigate(link);
    });
    releaseAccountFeedViewTransition(account.address);
    onClick?.(event);
  };

  return (
    <AccountViewTransitionSourceContext.Provider value={isViewTransitionSource}>
      <Link
        className={cn(className)}
        to={link}
        {...props}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {children}
      </Link>
    </AccountViewTransitionSourceContext.Provider>
  );
};

export default AccountLink;
