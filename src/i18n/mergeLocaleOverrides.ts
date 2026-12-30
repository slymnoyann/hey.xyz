type PlainObject = Record<string, unknown>;

const setByPath = (target: PlainObject, path: string, value: string): void => {
  const parts = path.split(".");
  let current = target;

  for (let index = 0; index < parts.length - 1; index += 1) {
    const part = parts[index];
    const next = current[part];

    if (!next || typeof next !== "object" || Array.isArray(next)) {
      current[part] = {};
    }

    current = current[part] as PlainObject;
  }

  current[parts.at(-1) as string] = value;
};

export const mergeLocaleOverrides = <T extends PlainObject>(
  base: T,
  overrides: PlainObject
): T => {
  const result = structuredClone(base) as T;

  for (const [key, overrideValue] of Object.entries(overrides)) {
    if (typeof overrideValue === "string") {
      if (key.includes(".")) {
        setByPath(result as PlainObject, key, overrideValue);
      } else {
        result[key as keyof T] = overrideValue as T[keyof T];
      }
      continue;
    }

    if (
      overrideValue &&
      typeof overrideValue === "object" &&
      !Array.isArray(overrideValue)
    ) {
      const baseValue = (result as PlainObject)[key];

      if (
        baseValue &&
        typeof baseValue === "object" &&
        !Array.isArray(baseValue)
      ) {
        (result as PlainObject)[key] = mergeLocaleOverrides(
          baseValue as PlainObject,
          overrideValue as PlainObject
        );
      } else {
        (result as PlainObject)[key] = structuredClone(overrideValue);
      }
    }
  }

  return result;
};
