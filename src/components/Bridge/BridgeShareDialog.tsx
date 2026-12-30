import { useCallback, useMemo } from "react";
import ShareImageDialog from "@/components/Shared/ShareImage/ShareImageDialog";
import { shortNetworkName } from "@/helpers/bridge/assets";
import {
  buildBridgeShareText,
  formatShareAmount,
  formatShareTime
} from "@/helpers/bridge/share";
import { arrivalsOf, type BridgeLeg } from "@/helpers/bridge/transferRecord";
import type { ShareCardEnd } from "@/helpers/moneyShareCard";
import { useLocale } from "@/hooks/useLocale";
import { networkColor } from "./BridgeRoute";
import type { BridgeRun } from "./useBridgeTransfer";

/** Several networks are told by their number; the first lends its mark. */
const networksEnd = (legs: BridgeLeg[]): ShareCardEnd => ({
  amount: `${legs.length} networks`,
  caption: `${legs
    .slice(0, 3)
    .map(({ chainName }) => shortNetworkName(chainName))
    .join(", ")}${legs.length > 3 ? "…" : ""}`,
  color: networkColor(legs[0].chainId),
  logo: legs[0].chainLogo,
  name: legs[0].chainName
});

const cardEnd = (leg: BridgeLeg): ShareCardEnd => ({
  amount: `${formatShareAmount(leg)} ${leg.symbol}`,
  badge: { logo: leg.chainLogo, name: leg.chainName },
  caption: leg.chainName,
  color: networkColor(leg.chainId),
  logo: leg.tokenLogo,
  name: leg.symbol
});

/** What has just arrived, as a picture. English, like all that Hey shares. */
const BridgeShareDialog = ({
  onClose,
  open,
  run
}: {
  onClose: () => void;
  open: boolean;
  run: BridgeRun;
}) => {
  const { t } = useLocale();
  const { from, to } = run.draft;
  const arrivals = useMemo(() => arrivalsOf(run.draft), [run.draft]);
  const seconds = run.tookSeconds;
  const render = useCallback(
    () =>
      import("@/helpers/moneyShareCard").then(({ renderMoneyShareCard }) =>
        renderMoneyShareCard({
          from: cardEnd(from),
          headline: seconds === null ? null : formatShareTime(seconds),
          link: "hey.xyz/bridge",
          note: "Hey takes no fee",
          to: arrivals.length > 1 ? networksEnd(arrivals) : cardEnd(to)
        })
      ),
    [arrivals, from, seconds, to]
  );

  return (
    <ShareImageDialog
      aspectClassName="aspect-video"
      fileName="hey-bridge.png"
      onClose={onClose}
      open={open}
      postText={buildBridgeShareText({
        from,
        networks: arrivals.length,
        seconds,
        to
      })}
      render={render}
      title={t("lifi.shareTitle")}
    />
  );
};

export default BridgeShareDialog;
