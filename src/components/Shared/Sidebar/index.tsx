import { memo, type ReactNode } from "react";
import { useLocation } from "react-router";
import Footer from "@/components/Shared/Footer";
import GuestJoinCard from "@/components/Shared/Guest/GuestJoinCard";
import { usePageOwnsGuestInvite } from "@/store/non-persisted/guest/usePageGuestInviteStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import DailyHpClaimCard from "./DailyHpClaimCard";
import SidebarIntroCards from "./SidebarIntroCards";

interface SidebarProps {
  /** Cards about the page being read (its author, related stocks), on top. */
  pageCards?: ReactNode;
}

const Sidebar = ({ pageCards = null }: SidebarProps) => {
  const { currentAccount } = useAccountStore();
  const { pathname } = useLocation();
  const pageOwnsInvite = usePageOwnsGuestInvite();
  const loggedOut = !currentAccount;
  // One primary invitation per screen. The home feed opens with its own invite
  // row and a gated page or the Premium plans carry their own card, so the rail
  // card only speaks on pages that have neither.
  const showGuestCard = loggedOut && pathname !== "/" && !pageOwnsInvite;

  return (
    <>
      {showGuestCard ? (
        <div data-sidebar-invite="">
          <GuestJoinCard />
        </div>
      ) : null}
      {pageCards}
      {/* A reader who is not signed in cannot earn HP; the card only told
          them to do something they could not. */}
      {loggedOut ? null : <DailyHpClaimCard />}
      <SidebarIntroCards />
      <Footer />
    </>
  );
};

export default memo(Sidebar);
