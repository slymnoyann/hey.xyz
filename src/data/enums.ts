export enum HomeFeedType {
  ALL_POSTS = "ALL_POSTS",
  FOLLOWING = "FOLLOWING",
  HIGHLIGHTS = "HIGHLIGHTS"
}

export enum AccountFeedType {
  Collects = "COLLECTS",
  Feed = "FEED",
  Media = "MEDIA",
  Replies = "REPLIES"
}

export enum NotificationFeedType {
  All = "ALL",
  PostActions = "POST_ACTIONS",
  Comments = "COMMENTS",
  Likes = "LIKES",
  Mentions = "MENTIONS",
  Tips = "TIPS"
}

export enum GroupsFeedType {
  Managed = "MANAGED",
  Member = "MEMBER"
}

/** Tabs on a single group page (mirrors profile Feed / Replies / Media). */
export enum GroupProfileFeedType {
  Feed = "FEED",
  Media = "MEDIA",
  Replies = "REPLIES"
}

export enum Status {
  Success = "success",
  Error = "error"
}
