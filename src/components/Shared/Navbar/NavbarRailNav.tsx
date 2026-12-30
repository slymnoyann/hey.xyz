import { memo } from "react";
import NavbarRailLink from "./NavbarRailLink";
import { NAV_RAIL_LINKS } from "./navItems.config";

const NavbarRailNav = () => (
  <nav className="contents">
    {NAV_RAIL_LINKS.map((item) => (
      <NavbarRailLink config={item} key={item.path} />
    ))}
  </nav>
);

export default memo(NavbarRailNav);
