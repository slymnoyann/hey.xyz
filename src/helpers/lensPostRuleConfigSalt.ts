import {
  type Hex,
  isHex,
  keccak256,
  padHex,
  size,
  stringToBytes,
  toHex
} from "viem";
import type { PostRuleFragment } from "@/indexer/generated";

const BYTES32_HEX_REGEX = /^0x[a-fA-F0-9]{64}$/;
const BASE64_RULE_ID_REGEX = /^[A-Za-z0-9+/_-]+=*$/;

const PARAM__CONFIG_SALT = keccak256(
  stringToBytes("lens.param.configSalt")
) as Hex;

const CONFIG_SALT_KEY_ALIASES = new Set([
  PARAM__CONFIG_SALT.toLowerCase(),
  "config_salt",
  "configsalt",
  "lens.param.configsalt"
]);

const decodeBase64Utf8 = (value: string): string | null => {
  try {
    return atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return null;
  }
};

const readConfigSaltFromEncodedRuleId = (ruleId: string): Hex | null => {
  if (!BASE64_RULE_ID_REGEX.test(ruleId)) {
    return null;
  }

  const decoded = decodeBase64Utf8(ruleId);
  if (!decoded?.startsWith("{")) {
    return null;
  }

  try {
    const payload = JSON.parse(decoded) as Record<string, unknown>;
    for (const key of ["config_salt", "configSalt"]) {
      const parsed = normalizeLensConfigSalt(payload[key]);
      if (parsed) {
        return parsed;
      }
    }
  } catch {
    return null;
  }

  return null;
};

const normalizeLensConfigSalt = (value: unknown): Hex | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "bigint") {
    return padHex(toHex(value), { size: 32 });
  }

  const raw = String(value).trim();
  if (!raw) {
    return null;
  }

  if (BYTES32_HEX_REGEX.test(raw)) {
    return raw.toLowerCase() as Hex;
  }

  if (isHex(raw) && size(raw) <= 32) {
    try {
      return padHex(raw, { size: 32 });
    } catch {
      return null;
    }
  }

  if (/^\d+$/.test(raw)) {
    try {
      return padHex(toHex(BigInt(raw)), { size: 32 });
    } catch {
      return null;
    }
  }

  for (const separator of ["-", "+", ":", "/"]) {
    if (!raw.includes(separator)) {
      continue;
    }

    const parts = raw.split(separator);
    for (let index = parts.length - 1; index >= 0; index -= 1) {
      const parsed = normalizeLensConfigSalt(parts[index]);
      if (parsed) {
        return parsed;
      }
    }
  }

  return null;
};

const normalizeKeyValueKey = (key: unknown): string | null => {
  if (typeof key === "string") {
    return key.toLowerCase();
  }

  if (key && typeof key === "object" && "value" in key) {
    return String((key as { value: unknown }).value).toLowerCase();
  }

  if (key === null || key === undefined) {
    return null;
  }

  return String(key).toLowerCase();
};

const readConfigSaltFromRuleConfig = (
  rule: Partial<Pick<PostRuleFragment, "config">>
): Hex | null => {
  if (!rule.config?.length) {
    return null;
  }

  for (const entry of rule.config) {
    if (entry.__typename !== "RawKeyValue") {
      continue;
    }

    const key = normalizeKeyValueKey(entry.key);
    const data = entry.data;
    if (typeof data !== "string" || !isHex(data)) {
      continue;
    }

    if (!key || !CONFIG_SALT_KEY_ALIASES.has(key)) {
      continue;
    }

    const parsed = normalizeLensConfigSalt(data);
    if (parsed) {
      return parsed;
    }
  }

  return null;
};

export const resolveConfigSaltFromPostRule = (
  rule: Pick<PostRuleFragment, "id"> & Partial<Pick<PostRuleFragment, "config">>
): Hex | null => {
  const fromConfig = readConfigSaltFromRuleConfig(rule);
  if (fromConfig) {
    return fromConfig;
  }

  const fromRuleId = readConfigSaltFromEncodedRuleId(String(rule.id));
  if (fromRuleId) {
    return fromRuleId;
  }

  return normalizeLensConfigSalt(rule.id);
};

export const formatConfigSaltForLog = (configSalt: Hex): string =>
  `${configSalt} (${BigInt(configSalt).toString()})`;

export const assertValidConfigSalt = (
  configSalt: Hex,
  ruleId: string
): void => {
  if (!BYTES32_HEX_REGEX.test(configSalt)) {
    throw new Error(
      `Invalid configSalt derived from rule id ${ruleId}: ${configSalt}`
    );
  }
};
