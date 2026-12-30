import { useEffect, useRef } from "react";
import { isReferrerNotEligibleCode } from "@/helpers/referral/isReferrerNotEligibleCode";
import {
  clearStoredReferralCode,
  readStoredReferralCode
} from "@/helpers/referral/referralStorage";
import { registerReferral } from "@/helpers/supabase/registerReferral";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useAuthStore } from "@/store/persisted/useAuthStore";

const usePendingReferralRegistration = (): void => {
  const { currentAccount } = useAccountStore();
  const { accessToken } = useAuthStore();
  const attemptedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const refereeAddress = currentAccount?.address;
    const referrerLocalName = readStoredReferralCode();

    if (!refereeAddress || !referrerLocalName || !accessToken) {
      return;
    }

    const attemptKey = `${refereeAddress}:${referrerLocalName}:${accessToken.slice(0, 16)}`;

    if (attemptedKeyRef.current === attemptKey) {
      return;
    }

    attemptedKeyRef.current = attemptKey;

    void (async () => {
      const result = await registerReferral({
        onboardingToken: accessToken,
        refereeAddress,
        referrerLocalName
      });

      if (result.ok || isReferrerNotEligibleCode(result.code)) {
        clearStoredReferralCode();
      }
    })();
  }, [accessToken, currentAccount?.address]);
};

export default usePendingReferralRegistration;
