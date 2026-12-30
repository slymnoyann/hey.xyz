interface FirebaseWebConfig {
  apiKey: string;
  appId: string;
  authDomain: string;
  measurementId?: string;
  messagingSenderId: string;
  projectId: string;
  storageBucket: string;
}

const readEnv = (key: string): string => {
  const value = import.meta.env[key];
  return typeof value === "string" ? value.trim() : "";
};

export const getFirebaseWebConfig = (): FirebaseWebConfig | null => {
  const apiKey = readEnv("VITE_FIREBASE_API_KEY");
  const appId = readEnv("VITE_FIREBASE_APP_ID");
  const authDomain = readEnv("VITE_FIREBASE_AUTH_DOMAIN");
  const messagingSenderId = readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID");
  const projectId = readEnv("VITE_FIREBASE_PROJECT_ID");
  const storageBucket = readEnv("VITE_FIREBASE_STORAGE_BUCKET");
  const measurementId = readEnv("VITE_FIREBASE_MEASUREMENT_ID");

  if (
    !apiKey ||
    !appId ||
    !authDomain ||
    !messagingSenderId ||
    !projectId ||
    !storageBucket
  ) {
    return null;
  }

  return {
    apiKey,
    appId,
    authDomain,
    measurementId: measurementId || undefined,
    messagingSenderId,
    projectId,
    storageBucket
  };
};

export const getFirebaseVapidKey = (): string | undefined => {
  const key = readEnv("VITE_FIREBASE_VAPID_KEY");
  return key || undefined;
};

export const getPushFunctionsBaseUrl = (): string => {
  const fromEnv = readEnv("VITE_PUSH_FUNCTIONS_BASE_URL");
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  return `https://us-central1-${readEnv("VITE_FIREBASE_PROJECT_ID")}.cloudfunctions.net`;
};

export const isWebPushConfigured = (): boolean =>
  getFirebaseWebConfig() !== null;
