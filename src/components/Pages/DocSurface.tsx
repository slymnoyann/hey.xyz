import { memo, type ReactNode } from "react";

/**
 * One raised sheet for a long-form page: the title block and the body read as
 * a single document instead of two floating pieces on the app background.
 * `overflow-clip` rounds the corners without becoming a scroll container, so
 * the on-this-page bar can still stick.
 */
const DocSurface = ({ children }: { children: ReactNode }) => (
  <article className="overflow-clip border-border-default border-y bg-surface-raised md:rounded-panel md:border">
    {children}
  </article>
);

export default memo(DocSurface);
