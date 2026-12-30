import type { FieldErrors, FieldValues } from "react-hook-form";

const focusFirstFormError = <T extends FieldValues>(
  errors: FieldErrors<T>
): void => {
  const firstKey = Object.keys(errors)[0];

  if (!firstKey) {
    return;
  }

  const selector = `[name="${CSS.escape(firstKey)}"], #${CSS.escape(firstKey)}`;
  const element = document.querySelector<HTMLElement>(selector);
  element?.focus();
};

export default focusFirstFormError;
