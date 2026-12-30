(() => {
  const activate = (link) => {
    link.media = "all";
    link.removeAttribute("data-hey-defer-css");
  };

  for (const link of document.querySelectorAll(
    'link[rel="stylesheet"][data-hey-defer-css]'
  )) {
    if (link.sheet) {
      activate(link);
      continue;
    }

    link.addEventListener("load", () => activate(link), { once: true });
  }
})();
