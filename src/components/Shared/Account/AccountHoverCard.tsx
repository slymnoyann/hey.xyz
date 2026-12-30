import {
  type FocusEvent,
  lazy,
  type PointerEvent,
  type ReactNode,
  Suspense,
  useState
} from "react";
import cn from "@/helpers/cn";
import { optionalImport } from "@/helpers/lazyWithRetry";

const AccountPreview = lazy(() =>
  optionalImport(() => import("./AccountPreview"))
);

interface AccountHoverCardProps {
  address?: string;
  children: ReactNode;
  className?: string;
  username?: string;
}

/**
 * The account's card for a mouse that rests on `children`.
 *
 * The element under the pointer stays the same one: the card is added inside
 * it. The name used to be swapped for a copy that knows the card, just as the
 * pointer arrived. A press then lost its element before the click, the link
 * never heard of it, and the browser loaded the whole site again. On a phone
 * that was every first tap on an author's name.
 */
const AccountHoverCard = ({
  address,
  children,
  className,
  username
}: AccountHoverCardProps) => {
  const [isOver, setIsOver] = useState(false);
  // Stays once wanted, so the card can close with its own animation.
  const [isWanted, setIsWanted] = useState(false);

  const handleEnter = (): void => {
    setIsWanted(true);
    setIsOver(true);
  };

  const handleLeave = (): void => {
    setIsOver(false);
  };

  return (
    <span
      className={cn("relative", className)}
      onBlur={handleLeave}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        if (event.target.matches(":focus-visible")) {
          handleEnter();
        }
      }}
      onPointerDown={handleLeave}
      onPointerEnter={(event: PointerEvent<HTMLElement>) => {
        // A finger has no hover: its tap opens the profile.
        if (event.pointerType === "mouse") {
          handleEnter();
        }
      }}
      onPointerLeave={handleLeave}
    >
      {children}
      {isWanted && (address || username) ? (
        <Suspense fallback={null}>
          <AccountPreview
            address={address}
            isWanted={isOver}
            username={username}
          />
        </Suspense>
      ) : null}
    </span>
  );
};

export default AccountHoverCard;
