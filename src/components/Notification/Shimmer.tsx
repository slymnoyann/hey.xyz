import {
  NOTIFICATION_FACES_CLASS,
  NOTIFICATION_HEADING_CLASS,
  NOTIFICATION_LEAD_CLASS,
  NOTIFICATION_ROW_CLASS,
  NOTIFICATION_ROW_FRAME_CLASS
} from "@/components/Notification/notificationSurface";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

/** What a usual inbox holds, so the grey rows look like one. No faces: words. */
const ROWS = [
  { faces: 5, hasPicture: true, lines: ["w-3/5", "w-11/12"] },
  { faces: 0, hasPicture: false, lines: ["w-2/5", "w-3/5"] },
  { faces: 1, hasPicture: false, lines: ["w-2/5"] },
  { faces: 3, hasPicture: true, lines: ["w-1/2", "w-4/5"] },
  { faces: 0, hasPicture: false, lines: ["w-2/5", "w-4/5"] },
  { faces: 1, hasPicture: false, lines: ["w-1/2", "w-11/12"] },
  { faces: 4, hasPicture: true, lines: ["w-3/5", "w-4/5"] },
  { faces: 1, hasPicture: false, lines: ["w-2/5"] }
];

/** The list before its first answer, on the measures of the real rows. */
const NotificationShimmer = () => (
  <div aria-busy="true" className="pb-1">
    <div className={NOTIFICATION_HEADING_CLASS}>
      <Skeleton className="my-0.5 h-4 w-14 rounded" />
    </div>
    {ROWS.map(({ faces, hasPicture, lines }, row) => (
      <div className={NOTIFICATION_ROW_CLASS} key={`notification-${row}`}>
        <div className={NOTIFICATION_ROW_FRAME_CLASS}>
          <div className={NOTIFICATION_LEAD_CLASS}>
            {faces ? (
              <span className="flex h-8 items-center justify-center">
                <Skeleton className="size-icon-lg rounded-full md:size-icon-xl" />
              </span>
            ) : (
              <Skeleton className="size-9 rounded-avatar md:size-11" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            {faces ? (
              <div className={cn(NOTIFICATION_FACES_CLASS, "mb-2")}>
                {Array.from({ length: faces }, (_, face) => (
                  <Skeleton
                    className="size-8 rounded-avatar"
                    key={`face-${face}`}
                  />
                ))}
              </div>
            ) : null}
            <div className="space-y-0.5">
              {lines.map((width) => (
                <div
                  className="flex h-[1lh] items-center text-base"
                  key={width}
                >
                  <Skeleton className={cn("h-3.5 rounded", width)} />
                </div>
              ))}
            </div>
          </div>
          {hasPicture ? (
            <Skeleton className="size-14 shrink-0 rounded-well" />
          ) : null}
        </div>
      </div>
    ))}
  </div>
);

export default NotificationShimmer;
