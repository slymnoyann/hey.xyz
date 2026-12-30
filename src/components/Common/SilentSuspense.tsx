import { Component, type ErrorInfo, type ReactNode, Suspense } from "react";
import logger from "@/helpers/logger";

interface SilentBoundaryProps {
  children?: ReactNode;
  /** Shown in the console so a skipped piece can still be traced. */
  label?: string;
}

interface SilentBoundaryState {
  failed: boolean;
}

/**
 * Error boundary for optional chrome (toasts, modals host, snowfall, install
 * prompt…). When its chunk cannot be fetched — a flaky network, a deploy that
 * replaced the hashed file, or a crawler such as Google's URL Inspection that
 * stops fetching after its resource budget — the piece renders nothing instead
 * of throwing up to the root ErrorBoundary and taking the whole page with it.
 */
export class SilentBoundary extends Component<
  SilentBoundaryProps,
  SilentBoundaryState
> {
  public state: SilentBoundaryState = { failed: false };

  public static getDerivedStateFromError(): SilentBoundaryState {
    return { failed: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.warn(
      `[SilentBoundary] skipped ${this.props.label ?? "optional chunk"}:`,
      error,
      errorInfo.componentStack
    );
  }

  public render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface SilentSuspenseProps {
  children?: ReactNode;
  label?: string;
}

/** `<Suspense fallback={null}>` that also swallows a failed lazy load. */
const SilentSuspense = ({ children, label }: SilentSuspenseProps) => (
  <SilentBoundary label={label}>
    <Suspense fallback={null}>{children}</Suspense>
  </SilentBoundary>
);

export default SilentSuspense;
