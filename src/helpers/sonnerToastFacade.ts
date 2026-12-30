// Reached only through `import("@/helpers/sonnerToastFacade")` in lazyToast.ts.
// A bare `import("sonner")` could resolve to a collapsed chunk whose exports
// are mangled (see script/check-dynamic-import-contract.mjs); a module that
// only a dynamic import reaches gets its own chunk with real export names.
export { toast } from "sonner";
