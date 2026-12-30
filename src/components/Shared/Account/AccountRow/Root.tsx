import type { ReactNode } from "react";
import cn from "@/helpers/cn";
import { AccountRowProvider, type AccountRowRootProps } from "./context";

const Root = ({
  account,
  children,
  className = "",
  linkToAccount = true
}: AccountRowRootProps) => (
  <AccountRowProvider value={{ account, linkToAccount }}>
    <div className={cn("flex flex-col gap-y-2", className)}>{children}</div>
  </AccountRowProvider>
);

interface RowProps {
  children: ReactNode;
  className?: string;
}

const Row = ({ children, className }: RowProps) => (
  <div
    className={cn("flex min-w-0 items-center justify-between gap-2", className)}
  >
    {children}
  </div>
);

const Actions = ({ children, className }: RowProps) => (
  <div className={cn("flex shrink-0 items-center gap-x-2", className)}>
    {children}
  </div>
);

export { Actions, Root, Row };
