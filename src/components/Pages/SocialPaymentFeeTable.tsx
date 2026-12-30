import { memo } from "react";
import { Caption, Text } from "@/components/Shared/UI/Typography";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { formatWeiAsEther } from "@/helpers/formatWeiAsEther";
import { SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI } from "@/helpers/socialPaymentActionTypes";
import { getPagesShared } from "@/i18n/locales/pages/shared";
import type { Locale } from "@/i18n/types";

interface SocialPaymentFeeTableProps {
  locale: Locale;
}

const TOTAL = SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI;
const HALF = TOTAL / 2n;
const THIRD = TOTAL / 3n;
const ZERO = 0n;

interface SplitRow {
  action: string;
  author: bigint;
  group: bigint;
  treasury: bigint;
}

const FeeSplitTable = ({
  actionLabel,
  authorLabel,
  groupLabel,
  rows,
  totalLabel,
  treasuryLabel
}: {
  actionLabel: string;
  authorLabel: string;
  groupLabel: string;
  rows: SplitRow[];
  totalLabel: string;
  treasuryLabel: string;
}) => (
  <div className="overflow-x-auto rounded-control border border-border-default">
    <table className="w-full border-collapse text-left text-xs sm:text-sm">
      <thead>
        <tr className="border-border-default border-b bg-surface-inset">
          <th
            className="px-2 py-2 font-semibold text-text-primary sm:px-3 sm:py-2.5"
            scope="col"
          >
            {actionLabel}
          </th>
          <th
            className="px-1.5 py-2 font-semibold text-text-primary sm:px-3 sm:py-2.5"
            scope="col"
          >
            {totalLabel}
          </th>
          <th
            className="px-1.5 py-2 font-semibold text-text-primary sm:px-3 sm:py-2.5"
            scope="col"
          >
            {treasuryLabel}
          </th>
          <th
            className="px-1.5 py-2 font-semibold text-text-primary sm:px-3 sm:py-2.5"
            scope="col"
          >
            {authorLabel}
          </th>
          <th
            className="px-1.5 py-2 font-semibold text-text-primary sm:px-3 sm:py-2.5"
            scope="col"
          >
            {groupLabel}
          </th>
        </tr>
      </thead>
      <tbody className="text-text-secondary">
        {rows.map((row, index) => (
          <tr
            className={
              index < rows.length - 1
                ? "border-b/90 border-border-default"
                : undefined
            }
            key={row.action}
          >
            <td className="px-2 py-2 sm:px-3 sm:py-2.5">{row.action}</td>
            <td className="px-1.5 py-2 tabular-nums sm:px-3 sm:py-2.5">
              {formatWeiAsEther(TOTAL)}
            </td>
            <td className="px-1.5 py-2 tabular-nums sm:px-3 sm:py-2.5">
              {formatWeiAsEther(row.treasury)}
            </td>
            <td className="px-1.5 py-2 tabular-nums sm:px-3 sm:py-2.5">
              {formatWeiAsEther(row.author)}
            </td>
            <td className="px-1.5 py-2 tabular-nums sm:px-3 sm:py-2.5">
              {formatWeiAsEther(row.group)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const SocialPaymentFeeTable = ({ locale }: SocialPaymentFeeTableProps) => {
  const shared = getPagesShared(locale);
  const footnote = shared.tableFootnote.replace(
    "{symbol}",
    NATIVE_TOKEN_SYMBOL
  );

  const globalRows: SplitRow[] = [
    {
      action: shared.newPost,
      author: ZERO,
      group: ZERO,
      treasury: TOTAL
    },
    {
      action: shared.comment,
      author: HALF,
      group: ZERO,
      treasury: TOTAL - HALF
    },
    {
      action: shared.repost,
      author: HALF,
      group: ZERO,
      treasury: TOTAL - HALF
    },
    {
      action: shared.quotePost,
      author: HALF,
      group: ZERO,
      treasury: TOTAL - HALF
    }
  ];

  const groupRows: SplitRow[] = [
    {
      action: shared.newPost,
      author: ZERO,
      group: HALF,
      treasury: TOTAL - HALF
    },
    {
      action: shared.comment,
      author: THIRD,
      group: THIRD,
      treasury: TOTAL - THIRD - THIRD
    },
    {
      action: shared.repost,
      author: THIRD,
      group: THIRD,
      treasury: TOTAL - THIRD - THIRD
    },
    {
      action: shared.quotePost,
      author: THIRD,
      group: THIRD,
      treasury: TOTAL - THIRD - THIRD
    }
  ];

  return (
    <>
      <Text className="mb-2 font-medium">{shared.globalFeed}</Text>
      <FeeSplitTable
        actionLabel={shared.tableAction}
        authorLabel={shared.referencedAuthor}
        groupLabel={shared.groupOwner}
        rows={globalRows}
        totalLabel={shared.tableTotal}
        treasuryLabel={shared.protocolTreasury}
      />
      <Text className="mt-4 mb-2 font-medium">{shared.groupFeed}</Text>
      <FeeSplitTable
        actionLabel={shared.tableAction}
        authorLabel={shared.referencedAuthor}
        groupLabel={shared.groupOwner}
        rows={groupRows}
        totalLabel={shared.tableTotal}
        treasuryLabel={shared.protocolTreasury}
      />
      <Caption className="mt-3">{footnote}</Caption>
    </>
  );
};

export default memo(SocialPaymentFeeTable);
