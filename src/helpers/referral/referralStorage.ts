const REFERRAL_STORAGE_KEY = "hey:referral-code";
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredReferralCode {
  code: string;
  savedAt: number;
}

const normalizeReferralCode = (value: string): string =>
  value.trim().toLowerCase();

export const readStoredReferralCode = (): string | null => {
  if (typeof localStorage === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(REFERRAL_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as StoredReferralCode;

    if (
      typeof parsed.code !== "string" ||
      typeof parsed.savedAt !== "number" ||
      Date.now() - parsed.savedAt > REFERRAL_TTL_MS
    ) {
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
      return null;
    }

    const code = normalizeReferralCode(parsed.code);

    if (!code) {
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
      return null;
    }

    return code;
  } catch {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
    return null;
  }
};

export const writeStoredReferralCode = (code: string): void => {
  if (typeof localStorage === "undefined") {
    return;
  }

  const normalized = normalizeReferralCode(code);

  if (!normalized) {
    return;
  }

  const payload: StoredReferralCode = {
    code: normalized,
    savedAt: Date.now()
  };

  localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(payload));
};

export const clearStoredReferralCode = (): void => {
  if (typeof localStorage === "undefined") {
    return;
  }

  localStorage.removeItem(REFERRAL_STORAGE_KEY);
};

export const normalizeReferralParam = normalizeReferralCode;
