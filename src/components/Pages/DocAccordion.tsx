import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { memo, type ReactNode } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";

interface DocAccordionItem {
  answer: ReactNode;
  question: string;
}

/**
 * Questions a reader scans for, answers they open. Built on `<details>` so it
 * works without JavaScript, with the keyboard and in find-in-page.
 */
const DocAccordion = ({
  defaultOpenFirst = true,
  items
}: {
  defaultOpenFirst?: boolean;
  items: DocAccordionItem[];
}) => (
  <div className="divide-y divide-border-default overflow-hidden rounded-control border border-border-default">
    {items.map((item, index) => (
      <details
        className="group/faq bg-surface-raised [&_summary::-webkit-details-marker]:hidden"
        key={item.question}
        open={defaultOpenFirst && index === 0}
      >
        <summary
          className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 font-medium text-text-primary transition-colors duration-150 ease-standard hover:bg-surface-hover"
          onClick={() => hapticSelection()}
        >
          <span className="min-w-0 flex-1 leading-snug">{item.question}</span>
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-icon-sm shrink-0 text-text-secondary transition-transform duration-150 ease-standard group-open/faq:rotate-180"
            )}
          />
        </summary>
        <div className="px-4 pb-4 text-text-secondary leading-relaxed">
          {item.answer}
        </div>
      </details>
    ))}
  </div>
);

export default memo(DocAccordion);
