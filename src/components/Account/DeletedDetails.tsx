import Slug from "@/components/Shared/Slug";
import Image from "@/components/Shared/UI/Image";
import { STATIC_IMAGES_URL } from "@/data/constants";
import getAccount from "@/helpers//getAccount";
import cn from "@/helpers/cn";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import type { AccountFragment } from "@/indexer/generated";
import {
  PROFILE_AVATAR_OVERLAP_CLASS,
  PROFILE_DETAILS_CLASS
} from "./profileLayout";

interface DeletedDetailsProps {
  account: AccountFragment;
}

const DeletedDetails = ({ account }: DeletedDetailsProps) => {
  const { name, username } = getAccount(account);

  return (
    <div className={PROFILE_DETAILS_CLASS}>
      <div className={PROFILE_AVATAR_OVERLAP_CLASS}>
        <Image
          alt=""
          className={cn(
            "size-24",
            SURFACE_WELL_CLASS,
            "ring-2 ring-white sm:size-28 dark:ring-surface-raised"
          )}
          height={112}
          src={`${STATIC_IMAGES_URL}/suspended.png`}
          width={112}
        />
      </div>
      <div className="mt-3 space-y-1">
        <p className="truncate font-bold text-lg leading-tight sm:text-2xl">
          {name}
        </p>
        <Slug
          className="text-sm text-text-secondary"
          prefix="@"
          slug={username}
        />
      </div>
    </div>
  );
};

export default DeletedDetails;
