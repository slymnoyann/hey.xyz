interface PostBootstrap {
  authorName?: string;
  authorPicture?: string;
  authorUsername?: string;
  content?: string;
  image?: string;
  kind?: string;
  slug?: string;
}

export const readPostBootstrap = (route: {
  slug?: string;
}): PostBootstrap | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const node = document.getElementById("__HEY_POST_BOOTSTRAP__");

  if (!(node instanceof HTMLScriptElement) || !node.textContent?.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(node.textContent) as PostBootstrap;
    const routeSlug = route.slug?.trim().toLowerCase();
    const bootstrapSlug = parsed.slug?.trim().toLowerCase();

    if (routeSlug && bootstrapSlug && routeSlug !== bootstrapSlug) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};
