import { ChevronDownIcon } from "@heroicons/react/24/outline";
import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { toast } from "sonner";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getPagesShared } from "@/i18n/locales/pages/shared";

interface DocSection {
  id: string;
  title: string;
}

interface DocBodyProps {
  children: ReactNode;
  className?: string;
  /** Hide the on-this-page menu (short pages). */
  hideToc?: boolean;
}

/** Headings that start a section: the H4s every content page already uses. */
const HEADING_SELECTOR = "h2[data-doc-section], h3[data-doc-section], h4";
const WORDS_PER_MINUTE = 220;

const findScrollRoot = (node: HTMLElement | null): HTMLElement | null =>
  node?.closest<HTMLElement>(".main-scroll-column") ?? null;

/**
 * Long-form page body (terms, privacy, guides). It reads the section headings
 * the page already renders, gives each a stable anchor (`#s-3`), and adds an
 * on-this-page menu that follows the reader, a reading-progress line and a
 * copy-link button on every heading. Content stays plain children, so every
 * locale's copy keeps working unchanged.
 */
const DocBody = ({ children, className, hideToc = false }: DocBodyProps) => {
  const { locale } = useLocale();
  const shared = getPagesShared(locale);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollRef = useOptionalMainColumnScrollRef();
  const [sections, setSections] = useState<DocSection[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const copySectionLink = useCallback(
    async (id: string) => {
      hapticSelection();
      const url = `${window.location.origin}${window.location.pathname}#${id}`;

      try {
        await navigator.clipboard.writeText(url);
        toast.success(shared.sectionLinkCopied, { id: "doc-section-link" });
      } catch {
        // Clipboard blocked: the address bar still carries the hash.
      }

      window.history.replaceState(null, "", `#${id}`);
    },
    [shared.sectionLinkCopied]
  );

  // Collect headings after the content renders (and again when the locale
  // swaps the copy), and give each one an anchor and a copy-link button.
  useLayoutEffect(() => {
    const body = bodyRef.current;

    if (!body) {
      return;
    }

    const headings = [...body.querySelectorAll<HTMLElement>(HEADING_SELECTOR)];
    const next: DocSection[] = [];
    const cleanups: Array<() => void> = [];

    headings.forEach((heading, index) => {
      const id = `s-${index + 1}`;
      // Legal headings carry their own "3." prefix; the menu numbers rows
      // itself, so the prefix would show twice.
      const title = (heading.textContent?.trim() ?? "").replace(
        /^\d+[.)]\s*/,
        ""
      );

      heading.id = id;
      heading.classList.add("group/doc-heading", "relative", "scroll-mt-24");
      next.push({ id, title });

      if (heading.querySelector("[data-doc-anchor]")) {
        return;
      }

      const button = document.createElement("button");
      button.type = "button";
      button.dataset.docAnchor = "";
      button.setAttribute("aria-label", `${shared.copySectionLink}: ${title}`);
      button.className =
        "ml-2 inline-flex size-7 translate-y-0.5 items-center justify-center rounded-full align-middle text-text-secondary opacity-0 transition-opacity duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:opacity-100 group-hover/doc-heading:opacity-100";
      button.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="size-4"><path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"/></svg>';
      const onClick = () => void copySectionLink(id);
      button.addEventListener("click", onClick);
      heading.append(button);
      cleanups.push(() => {
        button.removeEventListener("click", onClick);
        button.remove();
      });
    });

    setSections(next);
    setMinutes(
      Math.max(
        1,
        Math.round(
          (body.textContent ?? "").split(/\s+/).filter(Boolean).length /
            WORDS_PER_MINUTE
        )
      )
    );

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [children, copySectionLink, shared.copySectionLink]);

  // Follow the reader: the active section is the last heading above the
  // upper third of the screen.
  useEffect(() => {
    const body = bodyRef.current;

    if (!body || sections.length === 0) {
      return;
    }

    const root = scrollRef?.current ?? findScrollRoot(body);
    const target: HTMLElement | Window = root ?? window;

    const update = () => {
      const viewportTop = root ? root.getBoundingClientRect().top : 0;
      const viewportHeight = root ? root.clientHeight : window.innerHeight;
      const line = viewportTop + viewportHeight * 0.3;
      let current: string | null = sections[0]?.id ?? null;

      for (const section of sections) {
        const heading = document.getElementById(section.id);

        if (heading && heading.getBoundingClientRect().top <= line) {
          current = section.id;
        }
      }

      setActiveId(current);

      const rect = body.getBoundingClientRect();
      const travelled = viewportTop + viewportHeight - rect.top;
      setProgress(
        Math.min(1, Math.max(0, travelled / Math.max(1, rect.height)))
      );
    };

    update();
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scrollRef, sections]);

  // A shared link with `#s-4` lands on that section once it exists. (On
  // phones the bar scrolls away: the app's own sticky bars own the top edge.)
  useEffect(() => {
    if (sections.length === 0 || !window.location.hash) {
      return;
    }

    const heading = document.getElementById(window.location.hash.slice(1));
    heading?.scrollIntoView({ block: "start" });
  }, [sections]);

  const jumpTo = (id: string) => {
    hapticSelection();
    setIsMenuOpen(false);
    window.history.replaceState(null, "", `#${id}`);
    // Wait for the menu to collapse: scrolling first lands past the heading
    // by the height of the list that is about to disappear.
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    });
  };

  const activeTitle =
    sections.find((section) => section.id === activeId)?.title ??
    sections[0]?.title ??
    "";
  const showToc = !hideToc && sections.length > 2;

  return (
    <div className={cn("relative", className)}>
      {showToc ? (
        <nav
          aria-label={shared.onThisPage}
          className="relative z-sticky border-border-default border-b bg-surface-raised/95 backdrop-blur-sm md:sticky md:top-0"
        >
          <button
            aria-expanded={isMenuOpen}
            className={cn(
              "flex min-h-12 w-full items-center gap-3 px-6 text-left md:px-8",
              FOCUS_RING_CLASS
            )}
            onClick={() => {
              hapticSelection();
              setIsMenuOpen((open) => !open);
            }}
            type="button"
          >
            <span className="shrink-0 font-semibold text-text-secondary text-xs">
              {shared.onThisPage}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-sm text-text-primary">
              {activeTitle}
            </span>
            <span className="hidden shrink-0 text-text-secondary text-xs sm:inline">
              {formatTranslation(shared.minRead, { count: minutes })}
            </span>
            <ChevronDownIcon
              aria-hidden
              className={cn(
                "size-icon-sm shrink-0 text-text-secondary transition-transform duration-150 ease-standard",
                isMenuOpen && "rotate-180"
              )}
            />
          </button>
          <span
            aria-hidden
            className="absolute bottom-0 left-0 h-0.5 bg-brand-500 transition-[width] duration-150 ease-standard"
            style={{ width: `${progress * 100}%` }}
          />
          {isMenuOpen ? (
            <ol className="max-h-[60vh] overflow-y-auto border-border-default border-t px-3 py-2 md:px-5">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <button
                    aria-current={section.id === activeId ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-sm transition-colors duration-150 ease-standard hover:bg-surface-hover",
                      section.id === activeId
                        ? "font-semibold text-text-primary"
                        : "text-text-secondary",
                      FOCUS_RING_CLASS
                    )}
                    onClick={() => jumpTo(section.id)}
                    type="button"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "w-5 shrink-0 text-xs tabular-nums",
                        section.id === activeId
                          ? "text-brand-text"
                          : "text-text-secondary"
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">{section.title}</span>
                    {section.id === activeId ? (
                      <span
                        aria-hidden
                        className="size-1.5 shrink-0 rounded-full bg-brand-500"
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
        </nav>
      ) : null}
      <div
        className={cn(
          "doc-body px-6 py-8 text-base text-text-secondary leading-relaxed md:px-8",
          "[&_h4:first-child]:mt-0 [&_h4]:mt-10 [&_h4]:mb-3 [&_h4]:font-semibold [&_h4]:text-lg [&_h4]:text-text-primary [&_h4]:leading-snug",
          "[&_li+li]:mt-2 [&_ol>li]:list-decimal [&_ol>li]:pl-1 [&_ol]:list-outside [&_ol]:pl-5 [&_ul>li]:list-disc [&_ul>li]:pl-1 [&_ul]:list-outside [&_ul]:pl-5",
          "[&_a]:font-medium [&_a]:text-brand-text [&_a]:underline-offset-2 hover:[&_a]:underline [&_b]:text-text-primary [&_strong]:text-text-primary"
        )}
        data-legal-body=""
        ref={bodyRef}
      >
        <div className="mx-auto max-w-[42rem]">{children}</div>
      </div>
    </div>
  );
};

export default memo(DocBody);
