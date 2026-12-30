import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { analyticsPage } from "@/helpers/analyticsPage";
import { useAccountStore } from "@/store/persisted/useAccountStore";

let visit: string | undefined;
const visitType = () => {
  if (visit) return visit;
  try {
    const key = "hey:visited";
    visit = localStorage.getItem(key) ? "returning" : "first";
    localStorage.setItem(key, "1");
  } catch {
    visit = "unknown";
  }
  return visit;
};

const GoogleAnalyticsPageView = () => {
  const { pathname, search } = useLocation();
  const { currentAccount } = useAccountStore();
  const signedIn = Boolean(currentAccount);
  const page = analyticsPage(pathname, search);
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (typeof gtag !== "function") return;
    const frame = window.requestAnimationFrame(() => {
      const key = `${pathname}|${page}`;
      if (previous.current === key) return;
      const initial = previous.current === null;
      previous.current = key;
      const fields = {
        page_location: window.location.origin + page,
        page_path: page,
        page_referrer: "",
        page_title: `Hey ${page}`
      };
      gtag("set", "page_location", fields.page_location);
      gtag("set", "page_title", fields.page_title);
      gtag("set", "page_referrer", "");
      // The deferred tag config records the initial view once.
      if (initial) {
        gtag("set", "viewer_type", signedIn ? "member" : "guest");
        gtag("set", "visit_type", visitType());
        return;
      }
      gtag("event", "page_view", {
        ...fields,
        viewer_type: signedIn ? "member" : "guest",
        visit_type: visitType()
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, page, signedIn]);
  return null;
};
export default GoogleAnalyticsPageView;
