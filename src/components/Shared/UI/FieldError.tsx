import { useFormContext } from "react-hook-form";

/**
 * The message for a field, whichever way the call site supplies it: a
 * react-hook-form error under `name`, or a literal `message` for forms that are
 * not react-hook-form. Safe outside a `<Form>` — inputs render in Composer
 * settings where no provider exists.
 */
export const useFieldErrorMessage = (name?: string, message?: string) => {
  const formContext = useFormContext();
  const formMessage =
    name && formContext
      ? (formContext.formState.errors[name]?.message as string | undefined)
      : undefined;

  return message ?? formMessage;
};

interface FieldErrorProps {
  id?: string;
  message?: string;
  name?: string;
}

export const FieldError = ({ id, message, name }: FieldErrorProps) => {
  const resolved = useFieldErrorMessage(name, message);

  if (!resolved) {
    return null;
  }

  return (
    <p
      aria-live="polite"
      className="mt-2 font-bold text-danger-text text-sm"
      id={id}
      role="alert"
    >
      {resolved}
    </p>
  );
};
