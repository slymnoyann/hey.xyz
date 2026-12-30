import {
  ChatBubbleOvalLeftIcon,
  UserPlusIcon
} from "@heroicons/react/24/solid";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import cn from "@/helpers/cn";

const ALERTS = [
  { className: "", delay: "250ms", Icon: LikeIcon, line: "w-2/3" },
  {
    className: "mx-3 opacity-80",
    delay: "350ms",
    Icon: ChatBubbleOvalLeftIcon,
    line: "w-1/2"
  },
  {
    className: "mx-6 opacity-50",
    delay: "450ms",
    Icon: UserPlusIcon,
    line: "w-3/5"
  }
];

/** The top of a phone, running behind the text, as Hey alerts land on it. */
const WebPushArt = () => (
  <div aria-hidden className="h-56 overflow-hidden px-7 pt-8">
    <div className="h-72 rounded-t-[2.25rem] border-2 border-brand-400/60 border-b-0 bg-linear-to-b from-brand-500 via-brand-700 to-brand-950 bg-origin-border px-4 pt-3">
      <span className="mx-auto mb-4 block h-4 w-16 rounded-full bg-black/25" />
      <div className="space-y-2">
        {ALERTS.map(({ Icon, className, delay, line }) => (
          <div className={className} key={delay}>
            <div
              className="prompt-drop flex items-center gap-3 rounded-control bg-white p-2.5 shadow-elevated"
              style={{ animationDelay: delay }}
            >
              <img
                alt=""
                className="size-7 shrink-0"
                height={28}
                src="/logo-icon.png"
                width={28}
              />
              <span className="min-w-0 flex-1 space-y-1.5">
                <span
                  className={cn("block h-2 rounded-full bg-black/25", line)}
                />
                <span className="block h-2 w-5/6 rounded-full bg-brand-600/10" />
              </span>
              <Icon className="size-icon-lg shrink-0 text-brand-500" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default WebPushArt;
