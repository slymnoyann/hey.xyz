import { useState } from "react";
import { createTrackedSelector } from "react-tracked";
import { create } from "zustand";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import CreateGroupModal from "./CreateGroupModal";
import Minting from "./Minting";
import Success from "./Success";

interface CreateGroupState {
  screen: "details" | "minting" | "success";
  transactionHash: string;
  groupAddress: string;
  setScreen: (screen: "details" | "minting" | "success") => void;
  setTransactionHash: (hash: string) => void;
  setGroupAddress: (address: string) => void;
}

const store = create<CreateGroupState>((set) => ({
  groupAddress: "",
  screen: "details",
  setGroupAddress: (address) => set({ groupAddress: address }),
  setScreen: (screen) => set({ screen }),
  setTransactionHash: (hash) => set({ transactionHash: hash }),
  transactionHash: ""
}));

export const useCreateGroupStore = createTrackedSelector(store);

const CreateGroup = () => {
  const { t } = useLocale();
  const [showModal, setShowModal] = useState(false);
  const { screen, setGroupAddress, setScreen, setTransactionHash } =
    useCreateGroupStore();

  const handleOpenCreate = () => {
    hapticSelection();
    umami.track("open_create_group");
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (screen === "minting") {
      return;
    }

    setShowModal(false);
    setScreen("details");
    setTransactionHash("");
    setGroupAddress("");
  };

  const modalTitle =
    screen === "minting"
      ? t("groups.create.mintingTitle")
      : screen === "success"
        ? t("groups.create.successTitle")
        : t("groups.create.title");

  return (
    <>
      <aside
        className={cn(
          "space-y-3 rounded-control p-4 md:flex md:items-center md:justify-between md:gap-6 md:p-5",
          SURFACE_INSET_CLASS
        )}
      >
        <div className="space-y-1">
          <h2 className="font-semibold text-sm text-text-primary">
            {t("groups.create.title")}
          </h2>
          <p className="text-sm text-text-secondary">
            {t("groups.create.description")}
          </p>
        </div>
        <Button
          className="w-full shrink-0 md:w-auto"
          onClick={handleOpenCreate}
        >
          {t("groups.create.button")}
        </Button>
      </aside>
      <Modal
        onClose={screen === "minting" ? undefined : handleCloseModal}
        show={showModal}
        title={modalTitle}
      >
        {screen === "details" ? (
          <CreateGroupModal />
        ) : screen === "minting" ? (
          <Minting />
        ) : (
          <Success />
        )}
      </Modal>
    </>
  );
};

export default CreateGroup;
