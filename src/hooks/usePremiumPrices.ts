import { useMemo } from "react";
import { useReadContract } from "wagmi";
import { CHAIN } from "@/data/chain";
import {
  DEFAULT_PREMIUM_PRICES_WEI,
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_READ_ABI
} from "@/helpers/premiumSubscription";

const usePremiumPrices = () => {
  const { data, isLoading, refetch } = useReadContract({
    abi: PREMIUM_SUBSCRIPTION_READ_ABI,
    address: PREMIUM_CONTRACT_ADDRESS,
    chainId: CHAIN.id,
    functionName: "allPrices",
    query: {
      staleTime: 120_000
    }
  });

  const basicPrice = data?.[0];
  const proPrice = data?.[1];
  const enterprisePrice = data?.[2];

  const prices = useMemo(
    () =>
      basicPrice !== undefined &&
      proPrice !== undefined &&
      enterprisePrice !== undefined
        ? {
            basic: basicPrice,
            enterprise: enterprisePrice,
            pro: proPrice
          }
        : DEFAULT_PREMIUM_PRICES_WEI,
    [basicPrice, enterprisePrice, proPrice]
  );

  return { isLoading, prices, refetch };
};

export default usePremiumPrices;
