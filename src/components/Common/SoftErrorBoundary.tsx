import type { ErrorInfo, ReactNode } from "react";
import { Component } from "react";
import logger from "@/helpers/logger";
import {
  isStaleAssetError,
  recoverFromStaleAsset
} from "@/helpers/registerStaleAssetReload";

interface SoftErrorBoundaryProps {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface SoftErrorBoundaryState {
  hasError: boolean;
}

class SoftErrorBoundary extends Component<
  SoftErrorBoundaryProps,
  SoftErrorBoundaryState
> {
  public state: SoftErrorBoundaryState = {
    hasError: false
  };

  public static getDerivedStateFromError(): SoftErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error("Soft error boundary caught:", error, errorInfo);

    // React caches a failed lazy import, so later mounts throw without any
    // event that the global recovery could hear.
    if (isStaleAssetError(error)) {
      void recoverFromStaleAsset(error);
    }
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }

    return this.props.children;
  }
}

export default SoftErrorBoundary;
