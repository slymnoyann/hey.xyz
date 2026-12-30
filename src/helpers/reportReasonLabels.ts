import type { TranslationKey } from "@/i18n/createTranslator";

const toReasonKeySegment = (pascalKey: string): string =>
  pascalKey.charAt(0).toLowerCase() + pascalKey.slice(1);

export const getPostReportReasonLabelKey = (enumKey: string): TranslationKey =>
  `shared.report.reason.post.${toReasonKeySegment(enumKey)}` as TranslationKey;

export const getAccountReportReasonLabelKey = (
  enumKey: string
): TranslationKey =>
  `shared.report.reason.account.${toReasonKeySegment(enumKey)}` as TranslationKey;
