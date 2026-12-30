import {
  GroupBannedAccountsOrderBy,
  type GroupBannedAccountsRequest,
  PageSize
} from "@/indexer/generated";

export const buildGroupBannedAccountsRequest = (
  groupAddress: string
): GroupBannedAccountsRequest => ({
  group: groupAddress,
  orderBy: GroupBannedAccountsOrderBy.LastBanned,
  pageSize: PageSize.Fifty
});
