import {
  CheckCircleIcon,
  ClockIcon,
  CubeTransparentIcon,
  CurrencyDollarIcon,
  PhotoIcon,
  UsersIcon
} from "@heroicons/react/24/outline";
import { type Dispatch, type SetStateAction, useMemo, useState } from "react";
import { Link } from "react-router";
import CountdownTimer from "@/components/Shared/CountdownTimer";
import PostExecutors from "@/components/Shared/Modal/PostExecutors";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import HelpTooltip from "@/components/Shared/UI/HelpTooltip";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { H3, H4 } from "@/components/Shared/UI/Typography";
import WarningMessage from "@/components/Shared/UI/WarningMessage";
import { BLOCK_EXPLORER_URL } from "@/data/constants";
import { tokens } from "@/data/tokens";
import formatAddress from "@/helpers//formatAddress";
import getAccount from "@/helpers//getAccount";
import { isRepost } from "@/helpers//postHelpers";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import getTokenImage from "@/helpers/getTokenImage";
import humanize from "@/helpers/humanize";
import nFormatter from "@/helpers/nFormatter";
import { useCounter } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import {
  type AnyPostFragment,
  type SimpleCollectActionFragment,
  useCollectActionQuery
} from "@/indexer/generated";
import CollectActionButton from "./CollectActionButton";
import Splits from "./Splits";

export const CollectActionSkeleton = () => (
  <div aria-busy="true" className="space-y-4 p-5">
    <Skeleton className="h-5 w-44 rounded" />
    <div className="flex items-center gap-2 py-1">
      <Skeleton className="size-7 shrink-0 rounded-full" />
      <Skeleton className="h-6 w-24 rounded" />
    </div>
    <div className="space-y-2.5">
      {[0, 1, 2].map((slot) => (
        <div className="flex items-center gap-2" key={slot}>
          <Skeleton className="size-4 shrink-0 rounded" />
          <Skeleton className="h-3.5 w-40 rounded" />
        </div>
      ))}
    </div>
    <Skeleton className="h-10 w-full rounded-full" />
  </div>
);

interface CollectActionBodyProps {
  post: AnyPostFragment;
  setShowCollectModal: Dispatch<SetStateAction<boolean>>;
}

const CollectActionBody = ({
  post,
  setShowCollectModal
}: CollectActionBodyProps) => {
  const { t } = useLocale();
  const [showCollectorsModal, setShowCollectorsModal] = useState(false);
  const targetPost = isRepost(post) ? post?.repostOf : post;
  const [collects, { increment }] = useCounter(targetPost.stats.collects);

  const { data, loading } = useCollectActionQuery({
    variables: { request: { post: post.id } }
  });

  // Memoize expensive calculations to prevent unnecessary re-renders
  const enabledTokens = useMemo(() => {
    return tokens.map((t) => t.symbol);
  }, []);

  // Extract data safely with optional chaining
  const targetAction = useMemo(() => {
    return data?.post?.__typename === "Post"
      ? data?.post.actions.find(
          (action) => action.__typename === "SimpleCollectAction"
        )
      : data?.post?.__typename === "Repost"
        ? data?.post?.repostOf?.actions.find(
            (action) => action.__typename === "SimpleCollectAction"
          )
        : null;
  }, [data]);

  const collectAction = targetAction as
    | SimpleCollectActionFragment
    | null
    | undefined;
  const endTimestamp = collectAction?.endsAt;
  const collectLimit = useMemo(
    () => Number(collectAction?.collectLimit || 0),
    [collectAction]
  );
  const amount = useMemo(
    () => Number.parseFloat(collectAction?.payToCollect?.price?.value || "0"),
    [collectAction]
  );
  const currency = collectAction?.payToCollect?.price?.asset?.symbol;
  const recipients = collectAction?.payToCollect?.recipients || [];

  const percentageCollected = useMemo(() => {
    return collectLimit > 0 ? (collects / collectLimit) * 100 : 0;
  }, [collects, collectLimit]);

  const isTokenEnabled = useMemo(() => {
    return enabledTokens?.includes(currency || "");
  }, [enabledTokens, currency]);

  const isSaleEnded = useMemo(() => {
    return endTimestamp
      ? new Date(endTimestamp).getTime() / 1000 < new Date().getTime() / 1000
      : false;
  }, [endTimestamp]);

  const isAllCollected = useMemo(() => {
    return collectLimit ? collects >= collectLimit : false;
  }, [collectLimit, collects]);

  const totalRevenue = useMemo(() => {
    return amount * collects;
  }, [amount, collects]);

  const heyFee = useMemo(() => {
    return (amount * 0.025).toFixed(2);
  }, [amount]);

  if (loading) {
    return <CollectActionSkeleton />;
  }

  if (!collectAction) {
    return (
      <div className="p-5">
        <WarningMessage message={t("post.collect.unavailable")} />
      </div>
    );
  }

  return (
    <>
      {collectLimit ? (
        <Tooltip
          content={t("post.collect.percentCollected").replace(
            "{percent}",
            percentageCollected.toFixed(0)
          )}
          placement="top"
        >
          <div className="h-2.5 w-full bg-surface-inset">
            <div
              className="h-2.5 bg-text-primary"
              style={{ width: `${percentageCollected}%` }}
            />
          </div>
        </Tooltip>
      ) : null}
      <div className="p-5">
        {isAllCollected ? (
          <WarningMessage
            className="mb-5"
            message={
              <div className="flex items-center space-x-1.5">
                <CheckCircleIcon className="size-icon-sm" />
                <span>{t("post.collect.soldOut")}</span>
              </div>
            }
          />
        ) : isSaleEnded ? (
          <WarningMessage
            className="mb-5"
            message={
              <div className="flex items-center space-x-1.5">
                <ClockIcon className="size-icon-sm" />
                <span>{t("post.collect.ended")}</span>
              </div>
            }
          />
        ) : null}
        <div className="mb-4">
          <H4>
            {targetPost.__typename} by{" "}
            <Slug slug={getAccount(targetPost.author).username} />
          </H4>
        </div>
        {amount ? (
          <div className="flex items-center space-x-1.5 py-2">
            {isTokenEnabled ? (
              <img
                alt={currency}
                className="size-7 rounded-full"
                height={28}
                src={getTokenImage(currency)}
                title={currency}
                width={28}
              />
            ) : (
              <CurrencyDollarIcon className="size-icon-2xl" />
            )}
            <span className="space-x-1">
              <H3 as="span">{amount}</H3>
              <span className="text-xs">{currency}</span>
            </span>
            <div className="mt-2">
              <HelpTooltip>
                <div className="py-1">
                  <div className="flex items-start justify-between space-x-10">
                    <div>{t("footer.hey")}</div>
                    <b>
                      {t("post.collect.platformFeeAmount")
                        .replace("{fee}", heyFee)
                        .replace("{currency}", currency ?? "")}
                    </b>
                  </div>
                </div>
              </HelpTooltip>
            </div>
          </div>
        ) : null}
        <div className="space-y-1.5">
          <div className="block items-center space-y-1 sm:flex sm:space-x-5">
            <div className="flex items-center space-x-2">
              <UsersIcon className="size-icon-sm text-text-secondary" />
              <button
                className="font-bold"
                onClick={() => setShowCollectorsModal(true)}
                type="button"
              >
                {t("post.collect.collectors").replace(
                  "{count}",
                  humanize(collects)
                )}
              </button>
            </div>
            {collectLimit && !isAllCollected ? (
              <div className="flex items-center space-x-2">
                <PhotoIcon className="size-icon-sm text-text-secondary" />
                <div className="font-bold">
                  {t("post.collect.available").replace(
                    "{count}",
                    String(collectLimit - collects)
                  )}
                </div>
              </div>
            ) : null}
          </div>
          {endTimestamp && !isAllCollected ? (
            <div className="flex items-center space-x-2">
              <ClockIcon className="size-icon-sm text-text-secondary" />
              <div className="space-x-1.5">
                <span>
                  {isSaleEnded
                    ? t("post.collect.saleEndedOn")
                    : t("post.collect.saleEnds")}
                </span>
                <span className="font-bold text-text-primary">
                  {isSaleEnded ? (
                    formatLocalizedDateTime(endTimestamp, "collectEnd")
                  ) : (
                    <CountdownTimer targetDate={endTimestamp} />
                  )}
                </span>
              </div>
            </div>
          ) : null}
          {collectAction.address ? (
            <div className="flex items-center space-x-2">
              <CubeTransparentIcon className="size-icon-sm text-text-secondary" />
              <div className="space-x-1.5">
                <span>{t("post.collect.token")}</span>
                <Link
                  className="font-bold text-text-primary"
                  rel="noreferrer noopener"
                  target="_blank"
                  to={`${BLOCK_EXPLORER_URL}/address/${collectAction.address}`}
                >
                  {formatAddress(collectAction.address)}
                </Link>
              </div>
            </div>
          ) : null}
          {amount ? (
            <div className="flex items-center space-x-2">
              <CurrencyDollarIcon className="size-icon-sm text-text-secondary" />
              <div className="space-x-1.5">
                <span>{t("post.collect.revenue")}</span>
                <Tooltip
                  content={`${humanize(totalRevenue)} ${currency}`}
                  placement="top"
                >
                  <span className="font-bold text-text-primary">
                    {nFormatter(totalRevenue)} {currency}
                  </span>
                </Tooltip>
              </div>
            </div>
          ) : null}
          {recipients.length > 1 ? <Splits recipients={recipients} /> : null}
        </div>
        <div className="flex items-center space-x-2">
          <CollectActionButton
            collects={collects}
            onCollectSuccess={() => {
              increment();
              setShowCollectModal(false);
            }}
            post={targetPost}
            postAction={collectAction}
          />
        </div>
      </div>
      <Modal
        onClose={() => setShowCollectorsModal(false)}
        show={showCollectorsModal}
        title={t("post.collect.collectorsTitle")}
      >
        <PostExecutors
          filter={{ simpleCollect: true }}
          postId={targetPost.id}
        />
      </Modal>
    </>
  );
};

export default CollectActionBody;
