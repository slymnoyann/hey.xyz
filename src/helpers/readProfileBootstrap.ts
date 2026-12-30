import { LENS_NAMESPACE } from "@/data/constants";
import {
  type AccountFragment,
  MetadataAttributeType
} from "@/indexer/generated";

export interface ProfileBootstrapAttribute {
  key?: string;
  value?: string;
}

export interface ProfileBootstrapFounderGroup {
  address?: string;
  icon?: string;
  name?: string;
  owner?: string;
}

interface ProfileBootstrap {
  address?: string;
  /** Communities this account owns; present (possibly empty) when SSR fetched them. */
  founderGroups?: ProfileBootstrapFounderGroup[];
  attributes?: ProfileBootstrapAttribute[];
  bio?: string;
  coverPicture?: string;
  createdAt?: string;
  followers?: number;
  following?: number;
  name?: string;
  owner?: string;
  picture?: string;
  /** Pinned when the document was made; the chain decides what is shown. */
  pinnedPostId?: string;
  posts?: number;
  username?: string;
}

const HANDLE_PATTERN = /^[a-zA-Z0-9_]{1,26}$/;

/**
 * Public fields already fetched by profile HTML. Not an Apollo write: follow
 * rules and logged-in operations still come from AccountQuery.
 */
export const toProfileBootstrapAccount = (
  bootstrap: ProfileBootstrap | null
): AccountFragment | null => {
  const address = bootstrap?.address?.trim();

  if (!bootstrap || !address) {
    return null;
  }

  const localName = bootstrap.username?.replace(/^@/, "").trim() ?? "";
  const hasHandle = HANDLE_PATTERN.test(localName);
  const attributes = (bootstrap.attributes ?? []).flatMap((attribute) => {
    const key = attribute.key?.trim();
    const value = attribute.value?.trim();

    if (!key || !value) {
      return [];
    }

    return [
      {
        __typename: "MetadataAttribute" as const,
        key,
        type: MetadataAttributeType.String,
        value
      }
    ];
  });

  return {
    __typename: "Account",
    address,
    createdAt: bootstrap.createdAt,
    metadata: {
      __typename: "AccountMetadata",
      attributes,
      bio: bootstrap.bio ?? null,
      coverPicture: bootstrap.coverPicture ?? null,
      id: address,
      name: bootstrap.name ?? null,
      picture: bootstrap.picture ?? null
    },
    owner: bootstrap.owner,
    username: hasHandle
      ? {
          __typename: "Username",
          id: `${address}:${localName}`,
          localName,
          namespace: LENS_NAMESPACE,
          value: `${LENS_NAMESPACE}${localName}`
        }
      : null
  } as AccountFragment;
};

export const readProfileBootstrap = (route: {
  address?: string;
  username?: string;
}): ProfileBootstrap | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const node = document.getElementById("__HEY_PROFILE_BOOTSTRAP__");

  if (!(node instanceof HTMLScriptElement) || !node.textContent?.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(node.textContent) as ProfileBootstrap;
    const routeUsername = route.username?.trim().toLowerCase();
    const routeAddress = route.address?.trim().toLowerCase();
    const bootstrapUsername = parsed.username?.trim().toLowerCase();
    const bootstrapAddress = parsed.address?.trim().toLowerCase();

    if (
      routeUsername &&
      bootstrapUsername &&
      routeUsername !== bootstrapUsername
    ) {
      return null;
    }

    if (routeAddress && bootstrapAddress && routeAddress !== bootstrapAddress) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};
