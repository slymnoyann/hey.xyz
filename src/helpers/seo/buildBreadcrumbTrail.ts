import { SITE_URL } from "@/data/constants";
import getAccount from "@/helpers/getAccount";
import getPostData from "@/helpers/getPostData";
import { getGroupPath } from "@/helpers/groupSlugs";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { isRepost } from "@/helpers/postHelpers";
import { buildCanonicalUrl } from "@/helpers/seo/buildPageMeta";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

interface BreadcrumbTrailItem {
  name: string;
  path: string;
  url: string;
}

export const breadcrumbListId = (canonicalUrl: string): string =>
  `${canonicalUrl}#breadcrumb`;

export const toBreadcrumbListElement = (items: BreadcrumbTrailItem[]) =>
  items.map((item, index) => ({
    "@type": "ListItem" as const,
    item: item.url,
    name: item.name,
    position: index + 1
  }));

const homeTrailItem = (): BreadcrumbTrailItem => ({
  name: "Hey",
  path: "/",
  url: SITE_URL
});

export const buildSimpleBreadcrumbTrail = (
  name: string,
  path: string
): BreadcrumbTrailItem[] => [
  homeTrailItem(),
  {
    name,
    path,
    url: buildCanonicalUrl(path)
  }
];

export const buildPostBreadcrumbTrail = ({
  authorLink,
  authorName,
  canonicalPath,
  groupAddress,
  groupName,
  pageName
}: {
  authorLink: string;
  authorName: string;
  canonicalPath: string;
  groupAddress?: string;
  groupName?: string;
  pageName: string;
}): BreadcrumbTrailItem[] => {
  const mid =
    groupAddress && groupName
      ? {
          name: groupName,
          path: getGroupPath(groupAddress),
          url: buildCanonicalUrl(getGroupPath(groupAddress))
        }
      : {
          name: authorName,
          path: authorLink,
          url: buildCanonicalUrl(authorLink)
        };

  return [
    homeTrailItem(),
    mid,
    {
      name: pageName,
      path: canonicalPath,
      url: buildCanonicalUrl(canonicalPath)
    }
  ];
};

const resolvePostGroupTrail = (
  post: PostFragment
): { address: string; name: string } | undefined => {
  const group = post.feed?.group;
  const address = group?.address?.toString().trim();

  if (!address || !/^0x[a-fA-F0-9]{40}$/i.test(address)) {
    return undefined;
  }

  return {
    address,
    name: group?.metadata?.name?.trim() || "Community"
  };
};

export const resolvePostBreadcrumbTrail = (
  post: AnyPostFragment,
  canonicalPath: string
): BreadcrumbTrailItem[] => {
  const targetPost = isRepost(post) ? post.repostOf : post;
  const accountInfo = getAccount(targetPost.author);
  const postData = getPostData(targetPost.metadata);
  const plainContent = postData?.content
    ? markdownToPlainText(postData.content)
    : "";
  const headline = plainContent
    ? truncatePlainTextForShare(plainContent, 110)
    : `Post by ${accountInfo.username}`;
  const group = resolvePostGroupTrail(targetPost as PostFragment);

  return buildPostBreadcrumbTrail({
    authorLink: accountInfo.link,
    authorName: accountInfo.name,
    canonicalPath,
    groupAddress: group?.address,
    groupName: group?.name,
    pageName: truncatePlainTextForShare(headline, 60)
  });
};
