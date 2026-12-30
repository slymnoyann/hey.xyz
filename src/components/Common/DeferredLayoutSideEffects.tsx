import { memo } from "react";
import useBridgeTransferNotices from "@/hooks/useBridgeTransferNotices";
import useComposerBeforeUnloadGuard from "@/hooks/useComposerBeforeUnloadGuard";
import useComposerShareIntentBootstrap from "@/hooks/useComposerShareIntentBootstrap";
import useGlobalComposeKeyboardShortcut from "@/hooks/useGlobalComposeKeyboardShortcut";
import { useHydrateMutedWords } from "@/hooks/useMutedWords";
import useOfflineNotice from "@/hooks/useOfflineNotice";
import usePendingFeeUnloadGuard from "@/hooks/usePendingFeeUnloadGuard";
import usePendingReferralRegistration from "@/hooks/usePendingReferralRegistration";
import useReferralBootstrap from "@/hooks/useReferralBootstrap";

/** Mounted after first paint so share/referral/hotkeys stay off the critical path. */
const DeferredLayoutSideEffects = () => {
  useComposerBeforeUnloadGuard();
  usePendingFeeUnloadGuard();
  useGlobalComposeKeyboardShortcut();
  useComposerShareIntentBootstrap();
  useReferralBootstrap();
  usePendingReferralRegistration();
  useHydrateMutedWords();
  useOfflineNotice();
  useBridgeTransferNotices();

  return null;
};

export default memo(DeferredLayoutSideEffects);
