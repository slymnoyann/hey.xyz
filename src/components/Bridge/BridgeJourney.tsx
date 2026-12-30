import {
  ArrowTopRightOnSquareIcon,
  ChevronLeftIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { SheetDetailRow } from "@/components/Shared/MoneySheet/AmountParts";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { shortNetworkName } from "@/helpers/bridge/assets";
import {
  formatAboutUsd,
  formatAssetAmount,
  formatAssetUnits
} from "@/helpers/bridge/format";
import { arrivalsOf } from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { isLifiNativeToken } from "@/helpers/lifi/types";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import BridgeCostLabel, { type ShownCost } from "./BridgeCostLabel";
import BridgeRoute, { type BridgeRouteStage } from "./BridgeRoute";
import { shortAddress } from "./RecipientChip";
import type { BridgeDraft, BridgeRun } from "./useBridgeTransfer";

const VALUE_CLASS = "min-w-0 truncate font-medium text-text-primary";

const useStageWords = (
  stage: BridgeRouteStage,
  run: BridgeRun | null,
  draft: BridgeDraft,
  isStalled: boolean
): { caption: string | null; heading: string } => {
  const { t } = useLocale();

  switch (stage) {
    case "review":
      return {
        // A coin of a contract may need a leave to be used before it is sent.
        caption: isLifiNativeToken(draft.from.tokenAddress)
          ? t("lifi.reviewOnce")
          : formatTranslation(t("lifi.reviewTwice"), {
              symbol: draft.from.symbol
            }),
        heading: t("lifi.review")
      };
    case "wallet":
      return {
        caption: isStalled
          ? t("lifi.stalledHint")
          : run?.phase === "switch"
            ? formatTranslation(t("lifi.switching"), {
                network: draft.from.chainName
              })
            : run?.phase === "approve"
              ? formatTranslation(t("lifi.approving"), {
                  symbol: draft.from.symbol
                })
              : t("lifi.checkWallet"),
        heading:
          run?.phase === "approve"
            ? t("stockLoan.stepApprove")
            : t("lifi.stepSign")
      };
    case "moving":
      return {
        caption: t("lifi.statusPendingHint"),
        heading: t("lifi.statusPending")
      };
    case "stale":
      return {
        caption: t("lifi.staleNote"),
        heading: t("lifi.stateStale")
      };
    case "arrived":
      // How long it took stands on the way itself.
      return {
        caption: draft.person
          ? formatTranslation(t("lifi.personReceived"), {
              name: draft.person.name
            })
          : t("lifi.completedNote"),
        heading:
          draft.from.chainId === draft.to.chainId
            ? t("lifi.swapCompleted")
            : t("lifi.statusCompleted")
      };
    case "refunded":
      return { caption: t("lifi.refundNote"), heading: t("lifi.refunded") };
    default:
      return {
        caption: run?.hash
          ? t("lifi.failedNote")
          : (run?.error ?? t("lifi.nothingSent")),
        heading: t("lifi.statusFailed")
      };
  }
};

interface BridgeJourneyProps {
  /** Under the rows: what to know before sending. */
  children?: ReactNode;
  cost: ShownCost | null;
  draft: BridgeDraft;
  hasOtherRecipient: boolean;
  isStalled?: boolean;
  /** Only while there is a way back. */
  onBack?: () => void;
  run: BridgeRun | null;
}

/**
 * A transfer from the last look at it to its end, as one screen. The drawing and
 * the rows stay where they are; what changes is the light on the way, the
 * heading, and the last row, which gives its place to the transaction.
 */
const BridgeJourney = ({
  children,
  cost,
  draft,
  hasOtherRecipient,
  isStalled = false,
  onBack,
  run
}: BridgeJourneyProps) => {
  const { locale, t } = useLocale();
  const stage: BridgeRouteStage = run?.stage ?? "review";
  const { caption, heading } = useStageWords(stage, run, draft, isStalled);
  const link = run?.receivingUrl ?? run?.sendingUrl ?? null;

  return (
    <div>
      <div className="relative flex h-11 items-center justify-center">
        {onBack ? (
          <button
            aria-label={t("lifi.back")}
            className={cn(
              "absolute -left-2 flex size-11 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={onBack}
            type="button"
          >
            <ChevronLeftIcon aria-hidden className="size-icon-lg" />
          </button>
        ) : null}
        <output
          className={cn(
            "motion-fade-in max-w-full truncate text-center font-semibold text-lg text-text-primary",
            onBack && "px-11"
          )}
          key={heading}
        >
          {heading}
        </output>
      </div>

      <div className="pt-6">
        <BridgeRoute
          from={draft.from}
          isExact={draft.minimum === null}
          others={draft.others}
          seconds={draft.seconds}
          sentAt={run?.sentAt ?? null}
          stage={stage}
          step={
            run?.includesApproval && stage === "wallet"
              ? `${run.phase === "send" ? 2 : 1}/2`
              : null
          }
          to={draft.to}
          tookSeconds={run?.tookSeconds ?? null}
        />
      </div>

      {/* Two lines are kept on every screen, so the rows never move. */}
      <p
        className="motion-fade-in mt-5 flex min-h-9 items-center justify-center text-balance text-center text-sm text-text-secondary"
        key={caption}
      >
        {caption}
      </p>

      <div className="motion-fade-in mt-4.5">
        <SheetDetailRow label={t("lifi.cost")}>
          <span className={VALUE_CLASS}>
            <BridgeCostLabel cost={cost} />
          </span>
        </SheetDetailRow>
        <SheetDetailRow label={t("lifi.route")}>
          <span className={VALUE_CLASS}>{draft.via}</span>
        </SheetDetailRow>
        {/* Four rows on every screen. The least that can arrive matters until
            it is sent, and then gives its place to the transaction. */}
        {draft.minimum === null || run?.hash ? null : (
          <SheetDetailRow label={t("lifi.minimum")}>
            <span className={VALUE_CLASS}>
              {`${formatAssetAmount(BigInt(draft.minimum), draft.to.decimals, locale)} ${draft.to.symbol}`}
            </span>
          </SheetDetailRow>
        )}
        {draft.others?.length ? (
          <SheetDetailRow label={t("lifi.networks")}>
            <span className={VALUE_CLASS}>
              {arrivalsOf(draft)
                .map(({ chainName }) => shortNetworkName(chainName))
                .join(", ")}
            </span>
          </SheetDetailRow>
        ) : null}
        {draft.gasTopUp ? (
          <SheetDetailRow label={t("lifi.topUpRow")}>
            <span className={VALUE_CLASS}>
              {draft.gasTopUp.units === null
                ? `${formatAboutUsd(draft.gasTopUp.usd, locale)} ${draft.gasTopUp.symbol}`
                : `${formatAssetUnits(draft.gasTopUp.units, locale)} ${draft.gasTopUp.symbol}`}
            </span>
          </SheetDetailRow>
        ) : null}
        <SheetDetailRow label={t("lifi.recipient")}>
          <span className="flex min-w-0 items-center gap-1.5">
            {draft.person?.avatar ? (
              <AvatarImage
                alt=""
                className="size-4 shrink-0 rounded-avatar bg-surface-inset"
                height={16}
                src={draft.person.avatar}
                width={16}
              />
            ) : null}
            <span className={VALUE_CLASS}>
              {[
                draft.person?.name ??
                  (hasOtherRecipient ? null : t("lifi.sendToSelf")),
                shortAddress(draft.recipient)
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
        </SheetDetailRow>
        {run?.hash ? (
          <SheetDetailRow label={t("lifi.transaction")}>
            {link ? (
              <a
                className={cn(
                  "motion-fade-in relative inline-flex items-center gap-1 rounded-full font-medium text-brand-text transition-opacity duration-150 ease-standard before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:opacity-80",
                  FOCUS_RING_CLASS
                )}
                href={link}
                rel="noopener noreferrer"
                target="_blank"
              >
                {shortAddress(run.hash)}
                <ArrowTopRightOnSquareIcon
                  aria-hidden
                  className="size-icon-xs"
                />
              </a>
            ) : (
              <span className={cn(VALUE_CLASS, "motion-fade-in")}>
                {shortAddress(run.hash)}
              </span>
            )}
          </SheetDetailRow>
        ) : draft.minimum === null ? (
          <SheetDetailRow label={t("lifi.heyFee")}>
            <span className="font-medium text-success-text">
              {t("lifi.feeFree")}
            </span>
          </SheetDetailRow>
        ) : null}
      </div>
      {children}
    </div>
  );
};

export default BridgeJourney;
