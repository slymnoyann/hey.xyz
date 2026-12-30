import type { ReactNode } from "react";
import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes as RouterRoutes,
  StaticRouter
} from "react-router";
import GoogleAnalyticsPageView from "@/components/Common/GoogleAnalyticsPageView";
import Layout from "@/components/Common/Layout";
import { GroupRoutePlaceholder } from "@/components/Common/PersistentGroupLayer";
import { HomeRoutePlaceholder } from "@/components/Common/PersistentHomeLayer";
import { PostRoutePlaceholder } from "@/components/Common/PersistentPostLayer";
import { ProfileRoutePlaceholder } from "@/components/Common/PersistentProfileLayer";
import Custom404 from "@/components/Shared/404";
import FullPageLoader from "@/components/Shared/FullPageLoader";
import { MESSAGES_ENABLED } from "@/data/features";

const AccountMonetizeSettings = lazy(
  () => import("@/components/Settings/Monetize")
);
const AccountPersonalizeSettings = lazy(
  () => import("@/components/Settings/Personalize")
);
const AccountSettings = lazy(() => import("@/components/Settings"));
const BlockedSettings = lazy(() => import("@/components/Settings/Blocked"));
const MutedWordsSettings = lazy(
  () => import("@/components/Settings/MutedWords")
);
const Bookmarks = lazy(() => import("@/components/Bookmarks"));
const Connect = lazy(() => import("@/components/Connect"));
const Copyright = lazy(() => import("@/components/Pages/Copyright"));
const Developer = lazy(() => import("@/components/Pages/Developer"));
const DeveloperSettings = lazy(() => import("@/components/Settings/Developer"));
const Embed = lazy(() => import("@/components/Pages/Embed"));
const LanguageSettings = lazy(() => import("@/components/Settings/Language"));
const ReferralSettings = lazy(() => import("@/components/Settings/Referral"));
const GroupMonetizeSettings = lazy(
  () => import("@/components/Group/Settings/Monetize")
);
const GroupPersonalizeSettings = lazy(
  () => import("@/components/Group/Settings/Personalize")
);
const GroupSettings = lazy(() => import("@/components/Group/Settings"));
const Community = lazy(() => import("@/components/Community"));
const Groups = lazy(() => import("@/components/Groups"));
const Bot = lazy(() => import("@/components/Pages/Bot"));
const Guidelines = lazy(() => import("@/components/Pages/Guidelines"));
const HowItWorks = lazy(() => import("@/components/Pages/HowItWorks"));
const SocialPayment = lazy(() => import("@/components/Pages/SocialPayment"));
const SocialPaymentLeaderboard = lazy(
  () => import("@/components/Pages/SocialPaymentLeaderboard")
);
const AuthorPayoutLeaderboard = lazy(
  () => import("@/components/Pages/AuthorPayoutLeaderboard")
);
const UserRewardsLeaderboard = lazy(
  () => import("@/components/Pages/UserRewardsLeaderboard")
);
const Referral = lazy(() => import("@/components/Pages/Referral"));
const ManagerSettings = lazy(() => import("@/components/Settings/Manager"));
const Messages = lazy(() => import("@/components/Messages"));
const Notification = lazy(() => import("@/components/Notification"));
const NotificationsSettings = lazy(
  () => import("@/components/Settings/Notifications")
);
const Premium = lazy(() => import("@/components/Premium"));
const Privacy = lazy(() => import("@/components/Pages/Privacy"));
const RulesSettings = lazy(() => import("@/components/Group/Settings/Rules"));
const Search = lazy(() => import("@/components/Search"));
const SessionsSettings = lazy(() => import("@/components/Settings/Sessions"));
const Support = lazy(() => import("@/components/Pages/Support"));
const Terms = lazy(() => import("@/components/Pages/Terms"));
const UsernameSettings = lazy(() => import("@/components/Settings/Username"));
const AccountGraphListPage = lazy(
  () => import("@/components/Account/GraphListPage")
);
const AccountAnalytics = lazy(() => import("@/components/Analytics"));
const GroupGraphListPage = lazy(
  () => import("@/components/Group/GraphListPage")
);
const LensWrapped = lazy(() => import("@/components/LensWrapped"));
const Wallet = lazy(() => import("@/components/Wallet"));
const Bridge = lazy(() => import("@/components/Bridge"));
const Stock = lazy(() => import("@/components/Stock"));
const StockDetail = lazy(() => import("@/components/Stock/StockDetail"));
const Topic = lazy(() => import("@/components/Topic"));
const PostEmbedPage = lazy(() => import("@/components/Embed/PostEmbedPage"));
const SurfaceLayersPreview = import.meta.env.DEV
  ? lazy(() => import("@/dev/SurfaceLayersPreview"))
  : null;
const DesignStandardPreview = import.meta.env.DEV
  ? lazy(() => import("@/dev/DesignStandardPreview"))
  : null;

const AppShell = () => {
  return (
    <div className="flex min-h-0 min-h-[100dvh] flex-1 flex-col overflow-hidden md:h-full md:min-h-0">
      <Layout />
    </div>
  );
};

interface RoutesProps {
  /**
   * Server render only: the request URL. The browser always passes nothing and
   * keeps `BrowserRouter`, so client navigation is unchanged.
   */
  location?: string;
}

const AppRouter = ({
  children,
  location
}: RoutesProps & { children: ReactNode }) =>
  location === undefined ? (
    <BrowserRouter>{children}</BrowserRouter>
  ) : (
    <StaticRouter location={location}>{children}</StaticRouter>
  );

const Routes = ({ location }: RoutesProps = {}) => {
  return (
    <AppRouter location={location}>
      <GoogleAnalyticsPageView />
      <Suspense fallback={<FullPageLoader />}>
        <RouterRoutes>
          <Route element={<PostEmbedPage />} path="/embed/posts/:slug" />
          <Route element={<AppShell />} path="/">
            <Route element={<HomeRoutePlaceholder />} index />
            <Route element={<Navigate replace to="/" />} path="explore" />
            <Route element={<Search />} path="search" />
            <Route
              element={<Navigate replace to="/my-community" />}
              path="groups"
            />
            <Route element={<Groups />} path="my-community" />
            <Route element={<Community />} path="community" />
            <Route element={<Bookmarks />} path="bookmarks" />
            <Route element={<Connect />} path="connect" />
            <Route element={<Wallet />} path="wallet" />
            <Route element={<Bridge />} path="bridge" />
            <Route element={<Bridge />} path="bridge/:network" />
            <Route element={<StockDetail />} path="stock/:symbol" />
            <Route element={<Stock />} path="stock" />
            <Route element={<Topic />} path="topic/:tag" />
            {/* Not launched yet: the pages stay, visitors get the 404. */}
            <Route
              element={MESSAGES_ENABLED ? <Messages /> : <Custom404 />}
              path="messages"
            />
            <Route
              element={MESSAGES_ENABLED ? <Messages /> : <Custom404 />}
              path="messages/:address"
            />
            <Route element={<Notification />} path="notifications" />
            <Route
              element={<ProfileRoutePlaceholder />}
              path="account/:address"
            />
            <Route
              element={<AccountGraphListPage />}
              path="account/:address/followers"
            />
            <Route
              element={<AccountGraphListPage />}
              path="account/:address/following"
            />
            <Route element={<ProfileRoutePlaceholder />} path="u/:username" />
            <Route
              element={<AccountGraphListPage />}
              path="u/:username/followers"
            />
            <Route
              element={<AccountGraphListPage />}
              path="u/:username/following"
            />
            <Route path="g/:group">
              <Route element={<GroupRoutePlaceholder />} index />
              <Route element={<GroupGraphListPage />} path="members" />
              <Route element={<GroupGraphListPage />} path="managers" />
              <Route path="settings">
                <Route element={<GroupSettings />} index />
                <Route
                  element={<GroupPersonalizeSettings />}
                  path="personalize"
                />
                <Route element={<GroupMonetizeSettings />} path="monetize" />
                <Route element={<RulesSettings />} path="rules" />
              </Route>
            </Route>
            <Route path="posts/:slug">
              <Route element={<PostRoutePlaceholder />} index />
              <Route element={<PostRoutePlaceholder />} path="quotes" />
            </Route>
            <Route path="settings">
              <Route element={<AccountSettings />} index />
              <Route
                element={<AccountPersonalizeSettings />}
                path="personalize"
              />
              <Route element={<AccountMonetizeSettings />} path="monetize" />
              <Route element={<BlockedSettings />} path="blocked" />
              <Route element={<MutedWordsSettings />} path="muted-words" />
              <Route element={<DeveloperSettings />} path="developer" />
              <Route element={<LanguageSettings />} path="language" />
              <Route element={<NotificationsSettings />} path="notifications" />
              <Route element={<ReferralSettings />} path="referral" />
              <Route element={<ManagerSettings />} path="manager" />
              <Route element={<SessionsSettings />} path="sessions" />
              <Route element={<UsernameSettings />} path="username" />
            </Route>
            <Route element={<Support />} path="support" />
            <Route element={<HowItWorks />} path="how-it-works" />
            <Route element={<Developer />} path="developer" />
            <Route
              element={<Navigate replace to="/developer" />}
              path="Developer"
            />
            <Route element={<SocialPayment />} path="social-payment" />
            <Route element={<Referral />} path="referral" />
            <Route
              element={<SocialPaymentLeaderboard />}
              path="social-payment/leaderboard"
            />
            <Route element={<AuthorPayoutLeaderboard />} path="leaderboard" />
            <Route element={<UserRewardsLeaderboard />} path="user-rewards" />
            <Route element={<Premium />} path="premium" />
            <Route element={<AccountAnalytics />} path="analytics" />
            <Route path="lens-wrapped">
              <Route element={<LensWrapped />} index />
              <Route element={<LensWrapped />} path=":username" />
            </Route>
            <Route element={<Terms />} path="terms" />
            <Route element={<Privacy />} path="privacy" />
            <Route element={<Guidelines />} path="guidelines" />
            <Route element={<Embed />} path="embed" />
            <Route element={<Bot />} path="bot" />
            <Route element={<Copyright />} path="copyright" />
            {SurfaceLayersPreview ? (
              <Route
                element={<SurfaceLayersPreview />}
                path="__surface_layers__"
              />
            ) : null}
            {DesignStandardPreview ? (
              <Route
                element={<DesignStandardPreview />}
                path="__design_standard__"
              />
            ) : null}
            <Route element={<Custom404 />} path="*" />
          </Route>
        </RouterRoutes>
      </Suspense>
    </AppRouter>
  );
};

export default Routes;
