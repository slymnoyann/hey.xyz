import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Fragment, memo } from "react";
import cn from "@/helpers/cn";
import useCloseOnRouteChange from "@/hooks/useCloseOnRouteChange";
import useDialogLeave from "@/hooks/useDialogLeave";
import { useLocale } from "@/hooks/useLocale";

interface AvatarLightBoxProps {
  alt: string;
  onClose: () => void;
  show: boolean;
  src: string;
}

const AvatarLightBox = ({ alt, onClose, show, src }: AvatarLightBoxProps) => {
  const { t } = useLocale();
  const { dialogProps, isShown, transitionProps } = useDialogLeave(show);
  useCloseOnRouteChange(isShown, onClose);

  return (
    <Transition as={Fragment} {...transitionProps}>
      <Dialog
        {...dialogProps}
        as="div"
        className="fixed inset-0 z-modal overflow-hidden overscroll-contain"
        onClose={onClose}
      >
        <TransitionChild
          as={Fragment}
          enter="ease-standard duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-standard duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-black/70 dark:bg-black/85"
          />
        </TransitionChild>

        <div className="fixed inset-0 flex items-center justify-center p-6 sm:p-10">
          <button
            aria-label={t("common.accessibility.close")}
            className={cn(
              "fixed top-[max(0.75rem,env(safe-area-inset-top,0px))] right-[max(0.75rem,env(safe-area-inset-right,0px))] z-local",
              "flex size-11 shrink-0 items-center justify-center rounded-full bg-black/70 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] backdrop-blur-md",
              "outline-none transition-[background-color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-black/85 focus-visible:bg-black/85 active:scale-95 motion-reduce:active:scale-100",
              "md:size-10"
            )}
            onClick={onClose}
            type="button"
          >
            <XMarkIcon aria-hidden className="size-icon-lg" />
          </button>

          <TransitionChild
            as={Fragment}
            enter="ease-standard duration-200"
            enterFrom="opacity-0 scale-[0.96]"
            enterTo="opacity-100 scale-100"
            leave="ease-standard duration-150"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-[0.96]"
          >
            <DialogPanel className="relative flex max-h-full max-w-full items-center justify-center outline-hidden">
              <img
                alt={alt}
                /*
                 * The same squircle as the avatar it was opened from. A
                 * percentage corner is what makes that possible: at 112px in
                 * the header and at 448px here, 28% reads as the same shape.
                 * A fixed 14px corner would look square at this size, and
                 * `rounded-full` would turn a profile photo into a badge.
                 */
                className="aspect-square size-[min(100vw-3rem,min(70dvh,28rem))] rounded-avatar object-cover shadow-elevated"
                draggable={false}
                height={1000}
                src={src}
                width={1000}
              />
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default memo(AvatarLightBox);
