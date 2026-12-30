import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { composerToolbarActionClassName } from "@/components/Composer/composerToolbarStyles";
import LeaveStill from "@/components/Shared/UI/LeaveStill";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { useLocale } from "@/hooks/useLocale";
import { useCollectActionStore } from "@/store/non-persisted/post/useCollectActionStore";
import { usePostLicenseStore } from "@/store/non-persisted/post/usePostLicenseStore";
import CollectForm from "./CollectForm";

const CollectSettings = () => {
  const { t } = useLocale();
  const { reset } = useCollectActionStore((state) => state);
  const { setLicense } = usePostLicenseStore();
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <Tooltip
        content={t("home.composer.toolbarCollect")}
        placement="top"
        withDelay
      >
        <button
          aria-label={t("home.composer.collect.moduleAria")}
          className={composerToolbarActionClassName}
          onClick={() => setShowModal(!showModal)}
          type="button"
        >
          <ShoppingBagIcon className="size-icon-lg" />
        </button>
      </Tooltip>
      <Modal
        onClose={() => {
          setShowModal(false);
          setLicense(null);
          reset();
        }}
        show={showModal}
        title={t("home.composer.collect.settings")}
      >
        <LeaveStill>
          <CollectForm setShowModal={setShowModal} />
        </LeaveStill>
      </Modal>
    </>
  );
};

export default CollectSettings;
