import { Localstorage } from "@/data/storage";

const reloadAllTabs = (returnPath?: string | null): void => {
  localStorage.setItem(Localstorage.ReloadTabs, Date.now().toString());
  if (
    returnPath &&
    /^\/(g|posts)\/[a-zA-Z0-9_-]+(#comment)?$/.test(returnPath) &&
    location.pathname !== returnPath.split("#")[0]
  ) {
    location.assign(returnPath);
    return;
  }
  if (returnPath?.endsWith("#comment"))
    history.replaceState(history.state, "", returnPath);
  location.reload();
};

export default reloadAllTabs;
