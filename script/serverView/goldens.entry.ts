/**
 * Golden values from the app's own helpers, for serverViewFill.test.php: the
 * PHP twins must return exactly these.
 */
import { TRANSFORMS } from "@/data/constants";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import imageKit from "@/helpers/imageKit";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import type { AccountFragment } from "@/indexer/generated";
import { shapeKey } from "../serverViewTemplate.mjs";

const URLS = [
  "lens://c486e921c4dcf50641d40b1362574b222d8283c028dae0fdcdd65213777705b9",
  "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "https://ik.imagekit.io/lens/tr:w-100,h-100/abc.webp",
  "https://ik.imagekit.io/lens/abc_123.webp",
  "https://static.hey.xyz/images/default.png",
  "ar://abcdef",
  ""
];

const walk = (node: unknown, accounts: AccountFragment[]): void => {
  if (!node || typeof node !== "object") {
    return;
  }

  if ((node as { __typename?: string }).__typename === "Account") {
    accounts.push(node as AccountFragment);
  }

  for (const value of Object.values(node)) {
    walk(value, accounts);
  }
};

export const buildGoldens = (fixtures: unknown[]) => {
  const accounts: AccountFragment[] = [];
  const shapes: Record<string, string> = {};

  for (const fixture of fixtures) {
    walk(fixture, accounts);

    const items: unknown[] = [];
    const collect = (node: unknown): void => {
      if (!node || typeof node !== "object") {
        return;
      }
      const record = node as Record<string, unknown>;
      const list =
        (record.posts as { items?: unknown[] })?.items ??
        (record.postReferences as { items?: unknown[] })?.items;
      if (Array.isArray(list)) {
        items.push(...list);
      }
      for (const value of Object.values(record)) {
        collect(value);
      }
    };
    collect(fixture);

    for (const item of items) {
      shapes[(item as { id: string }).id] = shapeKey(item);
    }
  }

  const transforms = Object.values(TRANSFORMS);

  return {
    accounts: accounts.map((account) => ({
      account,
      avatar: getAvatar(account, TRANSFORMS.AVATAR_SMALL),
      ...getAccount(account)
    })),
    imageKit: URLS.flatMap((url) =>
      ["", ...transforms].map((transform) => ({
        out: imageKit(sanitizeDStorageUrl(url), transform),
        transform,
        url
      }))
    ),
    shapes
  };
};
