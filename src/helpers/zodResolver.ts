// Local port of `zodResolver` from @hookform/resolvers@5.2.2 (Zod 3 path),
// including its `toNestErrors` / native-validation helpers, so form error
// shapes stay byte-for-byte the same as before the package was removed.
import type {
  Field,
  FieldError,
  FieldErrors,
  FieldValues,
  InternalFieldName,
  Ref,
  Resolver,
  ResolverOptions
} from "react-hook-form";
import { appendErrors, get, set } from "react-hook-form";
import type { ParseParams, ZodError, ZodIssue, ZodTypeAny } from "zod";

const setCustomValidity = (
  ref: Ref,
  fieldPath: string,
  errors: FieldErrors
) => {
  if (ref && "reportValidity" in ref) {
    const error = get(errors, fieldPath) as FieldError | undefined;
    ref.setCustomValidity(error?.message || "");
    ref.reportValidity();
  }
};

const validateFieldsNatively = <TFieldValues extends FieldValues>(
  errors: FieldErrors,
  options: ResolverOptions<TFieldValues>
): void => {
  for (const fieldPath in options.fields) {
    const field = options.fields[fieldPath];

    if (field?.ref && "reportValidity" in field.ref) {
      setCustomValidity(field.ref, fieldPath, errors);
    } else if (field?.refs) {
      for (const ref of field.refs) {
        setCustomValidity(ref, fieldPath, errors);
      }
    }
  }
};

const stripBrackets = (name: string) => name.replace(/\]|\[/g, "");

const isNameInFieldArray = (
  names: InternalFieldName[],
  name: InternalFieldName
) => {
  const path = stripBrackets(name);

  return names.some((n) => stripBrackets(n).match(`^${path}\\.\\d+`));
};

const toNestErrors = <TFieldValues extends FieldValues>(
  errors: FieldErrors,
  options: ResolverOptions<TFieldValues>
): FieldErrors<TFieldValues> => {
  options.shouldUseNativeValidation && validateFieldsNatively(errors, options);

  const fieldErrors = {} as FieldErrors<TFieldValues>;

  for (const path in errors) {
    const field = get(options.fields, path) as Field["_f"] | undefined;
    const error = Object.assign(errors[path] || {}, {
      ref: field?.ref
    });

    if (isNameInFieldArray(options.names || Object.keys(errors), path)) {
      const fieldArrayErrors = Object.assign({}, get(fieldErrors, path));

      set(fieldArrayErrors, "root", error);
      set(fieldErrors, path, fieldArrayErrors);
    } else {
      set(fieldErrors, path, error);
    }
  }

  return fieldErrors;
};

const isZodError = (error: unknown): error is ZodError =>
  Array.isArray((error as ZodError | undefined)?.issues);

const parseZodIssues = (
  zodErrors: ZodIssue[],
  validateAllFieldCriteria: boolean
) => {
  const errors: Record<string, FieldError> = {};

  for (; zodErrors.length; ) {
    const error = zodErrors[0];
    const { code, message, path } = error;
    const _path = path.join(".");

    if (!errors[_path]) {
      if ("unionErrors" in error) {
        const unionError = error.unionErrors[0].errors[0];

        errors[_path] = { message: unionError.message, type: unionError.code };
      } else {
        errors[_path] = { message, type: code };
      }
    }

    if ("unionErrors" in error) {
      for (const unionError of error.unionErrors) {
        for (const e of unionError.errors) {
          zodErrors.push(e);
        }
      }
    }

    if (validateAllFieldCriteria) {
      const types = errors[_path].types;
      const messages = types?.[error.code];

      errors[_path] = appendErrors(
        _path,
        validateAllFieldCriteria,
        errors,
        code,
        messages
          ? ([] as string[]).concat(messages as string[], error.message)
          : error.message
      ) as FieldError;
    }

    zodErrors.shift();
  }

  return errors;
};

export const zodResolver =
  <TFieldValues extends FieldValues>(
    schema: ZodTypeAny,
    schemaOptions?: Partial<ParseParams>
  ): Resolver<TFieldValues> =>
  async (values, _context, options) => {
    try {
      const data = await schema.parseAsync(values, schemaOptions);

      options.shouldUseNativeValidation && validateFieldsNatively({}, options);

      return { errors: {}, values: data };
    } catch (error) {
      if (isZodError(error)) {
        return {
          errors: toNestErrors(
            parseZodIssues(
              error.errors,
              !options.shouldUseNativeValidation &&
                options.criteriaMode === "all"
            ),
            options
          ),
          values: {}
        };
      }

      throw error;
    }
  };
