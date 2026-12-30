import { useEditorContext } from "@/components/Composer/Editor/EditorHandle";
import Modal from "@/components/Shared/UI/Modal";
import type { OnchainGmNetwork } from "@/data/onchainGm";
import {
  formatOnchainGmCommand,
  removeOnchainGmCommand
} from "@/helpers/onchainGm/parseOnchainGmCommand";
import { useLocale } from "@/hooks/useLocale";
import NetworkList from "./NetworkList";

interface OnchainGmPickerProps {
  onClose: () => void;
  show: boolean;
}

const OnchainGmPicker = ({ onClose, show }: OnchainGmPickerProps) => {
  const { t } = useLocale();
  const editor = useEditorContext();

  const handleSelectNetwork = (network: OnchainGmNetwork) => {
    const command = formatOnchainGmCommand(network.id);
    const currentMarkdown = editor?.getMarkdown() ?? "";
    const withoutExistingCommand = removeOnchainGmCommand(currentMarkdown);
    const nextMarkdown = withoutExistingCommand
      ? `${withoutExistingCommand} ${command}`
      : command;

    editor?.setMarkdown(nextMarkdown);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        editor?.focusEnd();
      });
    });
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      show={show}
      title={t("home.composer.onchainGm.title")}
    >
      <NetworkList onSelect={handleSelectNetwork} />
    </Modal>
  );
};

export default OnchainGmPicker;
