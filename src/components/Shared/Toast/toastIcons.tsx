import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from "@heroicons/react/24/solid";
import type { ToasterProps } from "sonner";
import Spinner from "@/components/Shared/UI/Spinner";

/**
 * One icon per toast type, each with its own shape *and* colour so the type
 * still reads without colour (WCAG 1.4.1): check = done, circled ! = failed,
 * triangle = needs attention, circled i = for your information.
 *
 * Error deliberately avoids sonner's circled ✕, which reads as "close this".
 */
export const TOAST_ICONS: NonNullable<ToasterProps["icons"]> = {
  error: (
    <ExclamationCircleIcon
      aria-hidden
      className="size-icon-lg text-danger-text"
    />
  ),
  info: (
    <InformationCircleIcon
      aria-hidden
      className="size-icon-lg text-text-secondary"
    />
  ),
  loading: <Spinner size="xs" />,
  success: (
    <CheckCircleIcon aria-hidden className="size-icon-lg text-success-text" />
  ),
  warning: (
    <ExclamationTriangleIcon
      aria-hidden
      className="size-icon-lg text-warning-text"
    />
  )
};
