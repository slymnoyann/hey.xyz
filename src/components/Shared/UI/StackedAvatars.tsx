import { memo } from "react";
import { AvatarImage } from "@/components/Shared/UI/Image";
import useAvatarGroupHover from "@/hooks/useAvatarGroupHover";

interface StackedAvatarItem {
  key: string;
  src: string;
}

interface StackedAvatarsProps {
  avatars?: string[];
  items?: StackedAvatarItem[];
  limit?: number;
}

const StackedAvatars = ({ avatars, items, limit }: StackedAvatarsProps) => {
  const { rootRef, setShifts } = useAvatarGroupHover();
  const resolvedItems =
    items ??
    avatars?.map((src, index) => ({
      key: src || String(index),
      src
    }));

  if (!resolvedItems?.length) {
    return null;
  }

  return (
    <div
      className="t-avatar-group flex -space-x-1"
      onMouseLeave={() => setShifts(null, "out")}
      ref={rootRef}
    >
      {resolvedItems.slice(0, limit).map((item, index) => (
        <span
          className="t-avatar"
          key={item.key}
          onMouseEnter={() => setShifts(index, "in")}
        >
          <AvatarImage
            alt=""
            className="size-5 rounded-avatar ring-2 ring-surface-raised"
            decoding="sync"
            height={20}
            loading="eager"
            priority
            src={item.src}
            width={20}
          />
        </span>
      ))}
    </div>
  );
};

export default memo(StackedAvatars);
