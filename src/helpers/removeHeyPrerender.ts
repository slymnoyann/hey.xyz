/** Strip SSR prerender HTML after React has painted real route UI. */
const removeHeyPrerender = (root: ParentNode | null = document): void => {
  if (!root) {
    return;
  }

  for (const node of root.querySelectorAll(
    "[data-hey-prerender], [data-hey-watch-video], [data-hey-breadcrumbs], [data-hey-content-image], [data-hey-cover-image]"
  )) {
    node.remove();
  }

  if (typeof document === "undefined") {
    return;
  }

  document.getElementById("hey-prerender-style")?.remove();
};

export default removeHeyPrerender;
