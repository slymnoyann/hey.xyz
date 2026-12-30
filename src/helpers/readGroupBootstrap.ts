interface GroupBootstrap {
  address?: string;
  coverPicture?: string;
  description?: string;
  image?: string;
  members?: number | null;
  name?: string;
  /** The readable `/g/{slug}` segment, when the community has one. */
  slug?: string | null;
}

export const readGroupBootstrap = (route: {
  address?: string;
}): GroupBootstrap | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const node = document.getElementById("__HEY_GROUP_BOOTSTRAP__");

  if (!(node instanceof HTMLScriptElement) || !node.textContent?.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(node.textContent) as GroupBootstrap;
    const routeAddress = route.address?.trim().toLowerCase();
    const bootstrapAddress = parsed.address?.trim().toLowerCase();

    if (routeAddress && bootstrapAddress && routeAddress !== bootstrapAddress) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};
