import type { FieldPolicy } from '@apollo/client';
import { InMemoryCache } from '@apollo/client';
import result from '../../possible-types';
import { isProfileRepliesPostsRequest } from '../helpers/isProfileRepliesPostsRequest';
import createCursorFieldPolicy from './createCursorFieldPolicy';
import sanitizePostStatFieldPolicy from './sanitizePostStatFieldPolicy';

const publicationTypePolicy = {
  fields: {
    feed: { merge: true },
    // Single stats entity per post: feed/detail always request
    // includeModeratorFlagged: false (see HEY_POST_STATS_REQUEST).
    stats: { keyArgs: false as const, merge: true }
  },
  keyFields: ["id"] as const
};

/**
 * Feed/detail and notification queries request media with different transform
 * args (e.g. item(width: 1000) vs notification width 100). Media objects are
 * unnormalized, so a plain array replace drops the other screen's field
 * variants, leaves the watched feed query with an incomplete cache diff and
 * forces Apollo into a cursor-less network refetch that resets the feed to
 * page one mid-scroll. Merging attachment entries pairwise keeps every
 * variant in the cache.
 */
const mergeMediaArrayFieldPolicy: FieldPolicy = {
  merge(existing, incoming, { mergeObjects }) {
    if (
      !Array.isArray(existing) ||
      !Array.isArray(incoming) ||
      existing.length !== incoming.length
    ) {
      return incoming;
    }

    return incoming.map((item, index) => {
      const previous = existing[index];

      if (
        item &&
        previous &&
        typeof item === "object" &&
        typeof previous === "object"
      ) {
        return mergeObjects(previous, item);
      }

      return item;
    });
  }
};

const attachmentsMetadataPolicy = {
  fields: {
    attachments: mergeMediaArrayFieldPolicy
  }
};

/**
 * A fresh cache with the app's type policies. The browser uses one for its
 * lifetime (the default export); a server render builds one per request, so
 * one visitor's data can never reach another response.
 */
export const createCache = () =>
  new InMemoryCache({
  possibleTypes: result.possibleTypes,
  typePolicies: {
    Account: {
      fields: {
        metadata: { merge: true },
        username: { merge: true }
      },
      keyFields: ["address"]
    },
    // AccountStats has no id; FullAccount and AccountStats queries request
    // different field sets. Merge instead of replace so hover-preview writes
    // do not wipe feedStats from the profile page query (Apollo warning #15).
    AccountStats: {
      fields: {
        feedStats: { merge: true },
        graphFollowStats: { merge: true }
      },
      keyFields: false,
      merge: true
    },
    AccountFeedsStats: {
      keyFields: false,
      merge: true
    },
    AccountGraphsFollowStats: {
      keyFields: false,
      merge: true
    },
    App: {
      fields: {
        metadata: { merge: true }
      },
      keyFields: ["address"]
    },
    AppMetadata: {
      keyFields: false,
      merge: true
    },
    AccountMetadata: {
      keyFields: false,
      merge: true
    },
    ImageMetadata: {
      keyFields: ["id"],
      fields: {
        attachments: mergeMediaArrayFieldPolicy,
        image: { merge: true }
      }
    },
    ArticleMetadata: attachmentsMetadataPolicy,
    AudioMetadata: {
      fields: {
        attachments: mergeMediaArrayFieldPolicy,
        audio: { merge: true }
      }
    },
    CheckingInMetadata: attachmentsMetadataPolicy,
    EmbedMetadata: attachmentsMetadataPolicy,
    EventMetadata: attachmentsMetadataPolicy,
    LinkMetadata: attachmentsMetadataPolicy,
    LivestreamMetadata: attachmentsMetadataPolicy,
    MintMetadata: attachmentsMetadataPolicy,
    SpaceMetadata: attachmentsMetadataPolicy,
    ThreeDMetadata: attachmentsMetadataPolicy,
    TransactionMetadata: attachmentsMetadataPolicy,
    VideoMetadata: {
      fields: {
        attachments: mergeMediaArrayFieldPolicy,
        video: { merge: true }
      }
    },
    // Media objects are fetched with different transform args by different
    // screens (feed/detail width 1000, notifications width 100). They must
    // merge instead of replace, otherwise prefetching a post drops the feed's
    // cover/item variants, makes the feed query's cache diff incomplete and
    // triggers a cursor-less refetch that truncates the paginated list.
    MediaAudio: {
      keyFields: false,
      merge: true
    },
    MediaImage: {
      keyFields: false,
      merge: true
    },
    MediaVideo: {
      keyFields: false,
      merge: true
    },
    AccountManager: { keyFields: ["manager"] },
    // Suggested groups write a 100px icon. The group page writes description,
    // a 350px icon, and a cover. GroupMetadata has no id, so Apollo warns
    // unless the two shapes merge.
    Group: {
      fields: {
        metadata: { merge: true }
      },
      keyFields: ["address"]
    },
    GroupMetadata: {
      keyFields: false,
      merge: true
    },
    LoggedInPostOperations: { keyFields: ["id"] },
    Post: publicationTypePolicy,
    // Feed writes PostRule without `config`; detail writes RawKeyValue[].
    // Replace is intentional — without a merge policy Apollo warns (#15).
    PostRule: {
      fields: {
        config: {
          merge: (_existing, incoming) => incoming
        }
      },
      keyFields: ["id"]
    },
    PostFeedInfo: { keyFields: ["address"], merge: true },
    // `PostFeedInfo.group` is serialized without an `id`, so Apollo needs an
    // address key here or every feed write warns (#15) and drops the group
    // metadata from the normalized cache.
    PostGroupInfo: { keyFields: ["address"], merge: true },
    PostStats: {
      fields: {
        bookmarks: sanitizePostStatFieldPolicy,
        collects: sanitizePostStatFieldPolicy,
        comments: sanitizePostStatFieldPolicy,
        quotes: sanitizePostStatFieldPolicy,
        reactions: {
          keyArgs: ["request", ["type"]],
          ...sanitizePostStatFieldPolicy
        },
        reposts: sanitizePostStatFieldPolicy,
        tips: sanitizePostStatFieldPolicy
      },
      merge: true
    },
    Quote: publicationTypePolicy,
    // Intentionally replace reactions on network updates. Client-side reaction
    // filtering must not patch this field.
    ReactionNotification: {
      fields: {
        reactions: {
          merge: (_existing, incoming) => incoming
        }
      }
    },
    NotificationAccountPostReaction: {
      keyFields: false,
      merge: true
    },
    Repost: publicationTypePolicy,
    Username: {
      keyFields: ["id"]
    },
    Query: {
      fields: {
        // Resolve `post(request: { post: <numeric id> })` from the normalized
        // Post entity so id-based reads never need a network round trip.
        // Slug-based lookups fall through to the network (and must not match
        // `Post:<slug>` via canRead).
        post: {
          read(existing, { args, canRead, toReference }) {
            if (existing !== undefined) {
              return existing;
            }

            const requested = (
              args as { request?: { post?: string } } | null
            )?.request?.post;

            if (!requested) {
              return existing;
            }

            // Slug lookups must not resolve `Post:<slug>` — only numeric Lens
            // ids (uint256 decimal). Otherwise a feed entity can satisfy
            // `post(request: { post: slug })` with incomplete fields.
            if (!/^\d{20,}$/.test(requested)) {
              return existing;
            }

            const postRef = toReference({ __typename: "Post", id: requested });

            if (canRead(postRef)) {
              return postRef;
            }

            const repostRef = toReference({
              __typename: "Repost",
              id: requested
            });

            return canRead(repostRef) ? repostRef : existing;
          }
        },
        accountsAvailable: createCursorFieldPolicy([
          "request",
          ["hiddenFilter", "includeOwned", "managedBy", "pageSize"]
        ]),
        accountsBlocked: createCursorFieldPolicy([
          "request",
          ["filter", "pageSize"]
        ]),
        accountManagers: createCursorFieldPolicy([
          "request",
          ["filter", "pageSize"]
        ]),
        accounts: createCursorFieldPolicy(["request", ["filter", "orderBy"]]),
        accountStats: {
          keyArgs: ["request", ["account"]],
          merge: true
        },
        adminsFor: createCursorFieldPolicy(["request", ["address"]]),
        authenticatedSessions: createCursorFieldPolicy([
          "request",
          ["filter", "pageSize"]
        ]),
        followers: createCursorFieldPolicy(["request", ["account"]]),
        followersYouKnow: createCursorFieldPolicy([
          "request",
          ["filter", "observer", "orderBy", "pageSize", "target"]
        ]),
        following: createCursorFieldPolicy(["request", ["account"]]),
        groupBannedAccounts: createCursorFieldPolicy([
          "request",
          ["group", "orderBy", "pageSize"]
        ]),
        // Include filter so member search (localNameQuery) is not served from
        // the unfiltered groupMembers cache entry.
        groupMembers: createCursorFieldPolicy([
          "request",
          ["filter", "group"]
        ]),
        groupMembershipRequests: createCursorFieldPolicy([
          "request",
          ["group", "orderBy", "pageSize"]
        ]),
        groups: createCursorFieldPolicy(["request", ["filter", "pageSize"]]),
        mlAccountRecommendations: createCursorFieldPolicy([
          "request",
          ["account", "pageSize", "shuffle"]
        ]),
        notifications: createCursorFieldPolicy(["request", ["filter", "pageSize"]]),
        postBookmarks: createCursorFieldPolicy(["request", ["filter", "pageSize"]]),
        postReactions: createCursorFieldPolicy([
          "request",
          ["post", "filter"]
        ]),
        // Include pageSize so TEN/FIFTY (and fetchMore) do not share one list
        // entry — omitting it made post detail comments look "caught up" after
        // the first Ten page when a Fifty cache (or wrong next) was reused.
        postReferences: createCursorFieldPolicy([
          "request",
          [
            "pageSize",
            "referencedPost",
            "referenceTypes",
            "relevancyFilter",
            "visibilityFilter"
          ]
        ]),
        posts: createCursorFieldPolicy(["request", ["filter", "pageSize"]], {
          // Home / profile Feed keep deep scroll on soft refresh.
          // Profile Replies always replace so the list starts at the latest.
          preserveListOnCursorlessRefresh: (args) =>
            !isProfileRepliesPostsRequest(args)
        }),
        timeline: createCursorFieldPolicy(["request", ["account"]], {
          preserveListOnCursorlessRefresh: true
        }),
        timelineHighlights: createCursorFieldPolicy(["request", ["account"]], {
          preserveListOnCursorlessRefresh: true
        }),
        usernames: createCursorFieldPolicy(["request", ["filter", "pageSize"]]),
        whoExecutedActionOnPost: createCursorFieldPolicy([
          "request",
          ["filter", "orderBy", "pageSize", "post"]
        ]),
        whoReferencedPost: createCursorFieldPolicy([
          "request",
          ["post", "referenceTypes"]
        ])
      }
    }
  }
});

const cache = createCache();

export default cache;
