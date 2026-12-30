interface SupabaseConfig {
  anonKey: string;
  url: string;
}

export const getSupabaseConfig = (): SupabaseConfig | null => {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  return { anonKey, url };
};

export const getTranslateFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/translate`;
};

export const getRegisterReferralFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/register-referral`;
};

export const getRecordPostViewsFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/record-post-views`;
};

export const getMutedWordsFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/muted-words`;
};

export const getWeb3BioProfileFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/web3-bio-profile`;
};

export const getRelayBridgeFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/relay-bridge`;
};

export const getAcrossFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/across`;
};

export const getRelayTradeFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/relay-trade`;
};

export const getUniswapTradeFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/uniswap-trade`;
};

export const getZeroXTradeFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/zerox-trade`;
};

export const getLifiFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/lifi`;
};

export const getGasZipFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/gaszip`;
};

export const getDailyHpClaimFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/daily-hp-claim`;
};

export const getStockPnlFunctionUrl = (): string | null => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  return `${config.url}/functions/v1/stock-pnl`;
};
