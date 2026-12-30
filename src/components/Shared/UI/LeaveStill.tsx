import { Component, createRef, type ReactNode } from "react";
import { useIsDialogLeaving } from "@/components/Shared/UI/DialogPresence";
import cn from "@/helpers/cn";
import { takeStill } from "@/helpers/takeStill";

/** Placeholders, each of which can turn into content at any moment. */
const LOADING_SELECTOR = '[aria-busy="true"], .shimmer';

interface LeaveStillProps {
  children: ReactNode;
  className?: string;
  /** Only for content that is still loading; the rest leaves as it is. */
  ifLoading?: boolean;
}

interface StillFrameProps extends LeaveStillProps {
  isLeaving: boolean;
}

type PlaceStill = ReturnType<typeof takeStill>;

class StillFrame extends Component<StillFrameProps, { hasStill: boolean }> {
  public state = { hasStill: false };

  private readonly liveRef = createRef<HTMLDivElement>();

  private placeStill: PlaceStill | null = null;

  /** The last moment the old content is on the page, whatever emptied it. */
  public getSnapshotBeforeUpdate({ isLeaving }: StillFrameProps): null {
    const live = this.liveRef.current;

    if (
      live &&
      this.props.isLeaving &&
      !isLeaving &&
      !(this.props.ifLoading && !live.querySelector(LOADING_SELECTOR))
    ) {
      this.placeStill = takeStill(live);
    }

    return null;
  }

  public componentDidUpdate({ isLeaving }: StillFrameProps) {
    if (this.props.isLeaving && !isLeaving && this.placeStill) {
      this.setState({ hasStill: true });
    }
  }

  private readonly handleStillFrame = (frame: HTMLDivElement | null) => {
    if (frame) {
      this.placeStill?.(frame);
    }
  };

  public render() {
    const { children, className, ifLoading, isLeaving } = this.props;
    const isStill = this.state.hasStill || (isLeaving && !ifLoading);

    return isStill ? (
      <div
        className={cn("t-still", className)}
        key="still"
        ref={this.handleStillFrame}
      />
    ) : (
      <div className={className} key="live" ref={this.liveRef}>
        {children}
      </div>
    );
  }
}

/**
 * For dialog content that is emptied by the tap that closes it: a post that was
 * sent, settings that were thrown away. The content itself goes at once, and
 * what leaves the screen with the dialog is a still of it.
 *
 * Holding the live content instead is not only a matter of looks: a composer
 * kept alive for the leave saves its emptied text over the draft it just saved.
 */
const LeaveStill = (props: LeaveStillProps) => (
  <StillFrame {...props} isLeaving={useIsDialogLeaving()} />
);

export default LeaveStill;
