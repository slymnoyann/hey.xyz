import { AvatarImage } from "@/components/Shared/UI/Image";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import {
  type AccountRowAvatarSize,
  accountRowAvatarDimensions,
  useAccountRowContext
} from "./context";

interface AvatarProps {
  size?: AccountRowAvatarSize;
}

const Avatar = ({ size = "md" }: AvatarProps) => {
  const { account } = useAccountRowContext();
  const dimensions = accountRowAvatarDimensions[size];

  return (
    <span
      className={cn(
        dimensions.className,
        "relative inline-flex shrink-0 overflow-hidden rounded-avatar bg-surface-inset",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-avatar after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"
      )}
    >
      <AvatarImage
        alt=""
        className="size-full rounded-avatar bg-surface-inset"
        height={dimensions.size}
        loading="lazy"
        src={getAvatar(account)}
        width={dimensions.size}
      />
    </span>
  );
};

export default Avatar;
