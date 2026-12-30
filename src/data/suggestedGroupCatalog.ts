export type SuggestedGroupSlug =
  | "crypto"
  | "news"
  | "ai"
  | "photography"
  | "bitcoin"
  | "ethereum"
  | "finance"
  | "life"
  | "awe"
  | "base"
  | "music"
  | "animals"
  | "art"
  | "dance"
  | "outdoors"
  | "food"
  | "travel"
  | "science"
  | "cars"
  | "games"
  | "heyfeedback"
  | "sports"
  | "diy"
  | "domain"
  | "style"
  | "comedy"
  | "anime"
  | "arc"
  | "nft"
  | "technology"
  | "memes"
  | "motivation"
  | "videos"
  | "gmgn"
  | "politics"
  | "robinhood";

export interface SuggestedGroupCopy {
  description: string;
  name: string;
}

export type SuggestedGroupLocaleCopy = Record<
  SuggestedGroupSlug,
  SuggestedGroupCopy
>;

/** Lowercased group address -> stable catalog slug. */
const SUGGESTED_GROUP_SLUG_BY_ADDRESS: Record<string, SuggestedGroupSlug> = {
  "0x0bc7819d1dd35e0b3009b9896b6f1da7be62d50a": "bitcoin",
  "0x1a20433d1c079ef898ab1e8b541184213ae3b3fd": "photography",
  "0x1f01cbcf25c6c717ab6cdd5e3aa37864db187a09": "base",
  "0x3ad11a52e3ba65c406150e1f655c46ae56086180": "motivation",
  "0x5cda4407b4859c7402aeaace30e7eff1bce7f85f": "robinhood",
  "0x6f253e0275a573d3f7108b8021e33e9fe524fd42": "life",
  "0x8d9019b0c59a07a28aee7663adceec01aa50a6a0": "music",
  "0x9c4650b355df1fee42a403416d013db12273c5bb": "games",
  "0x9e4341055466c008b30434c262b19071a34d3a35": "technology",
  "0x81ef72282d27685c1acfa5a8817a6928530f450b": "art",
  "0x89cfaade23fd8d04e93ac5e9b28c406827d7e3dd": "science",
  "0x010e64beb6b8b7111240c0788eb22c5c017f3eed": "style",
  "0x198a06a23acfe35864f7cfebb112377a0868fb2b": "memes",
  "0x347ff7aded47e7e13ffa2fce58f547b90d4806cf": "finance",
  "0x2577cac1301afb4c7751eaf65ebedc1e368b8031": "diy",
  "0x2652cc52e18b5a91ed45b2caab2bffeddf064e44": "heyfeedback",
  "0x3583a213cc428a52567be1938fa6c023c6e14913": "ethereum",
  "0x567115ba169358d6fe442cb52cdb1c4334f5c2cc": "anime",
  "0xa5b052f2fc081a86d0988d29067d770bcd485055": "ai",
  "0xac93fe82dc9edbd7d77e1d55e224cc2f292c7121": "videos",
  "0xb806c219875ba4248b1a4830659668343dbe0194": "food",
  "0xbeaa343802ea2359c1ee43884277e6ef00139aa5": "outdoors",
  "0xc127a5e97c3fe7bb6a60c2e7c9ca5e11049fb88c": "sports",
  "0xcba7e2ff19abb3456dcba341dcdedcbd9ad8c282": "arc",
  "0xcf2dec898c51bbcda0137d469a8e56dceb39299b": "gmgn",
  "0xcf802c29c8f8be65c06d182cf0e288c31988a871": "domain",
  "0xd40d7cd8f5a0b8914221945862eb4ef78bb977b9": "comedy",
  "0xd69e73e666934024007bf1aa87596b9fac259368": "news",
  "0xd17697be28a08aab376c80953e65f75c40c6267d": "nft",
  "0xdaa69f01a00f1dc99c162bef0508e3d66293f0dd": "dance",
  "0xeba02e92a7a22c8f1267955d31099d9f82eeb2f0": "travel",
  "0xec49ec8ba687d3bc20930466fb0943d60f63fb4f": "crypto",
  "0xef0b3a7651a9b1437398695140ba7810b778d3a0": "awe",
  "0xf6ad97b97512c3bbfef1fc100db967161c5e939a": "animals",
  "0xf870427ff25d95a22e74559f0dffc7f39819b85c": "politics",
  "0xfa18e9808c7439c9646ea226353d4fec4ea64c17": "cars"
};

/** Every catalog community address, lowercased, in catalog order. */
export const listSuggestedGroupCatalogAddresses = (): string[] =>
  Object.keys(SUGGESTED_GROUP_SLUG_BY_ADDRESS);

export const getSuggestedGroupSlug = (
  address: string
): SuggestedGroupSlug | null =>
  SUGGESTED_GROUP_SLUG_BY_ADDRESS[address.toLowerCase()] ?? null;
