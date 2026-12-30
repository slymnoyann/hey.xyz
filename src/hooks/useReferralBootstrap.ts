import { useEffect } from "react";
import { useSearchParams } from "react-router";
import {
  normalizeReferralParam,
  writeStoredReferralCode
} from "@/helpers/referral/referralStorage";

const useReferralBootstrap = (): void => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get("ref");

    if (!ref) {
      return;
    }

    const normalized = normalizeReferralParam(ref);

    if (!normalized) {
      return;
    }

    writeStoredReferralCode(normalized);

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("ref");
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);
};

export default useReferralBootstrap;
