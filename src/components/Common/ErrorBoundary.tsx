import type { ErrorInfo, ReactNode } from "react";
import { Component, lazy, Suspense } from "react";
import logger from "@/helpers//logger";
import { retryingImport } from "@/helpers/lazyWithRetry";

const SiteError = lazy(() =>
  retryingImport(() => import("@/components/Shared/SiteError"))
);

/**
 * The boot splash (`#_hey_boot`) is removed by BootSplashRemover, which lives
 * under this boundary. Once the boundary has caught, that component is gone,
 * so the splash would cover the error screen forever. Drop it here.
 */
const removeBootSplash = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  document.getElementById("_hey_boot")?.remove();
  document.documentElement.removeAttribute("data-cold-boot");
};

/**
 * Shown when the SiteError chunk itself cannot be fetched (the same network
 * failure that usually caused the error). No imports, no chunk: it must render
 * with only what the entry already holds.
 */
const PlainSiteError = () => (
  <div style={{ maxWidth: 360, padding: 24, textAlign: "center" }}>
    <p style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
      Something went wrong
    </p>
    <p style={{ fontSize: 14, margin: "8px 0 16px", opacity: 0.72 }}>
      Please refresh the page. If it keeps happening, tell us at
      support@hey.xyz.
    </p>
    <button
      onClick={() => window.location.reload()}
      style={{
        border: "1px solid currentColor",
        borderRadius: 999,
        cursor: "pointer",
        padding: "8px 20px"
      }}
      type="button"
    >
      Refresh
    </button>
  </div>
);

class SiteErrorChunkBoundary extends Component<
  { children?: ReactNode },
  { failed: boolean }
> {
  public state = { failed: false };

  public static getDerivedStateFromError() {
    return { failed: true };
  }

  public componentDidCatch(error: Error) {
    logger.error("SiteError chunk failed:", error);
  }

  public render() {
    return this.state.failed ? <PlainSiteError /> : this.props.children;
  }
}

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  componentStack: string;
  hasError: boolean;
  message: string;
  name: string;
  stack: string;
}

const emptyErrorState = (): ErrorBoundaryState => ({
  componentStack: "",
  hasError: false,
  message: "",
  name: "",
  stack: ""
});

const hmrErrorBoundaryResets = new Set<() => void>();

if (import.meta.hot) {
  import.meta.hot.on("vite:afterUpdate", () => {
    for (const reset of hmrErrorBoundaryResets) {
      reset();
    }
  });
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = emptyErrorState();

  public static getDerivedStateFromError(
    error: Error
  ): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error.message || "Unknown error",
      name: error.name || "Error",
      stack: typeof error.stack === "string" ? error.stack : ""
    };
  }

  public componentDidMount() {
    if (!import.meta.hot) {
      return;
    }

    hmrErrorBoundaryResets.add(this.resetFromHmr);
  }

  public componentWillUnmount() {
    hmrErrorBoundaryResets.delete(this.resetFromHmr);
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error("Uncaught error:", error, errorInfo);
    removeBootSplash();
    this.setState({
      componentStack:
        typeof errorInfo.componentStack === "string"
          ? errorInfo.componentStack
          : "",
      message: error.message || "Unknown error",
      name: error.name || "Error",
      stack: typeof error.stack === "string" ? error.stack : ""
    });
  }

  private readonly resetFromHmr = (): void => {
    if (this.state.hasError) {
      this.setState(emptyErrorState());
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-dvh items-center justify-center">
          <SiteErrorChunkBoundary>
            <Suspense fallback={null}>
              <SiteError
                componentStack={this.state.componentStack}
                message={this.state.message}
                name={this.state.name}
                stack={this.state.stack}
              />
            </Suspense>
          </SiteErrorChunkBoundary>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
