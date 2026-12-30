import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore
} from "react";
import {
  getHeyRouteLcpGeneration,
  isHeyRouteLcpSourceVisible,
  markHeyRouteLcpSettled,
  reportHeyRouteLcpMediaElement,
  subscribeHeyRouteLcpSettled
} from "@/helpers/heyRouteLcp";

const subscribeIdle = (): (() => void) => () => {};
const getGenerationServerSnapshot = (): number => 0;

const useHeyRouteLcpGeneration = (enabled: boolean): number =>
  useSyncExternalStore(
    enabled ? subscribeHeyRouteLcpSettled : subscribeIdle,
    getHeyRouteLcpGeneration,
    getGenerationServerSnapshot
  );

export const useHeyRouteLcpImmediateSettle = (
  enabled: boolean,
  nodeRef: { current: Element | null }
): void => {
  const generation = useHeyRouteLcpGeneration(enabled);

  useLayoutEffect(() => {
    if (!enabled || !isHeyRouteLcpSourceVisible(nodeRef.current)) {
      return;
    }

    markHeyRouteLcpSettled();
  }, [enabled, generation, nodeRef]);
};

const useHeyRouteLcpMediaRef = (enabled: boolean) => {
  const cleanupRef = useRef<() => void>(() => {});
  const generation = useHeyRouteLcpGeneration(enabled);

  useEffect(
    () => () => {
      cleanupRef.current();
    },
    []
  );

  return useCallback(
    (node: HTMLImageElement | null) => {
      cleanupRef.current();
      cleanupRef.current = () => {};

      if (!enabled || !node) {
        return;
      }

      cleanupRef.current = reportHeyRouteLcpMediaElement(node);
    },
    [enabled, generation]
  );
};

export default useHeyRouteLcpMediaRef;
