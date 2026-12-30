import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import Managed from "@/components/Settings/Manager/AccountManager/Management/Managed";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import AddAccountManager from "./AddAccountManager";
import Managers from "./Managers";

enum Type {
  MANAGED = "MANAGED",
  MANAGERS = "MANAGERS"
}

const SETTINGS_MANAGER_TAB_QUERY_KEY = "tab";

const MANAGER_TAB_QUERY_VALUES: Record<Type, string> = {
  [Type.MANAGED]: "managed",
  [Type.MANAGERS]: "managers"
};

const QUERY_TO_MANAGER_TAB = Object.fromEntries(
  Object.entries(MANAGER_TAB_QUERY_VALUES).map(([type, query]) => [
    query,
    type as Type
  ])
) as Record<string, Type>;

const parseManagerTabFromQuery = (value: string | null): Type | null => {
  if (!value) {
    return null;
  }

  return QUERY_TO_MANAGER_TAB[value.toLowerCase()] ?? null;
};

const TAB_DEFINITIONS: { nameKey: TranslationKey; type: Type }[] = [
  { nameKey: "settings.managerPage.tabManagers", type: Type.MANAGERS },
  { nameKey: "settings.managerPage.tabManaged", type: Type.MANAGED }
];

const AccountManager = () => {
  const { t } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const [type, setType] = useState<Type>(Type.MANAGERS);
  const [showAddManagerModal, setShowAddManagerModal] = useState(false);
  const hasAppliedUrlTabRef = useRef(false);

  useEffect(() => {
    if (hasAppliedUrlTabRef.current) {
      return;
    }

    const tabFromUrl = parseManagerTabFromQuery(
      searchParams.get(SETTINGS_MANAGER_TAB_QUERY_KEY)
    );

    if (!tabFromUrl || tabFromUrl === type) {
      hasAppliedUrlTabRef.current = true;
      return;
    }

    setType(tabFromUrl);
    hasAppliedUrlTabRef.current = true;
  }, [searchParams, type]);

  const handleTabChange = useCallback(
    (nextType: Type) => {
      setType(nextType);

      const nextParams = new URLSearchParams(searchParams);
      nextParams.set(
        SETTINGS_MANAGER_TAB_QUERY_KEY,
        MANAGER_TAB_QUERY_VALUES[nextType]
      );
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const tabs = TAB_DEFINITIONS.map((tab) => ({
    name: t(tab.nameKey),
    type: tab.type
  }));

  return (
    <div className="linkify space-y-2">
      <div className="mx-4 mt-4 flex flex-col gap-3 sm:mx-5 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <TabsFeedHeader
          active={type}
          ariaLabel={t("settings.managerPage.title")}
          className={cn(
            "mb-0 min-h-11 w-full min-w-0 border-0 sm:w-auto",
            "[&_[role=tab]]:min-h-11"
          )}
          layoutId="account_manager_tab"
          setActive={(tabType) => {
            hapticSelection();
            handleTabChange(tabType as Type);
          }}
          tabs={tabs}
        />
        {type === Type.MANAGERS && (
          <>
            <Button
              className="w-full sm:w-auto"
              onClick={() => {
                hapticSelection();
                umami.track("open_add_manager_modal");
                setShowAddManagerModal(true);
              }}
            >
              {t("settings.managerPage.addManager")}
            </Button>
            <Modal
              onClose={() => setShowAddManagerModal(false)}
              show={showAddManagerModal}
              title={t("settings.managerPage.addManagerModal")}
            >
              <AddAccountManager
                setShowAddManagerModal={setShowAddManagerModal}
              />
            </Modal>
          </>
        )}
      </div>
      {type === Type.MANAGERS && <Managers />}
      {type === Type.MANAGED && <Managed />}
    </div>
  );
};

export default AccountManager;
