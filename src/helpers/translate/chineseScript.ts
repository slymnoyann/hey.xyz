/**
 * Client entry point for the Traditional → Simplified character map.
 *
 * The table lives with the translation core because the server has to convert a
 * post before the language gate will let it through. The client only needs the
 * same answer to one question — is this post in the reader's variant? — and
 * duplicating a several-hundred-character table so it can drift is exactly how
 * two runtimes came to disagree before. This file is a re-export, not a copy.
 */
export {
  isTraditionalChinese,
  toSimplifiedChinese
} from "../../../supabase/functions/_shared/chineseScript.ts";
