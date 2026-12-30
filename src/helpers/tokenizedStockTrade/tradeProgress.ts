/**
 * The steps a stock trade walks, and which of them the user is currently on.
 *
 * The two views that show them want the same list for different reasons: the
 * progress view highlights the step in flight, and the receipt shows every step
 * settled. Deriving both from one function is what keeps the receipt from
 * claiming a step the trade never took.
 */
export type StockTradeStepKey = "approve" | "confirmed" | "swap";

export type StockTradeStepState = "active" | "done" | "pending";

/** One row of a sheet's stepper; the loan sheet brings its own keys. */
export interface SheetStep<Key extends string> {
  key: Key;
  state: StockTradeStepState;
}

export type StockTradeStep = SheetStep<StockTradeStepKey>;

/**
 * The order the modal draws the steps in. `confirmed` is never active: the
 * transaction reaching the chain is what settles it, and by then the flow has
 * moved to the receipt, so it only ever reads pending or done.
 */
const STEPS_WITH_APPROVAL: StockTradeStepKey[] = [
  "approve",
  "swap",
  "confirmed"
];

/**
 * An ETH buy carries its value in the transaction itself, so the router draws
 * on no allowance and the wallet is never asked to sign an approval. Listing the
 * step anyway would leave a marker that can never light up.
 */
const STEPS_WITHOUT_APPROVAL: StockTradeStepKey[] = ["swap", "confirmed"];

interface BuildStockTradeStepsInput {
  /**
   * The step in flight, or null once the trade has finished — which is what the
   * receipt passes, and why it does not enumerate its own list.
   */
  activeStep: StockTradeStepKey | null;
  /** Whether the trade takes an approval before it can swap. */
  includesApproval: boolean;
}

export const buildStockTradeSteps = ({
  activeStep,
  includesApproval
}: BuildStockTradeStepsInput): StockTradeStep[] => {
  const order = includesApproval ? STEPS_WITH_APPROVAL : STEPS_WITHOUT_APPROVAL;
  const settled = order.map((key) => ({ key, state: "done" as const }));

  if (activeStep === null) {
    return settled;
  }

  const activeIndex = order.indexOf(activeStep);

  /**
   * Unreachable from the caller: the approval step only becomes active inside
   * the branch that also decided an approval is needed. Reporting nothing as
   * accomplished understates progress, where reporting the first step as active
   * would point at a step that is not running, so this leans to the former.
   */
  if (activeIndex === -1) {
    return order.map((key) => ({ key, state: "pending" }));
  }

  return order.map((key, index) => ({
    key,
    state:
      index < activeIndex
        ? "done"
        : index === activeIndex
          ? "active"
          : "pending"
  }));
};

/**
 * The step the transaction is on, for the view that shows it in flight. Approving
 * is the only phase that maps to a step other than the swap.
 */
export const stockTradeStepForPhase = (
  phase: "approved" | "approving" | "swapping"
): StockTradeStepKey => (phase === "approving" ? "approve" : "swap");
