import type { ComponentProps } from "react";
import type {
  FieldValues,
  SubmitErrorHandler,
  SubmitHandler,
  UseFormProps,
  UseFormReturn
} from "react-hook-form";
import { FormProvider, useForm } from "react-hook-form";
import type { TypeOf, ZodSchema, ZodType } from "zod";
import cn from "@/helpers/cn";
import focusFirstFormError from "@/helpers/focusFirstFormError";
import { zodResolver } from "@/helpers/zodResolver";
import { FieldError } from "./FieldError";

export { FieldError };

interface UseZodFormProps<T extends ZodSchema<FieldValues>>
  extends UseFormProps<TypeOf<T>> {
  schema: T;
}

export const useZodForm = <T extends ZodType<any>>({
  schema,
  ...formConfig
}: UseZodFormProps<T>) => {
  return useForm<TypeOf<T>>({
    ...formConfig,
    resolver: (zodResolver as any)(schema) as any
  });
};

interface FormProps<T extends FieldValues = Record<string, unknown>>
  extends Omit<ComponentProps<"form">, "onSubmit"> {
  className?: string;
  form: UseFormReturn<T, any, any>;
  onSubmit: SubmitHandler<T>;
}

export const Form = <T extends FieldValues>({
  children,
  className = "",
  form,
  onSubmit
}: FormProps<T>) => {
  const handleInvalid: SubmitErrorHandler<T> = (errors) => {
    focusFirstFormError(errors);
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit, handleInvalid)}>
        <fieldset
          className={cn("flex flex-col", className)}
          disabled={form.formState.isSubmitting}
        >
          {children}
        </fieldset>
      </form>
    </FormProvider>
  );
};
