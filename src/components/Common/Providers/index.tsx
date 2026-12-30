import {
  type ApolloClient,
  ApolloProvider,
  type NormalizedCacheObject
} from "@apollo/client";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import BootSplashRemover from "@/components/Common/BootSplashRemover";
import ErrorBoundary from "@/components/Common/ErrorBoundary";
import DeferredWeb3Provider from "@/components/Common/Providers/DeferredWeb3Provider";
import { appQueryClient } from "@/helpers/appQueryClient";
import { LocaleProvider } from "@/hooks/useLocale";
import { ThemeProvider } from "@/hooks/useTheme";
import authenticatedApolloClient from "@/indexer/apollo/authenticatedClient";

const lensApolloClient = authenticatedApolloClient;

interface ProvidersProps {
  /** Server render only: the request's own clients. The browser passes none. */
  apolloClient?: ApolloClient<NormalizedCacheObject>;
  children: ReactNode;
  queryClient?: QueryClient;
}

const Providers = ({ apolloClient, children, queryClient }: ProvidersProps) => (
  <LocaleProvider>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient ?? appQueryClient}>
        <DeferredWeb3Provider>
          <ApolloProvider client={apolloClient ?? lensApolloClient}>
            <ThemeProvider>
              <BootSplashRemover>
                <div className="relative flex h-full min-h-0 flex-1 flex-col">
                  {children}
                </div>
              </BootSplashRemover>
            </ThemeProvider>
          </ApolloProvider>
        </DeferredWeb3Provider>
      </QueryClientProvider>
    </ErrorBoundary>
  </LocaleProvider>
);

export default Providers;
