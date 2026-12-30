import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";
import { type Address, getAddress } from "npm:viem@2.21.54";
import {
  resolveAccountAddressFromAccessToken,
  resolveAccountOwnerAddress
} from "./referralLens.ts";
import { isSameReferralAddress } from "./referralPremium.ts";

const LENS_JWKS = createRemoteJWKSet(
  new URL("https://api.lens.xyz/.well-known/jwks.json")
);

export const verifyLensAccessTokenSubject = async (
  accessToken: string
): Promise<string | null> => {
  try {
    const { payload } = await jwtVerify(accessToken, LENS_JWKS, {
      audience: "https://api.lens.xyz",
      issuer: "https://api.lens.xyz"
    });
    const subject = payload.sub;

    return typeof subject === "string" && subject ? subject : null;
  } catch {
    return null;
  }
};

export const verifyLensAccessTokenWallet = async (
  accessToken: string
): Promise<Address | null> => {
  const subject = await verifyLensAccessTokenSubject(accessToken);

  if (!subject) {
    return null;
  }

  try {
    return getAddress(subject);
  } catch {
    return null;
  }
};

export const assertRefereeAuthorizedByAccessToken = async (
  accessToken: string,
  refereeAddress: Address
): Promise<boolean> => {
  const tokenAccount = await resolveAccountAddressFromAccessToken(accessToken);

  if (tokenAccount && isSameReferralAddress(tokenAccount, refereeAddress)) {
    return true;
  }

  const wallet = await verifyLensAccessTokenWallet(accessToken);

  if (!wallet) {
    return false;
  }

  const owner = await resolveAccountOwnerAddress(refereeAddress);

  if (!owner) {
    return false;
  }

  return isSameReferralAddress(wallet, owner);
};
