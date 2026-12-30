import { useMemo } from "react";
import { buildGroupSharePayload } from "@/helpers/buildGroupSharePayload";
import { useLocale } from "@/hooks/useLocale";
import useShareChannels from "@/hooks/useShareChannels";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { GroupFragment } from "@/indexer/generated";

const useShareGroup = (group: GroupFragment) => {
  const { locale } = useLocale();
  const copy = useMemo(
    () => resolveSuggestedGroupCopy(group.address, locale),
    [group.address, locale]
  );
  const payload = useMemo(
    () => buildGroupSharePayload(group, copy),
    [group, copy]
  );

  return useShareChannels(payload, { target: "group" });
};

export default useShareGroup;
