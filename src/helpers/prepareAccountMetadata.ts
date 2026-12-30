import type {
  AccountOptions,
  MetadataAttribute
} from "@lens-protocol/metadata";
import { MetadataAttributeType as LensAttributeType } from "@lens-protocol/metadata";
import trimify from "@/helpers//trimify";
import { MetadataAttributeType as GraphqlAttributeType } from "@/indexer/generated";

const GRAPHQL_TO_LENS_ATTRIBUTE_TYPE: Record<
  GraphqlAttributeType,
  LensAttributeType
> = {
  [GraphqlAttributeType.Boolean]: LensAttributeType.BOOLEAN,
  [GraphqlAttributeType.Date]: LensAttributeType.DATE,
  [GraphqlAttributeType.Json]: LensAttributeType.JSON,
  [GraphqlAttributeType.Number]: LensAttributeType.NUMBER,
  [GraphqlAttributeType.String]: LensAttributeType.STRING
};

type ExistingAttribute = {
  key: string;
  type: string;
  value: string;
};

type ExistingMetadata = {
  name?: string | null;
  bio?: string | null;
  picture?: string | null;
  coverPicture?: string | null;
  attributes?: ExistingAttribute[] | null;
};

type HasMetadata = {
  metadata?: ExistingMetadata | null;
};

interface PrepareAccountMetadataInput {
  attributes: Record<string, string | undefined>;
  name?: string;
  bio?: string;
  picture?: string | undefined;
  coverPicture?: string | undefined;
}

const isValidMetadataUri = (uri: string | null | undefined): uri is string => {
  if (!uri || typeof uri !== "string") {
    return false;
  }
  const t = uri.trim();
  return t.length >= 6;
};

const prepareAccountMetadata = (
  current: HasMetadata,
  input: PrepareAccountMetadataInput
): AccountOptions => {
  const { name, bio, picture, coverPicture, attributes: attrs } = input;

  const prevAttrs =
    current.metadata?.attributes?.map(
      ({ key, type, value }) =>
        ({
          key,
          type:
            GRAPHQL_TO_LENS_ATTRIBUTE_TYPE[type as GraphqlAttributeType] ??
            LensAttributeType.STRING,
          value
        }) as MetadataAttribute
    ) ?? [];

  const keysToDelete = new Set(
    Object.entries(attrs)
      .filter(([, v]) => v === undefined)
      .map(([key]) => key)
  );

  const newAttrs: MetadataAttribute[] = Object.entries(attrs)
    .filter(([, v]) => v !== undefined)
    .map(([key, value]) => ({
      key,
      type: LensAttributeType.STRING,
      value: value as string
    }));

  // A field the form sent empty was cleared on purpose; only one it did not
  // send at all keeps the saved value.
  const finalName =
    name === undefined
      ? current.metadata?.name || undefined
      : name || undefined;
  const finalBio =
    bio === undefined ? current.metadata?.bio || undefined : bio || undefined;

  const mergedByKey = new Map<string, MetadataAttribute>(
    prevAttrs.filter((a) => !keysToDelete.has(a.key)).map((a) => [a.key, a])
  );

  for (const a of newAttrs) {
    mergedByKey.set(a.key, a);
  }
  const mergedAttrs = Array.from(mergedByKey.values());

  const nextPicture = picture ?? current.metadata?.picture ?? undefined;
  const nextCover = coverPicture ?? current.metadata?.coverPicture ?? undefined;

  const attrsOut = mergedAttrs.filter(
    (a) => a.key !== "" && Boolean(trimify(a.value))
  );

  return {
    ...(finalName ? { name: finalName } : {}),
    ...(finalBio ? { bio: finalBio } : {}),
    ...(attrsOut.length > 0 ? { attributes: attrsOut } : {}),
    ...(isValidMetadataUri(nextCover)
      ? { coverPicture: nextCover.trim() }
      : {}),
    ...(isValidMetadataUri(nextPicture) ? { picture: nextPicture.trim() } : {})
  };
};

export default prepareAccountMetadata;
