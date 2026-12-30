import { useLayoutEffect, useRef } from "react";

/**
 * `value` as it was the last time `isShown` was true. What a dialog paints
 * hangs on the very state that closes it (the post being tipped, the word being
 * removed), so while it leaves the screen it keeps showing what was there.
 */
const useLastShown = <Value>(isShown: boolean, value: Value): Value => {
  const lastRef = useRef(value);

  useLayoutEffect(() => {
    if (isShown) {
      lastRef.current = value;
    }
  }, [isShown, value]);

  return isShown ? value : lastRef.current;
};

export default useLastShown;
