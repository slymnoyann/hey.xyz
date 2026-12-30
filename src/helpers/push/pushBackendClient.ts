import { getPushFunctionsBaseUrl } from "@/helpers/push/firebaseConfig";

interface RegisterPushDeviceInput {
  accessToken: string;
  accountId: string;
  fcmToken: string;
  language: string;
  refreshToken: string;
}

interface UnregisterPushDeviceInput {
  accessToken?: string | null;
  accountId: string;
  fcmToken: string;
}

const request = (
  path: string,
  body: Record<string, unknown>
): Promise<Response> =>
  fetch(`${getPushFunctionsBaseUrl()}/${path}`, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

const postJson = async (
  path: string,
  body: Record<string, unknown>
): Promise<boolean> => {
  try {
    return (await request(path, body)).ok;
  } catch {
    return false;
  }
};

export const registerPushDevice = async (
  input: RegisterPushDeviceInput
): Promise<boolean> =>
  postJson("registerPushDevice", {
    accessToken: input.accessToken,
    accountId: input.accountId.toLowerCase(),
    fcmToken: input.fcmToken,
    language: input.language,
    platform: "web",
    refreshToken: input.refreshToken
  });

export const unregisterPushDevice = async (
  input: UnregisterPushDeviceInput
): Promise<boolean> =>
  postJson("unregisterPushDevice", {
    accessToken: input.accessToken ?? "",
    accountId: input.accountId.toLowerCase(),
    fcmToken: input.fcmToken
  });

/**
 * Whether the account wants loan alerts, after saving `next` when it is given.
 * Asked from the backend rather than remembered here: the choice belongs to the
 * account, and another device may have changed it.
 */
export const pushLoanAlerts = async (input: {
  accessToken: string;
  accountId: string;
  next?: boolean;
}): Promise<boolean> => {
  const response = await request("pushPreferences", {
    accessToken: input.accessToken,
    accountId: input.accountId.toLowerCase(),
    stockLoanAlerts: input.next
  });
  const answer = (await response.json()) as { stockLoanAlerts?: unknown };

  if (!response.ok || typeof answer.stockLoanAlerts !== "boolean") {
    throw new Error(`Push preferences answered ${response.status}`);
  }

  return answer.stockLoanAlerts;
};
