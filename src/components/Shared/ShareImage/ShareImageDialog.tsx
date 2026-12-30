import Modal from "@/components/Shared/UI/Modal";
import ShareImage, { type ShareImageProps } from "./ShareImage";

const ShareImageDialog = ({
  open,
  title,
  ...share
}: ShareImageProps & { open: boolean; title: string }) => (
  <Modal onClose={share.onClose} show={open} size="sm" title={title}>
    <ShareImage {...share} />
  </Modal>
);

export default ShareImageDialog;
