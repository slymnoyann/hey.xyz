import {
  ArrowUturnLeftIcon,
  BanknotesIcon,
  LockClosedIcon
} from "@heroicons/react/24/outline";
import type { ComponentType, CSSProperties, SVGProps } from "react";
import { USDC_COLOR } from "@/data/bridgeNetworkColors";
import type { StockLoanTab } from "@/store/non-persisted/modal/useStockLoanModalStore";

/** One sign per step, the same on every page. */
export const LOAN_ICONS: Record<
  StockLoanTab,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  borrow: BanknotesIcon,
  collateral: LockClosedIcon,
  repay: ArrowUturnLeftIcon
};

/** The light on everything about a loan: what comes out of it is USDC. */
export const LOAN_LIGHT = { "--stock-glow": USDC_COLOR } as CSSProperties;
