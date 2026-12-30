import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const networks = [
  [
    "zeroGMainnet",
    "0G Mainnet",
    "0G Mainnet",
    "A0GI",
    "black",
    "https://onchaingm.com/chains/ognetwork.svg",
    ["0G Mainnet"],
    "legacy",
    "v1",
    "0x363cC75a89aE5673b427a1Fa98AFc48FfDE7Ba43",
    "0x30B30E4a8a5B8057bd86EdC82A9F9613E4EF08AF"
  ],
  [
    "abstract",
    "Abstract",
    "Abstract",
    "ETH",
    "#04dc7c",
    "https://onchaingm.com/chains/abstract.svg",
    ["Abstract"],
    "legacy",
    "v1",
    "0xd7D9964e433019e626cd7BB8803a89Ab50Fb08EF",
    "0x5832978ae92748d3E5f783b515fbd8d084A48433"
  ],
  [
    "ancient8",
    "Ancient8",
    "Ancient8",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/logoAncient8.png",
    ["Ancient8"],
    "legacy",
    "v1",
    "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    "0x0A027CB6Fb548Ec0302860eE5A968e73F7294D19"
  ],
  [
    "apeChain",
    "ApeChain",
    "ApeChain",
    "APE",
    "#0753f4",
    "https://onchaingm.com/chains/logoAPEChain.png",
    ["ApeChain", "Ape", "Ape Chain"],
    "legacy",
    "v1",
    "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    "0xa76B9daFF5678F21a4F42199d8E1cB34803c6761"
  ],
  [
    "arbitrum",
    "Arbitrum",
    "Arbitrum",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/arbitrum.svg",
    ["Arbitrum"],
    "v3",
    "v2",
    "0x3e41E099Ebb943E0aDaCf63e5523b7cD9e36C510",
    "0xfcF76fF54F96e19785F5Ca3C212380eDE7eF6638"
  ],
  [
    "arbitrumNova",
    "Arbitrum Nova",
    "Arbitrum Nova",
    "ETH",
    "black",
    "https://onchaingm.com/chains/arbitrum-nova.png",
    ["Arbitrum Nova"],
    "legacy",
    "v1",
    "0x8715c0B428B506c82492d8b7AEAd77199D0dC415",
    "0x19109695083354d763B2FCcde54d0665B54f1D44"
  ],
  [
    "avalanche",
    "Avalanche",
    "Avalanche",
    "AVAX",
    "#fb3b4b",
    "https://onchaingm.com/chains/avalanche.svg",
    ["Avalanche"],
    "legacy",
    "v1",
    "0xBeDb1d315510Cba53d5E6822632783D7e6fBCf43",
    "0x1054F944fbeC0736a87b8037390451A1235743d6"
  ],
  [
    "b3",
    "B3",
    "B3",
    "ETH",
    "black",
    "https://onchaingm.com/chains/B3.png",
    ["B3"],
    "legacy",
    "v1",
    "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    "0x020706B53Df41Bb8D9AD56Efe7EDBef900a56a70"
  ],
  [
    "base",
    "Base",
    "Base Mainnet",
    "ETH",
    "#0052FF",
    "https://onchaingm.com/chains/base.jpg",
    ["base", "Base"],
    "v3",
    "v2",
    "0x8b8693CE3fb893426C70bF52858Ae58FdfbDC085",
    "0xab9D471f0C761d9Ab915e7A4497517c69573B1D7"
  ],
  [
    "berachain",
    "Berachain",
    "Berachain",
    "BERA",
    "green",
    "https://onchaingm.com/chains/bera.svg",
    ["Berachain"],
    "v3",
    "v1",
    "0x82f4909cDAd5888b946e05881d975073C53ee778",
    "0xE9eA5B87d564CB1dF6444a483c399ABC2Dc13385"
  ],
  [
    "blast",
    "Blast",
    "Blast",
    "ETH",
    "purple",
    "https://onchaingm.com/chains/blast.png",
    ["Blast"],
    "legacy",
    "v1",
    "0x2538dBc104f78Fc37929284f791Cf2719A8aeCaC",
    "0x3a6EBFD2e90efff793ADbdf36dE973DC5b1b7f9A"
  ],
  [
    "bnbChain",
    "BNB Chain",
    "BNB Chain",
    "BNB",
    "#ebc654",
    "https://onchaingm.com/chains/logoBsc.png",
    ["BNB Chain", "BSC", "BNB"],
    "v3",
    "v1",
    "0xB4d915FeB8b0757792435C8229D4d6AA6ab7e88d",
    "0xEC34C7d836720357569Cb593Bd993684d0Cfa5D2"
  ],
  [
    "bob",
    "BOB",
    "BOB",
    "ETH",
    "orange",
    "https://onchaingm.com/chains/bob.webp",
    ["BOB"],
    "legacy",
    "v1",
    "0xDe947b85661bb89Ba4381C69FBa2Cb3933bB9C33",
    "0xb41F80BF5B27D6CA87C53f599935Af873349E18C"
  ],
  [
    "boba",
    "Boba",
    "Boba",
    "ETH",
    "pink",
    "https://onchaingm.com/chains/Boba.png",
    ["Boba"],
    "legacy",
    "v1",
    "0xb98339582Fb06e517adC21E6496067A94fA7f4A3",
    "0x38af35EcF164cA28023AC71D551BF34b656f849e"
  ],
  [
    "celo",
    "Celo",
    "Celo",
    "CELO",
    "#cfd243",
    "https://onchaingm.com/chains/celo.svg",
    ["Celo"],
    "v3",
    "v1",
    "0xeAbc990398DdF9F7cC44c9167Ff95B7CeE2C88f4",
    "0xAB4fD1467faB1a7591882D5DFC3dE530897C93B8"
  ],
  [
    "citreaMainnet",
    "Citrea Mainnet",
    "Citrea Mainnet",
    "cBTC",
    "#f7931a",
    "https://onchaingm.com/chains/citrea.jpg",
    ["Citrea Mainnet", "Citrea"],
    "legacy",
    "v1",
    "0x016ef0F56D7344d0E55f6BC2A20618E02DAE8BE0",
    "0x235e23954ACde3b6308A087Ee0C44a1a85F5D041"
  ],
  [
    "codexMainnet",
    "Codex Mainnet",
    "Codex Mainnet",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/codex.jpg",
    ["Codex Mainnet", "Codex"],
    "legacy",
    "v1",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    "0xB8cCfe18bb8eC7E67168A48b17348Eac5637bedd"
  ],
  [
    "cyber",
    "Cyber",
    "Cyber",
    "ETH",
    "purple",
    "https://onchaingm.com/chains/cyber.svg",
    ["Cyber"],
    "legacy",
    "v1",
    "0xedB8DECe9C1EA121ABdf5cf9d3cbf721Bf16c030",
    "0x84f46F7CCF66d49b698aEc14ab4e9C1e1BAC3c3a"
  ],
  [
    "ethereum",
    "Ethereum",
    "Ethereum",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/ether.svg",
    ["Ethereum"],
    "v3",
    "v2",
    "0xcD21a60fB9f981dc1274F15ECaa250941edabd4E",
    "0xb23527fd1767a5f03378e9bc249ef04f8c21fb50"
  ],
  [
    "etherlink",
    "Etherlink",
    "Etherlink",
    "XTZ",
    "green",
    "https://onchaingm.com/chains/etherlink.svg",
    ["Etherlink"],
    "legacy",
    "v1",
    "0x03d024D5D26108E4880ABe7e454E915d745a1a37",
    "0x815d2D258B4484d2E97f8a80a6f1549EbBbAB0af"
  ],
  [
    "flare",
    "Flare",
    "Flare",
    "FLR",
    "pink",
    "https://onchaingm.com/chains/Flare.png",
    ["Flare"],
    "legacy",
    "v1",
    "0x65bd329081E23938D4d9Cea7e3B6Bd3035ec8b77",
    "0xFd7345fb312050D843890b938Dc8f231C19F8A3E"
  ],
  [
    "fraxtal",
    "Fraxtal",
    "Fraxtal",
    "FRAX",
    "blue",
    "https://onchaingm.com/chains/fraxtal.webp",
    ["Fraxtal"],
    "legacy",
    "v1",
    "0xb05925AE342A993c5B4BE087Fd1542445DcEe2E0",
    "0x815d2D258B4484d2E97f8a80a6f1549EbBbAB0af"
  ],
  [
    "gravity",
    "Gravity",
    "Gravity",
    "G",
    "purple",
    "https://onchaingm.com/chains/gravity.webp",
    ["Gravity"],
    "legacy",
    "v1",
    "0x2513b164d713079E262f8fC69EF73eb5DBFd3125",
    "0xd8bfb80881078A3D80C0A34dAB016aBA75Cf9709"
  ],
  [
    "hemi",
    "Hemi",
    "Hemi",
    "ETH",
    "orange",
    "https://onchaingm.com/chains/hemi.webp",
    ["Hemi"],
    "legacy",
    "v1",
    "0xb98339582Fb06e517adC21E6496067A94fA7f4A3",
    "0xb05925AE342A993c5B4BE087Fd1542445DcEe2E0"
  ],
  [
    "hyperEvm",
    "HyperEVM",
    "HyperEVM",
    "HYPE",
    "#539384",
    "https://onchaingm.com/chains/hyperliquid.png",
    ["HyperEVM", "Hyperliquid"],
    "v3",
    "v1",
    "0x011DF91136609a4Dc0b1a329124D7DDB11816612",
    "0xFfae758F5164494048B88bE3CBD0BB65831f168B"
  ],
  [
    "ink",
    "Ink",
    "Ink",
    "ETH",
    "#7b2cfe",
    "https://onchaingm.com/chains/ink.svg",
    ["Ink"],
    "v3",
    "v2",
    "0xA052A8Fb70Cf657a4712f8FF1D2F32d2c9B36A9a",
    "0x116f939C0F3ac1e0fF2CE3d169Bc6A3D2301d710"
  ],
  [
    "katana",
    "Katana",
    "Katana",
    "ETH",
    "black",
    "https://onchaingm.com/chains/katana.jpg",
    ["Katana"],
    "v3",
    "v2",
    "0x3A266Daf9BC318cAdc2a5cDE1c4D700d710634e5",
    "0xEaa578E7F71baEBC57dBD3345132262064433b0B"
  ],
  [
    "lens",
    "Lens",
    "Lens Mainnet",
    "GHO",
    "#000000",
    "https://onchaingm.com/chains/lens.svg",
    ["lens", "Lens"],
    "legacy",
    "v1",
    "0xb31F8Ee512C59F216aF0e723f0594d1683d1f760",
    "0x3ea9b64E558F49DAaE204960F306A0968d16b3C4"
  ],
  [
    "linea",
    "Linea",
    "Linea",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/linea.png",
    ["Linea"],
    "v3",
    "v2",
    "0x153477989A631b2b28232891D08BC89840ABeA21",
    "0xc4010879B01bD81200047dffEE48F4d6b4807945"
  ],
  [
    "lisk",
    "Lisk",
    "Lisk",
    "ETH",
    "#000000",
    "https://onchaingm.com/chains/lisk.svg",
    ["Lisk"],
    "legacy",
    "v1",
    "0xAB4fD1467faB1a7591882D5DFC3dE530897C93B8",
    "0x66e76394538B90d69f397579384b5162251c4b3D"
  ],
  [
    "mantaPacific",
    "Manta Pacific",
    "Manta Pacific",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/mantapacific.webp",
    ["Manta Pacific", "Manta"],
    "legacy",
    "v1",
    "0xd7D9964e433019e626cd7BB8803a89Ab50Fb08EF",
    "0x360fAE50d03e83B580c2B0A0764986777f8572ca"
  ],
  [
    "mantle",
    "Mantle",
    "Mantle",
    "MNT",
    "black",
    "https://onchaingm.com/chains/logoMantle.png",
    ["Mantle"],
    "v3",
    "v1",
    "0xA710521c78e9876fb651E273AbDb6cABBc9d4855",
    "0xaC385b784232ff523Db8cFE5da150910dA2344d0"
  ],
  [
    "megaETH",
    "MegaETH",
    "MegaETH",
    "ETH",
    "black",
    "https://onchaingm.com/chains/megaeth.svg",
    ["MegaETH", "Mega ETH"],
    "v3",
    "v2",
    "0x016ef0F56D7344d0E55f6BC2A20618E02DAE8BE0",
    "0xBee3d7eDD1bA7f475d454c1833B28fF42A68B053"
  ],
  [
    "metalL2",
    "Metal L2",
    "Metal L2",
    "ETH",
    "gray",
    "https://onchaingm.com/chains/logoMetal.png",
    ["Metal L2", "Metal"],
    "legacy",
    "v1",
    "0x70682de50Ddf81926dE509BEd7CD3a9FF684c17d",
    "0xAB4fD1467faB1a7591882D5DFC3dE530897C93B8"
  ],
  [
    "metis",
    "Metis",
    "Metis",
    "METIS",
    "#04d3fb",
    "https://onchaingm.com/chains/metis.svg",
    ["Metis"],
    "legacy",
    "v1",
    "0xB5eC04f944942d949156f2F75cdCA96C31532953",
    "0xb7B643ab0742B54903236B14cD519Ff5Fdc61Edb"
  ],
  [
    "mezo",
    "Mezo",
    "Mezo",
    "BTC",
    "black",
    "https://onchaingm.com/chains/mezo.jpg",
    ["Mezo"],
    "legacy",
    "v1",
    "0x8715c0B428B506c82492d8b7AEAd77199D0dC415",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "mode",
    "Mode",
    "Mode",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/mode.svg",
    ["Mode"],
    "legacy",
    "v1",
    "0x5dAB1E5e8B7cbB7Dfc875A33C839c7cfd3331392",
    "0x4B676b8064DC595D8b1C7FB4cd79Edfe41fE6d34"
  ],
  [
    "monad",
    "Monad Mainnet",
    "Monad Mainnet",
    "MON",
    "purple",
    "https://onchaingm.com/chains/monad.jpg",
    ["Monad Mainnet", "Monad"],
    "v3",
    "v1",
    "0x235e23954ACde3b6308A087Ee0C44a1a85F5D041",
    "0x59c27c39A126a9B5eCADdd460C230C857e1Deb35"
  ],
  [
    "morph",
    "Morph",
    "Morph",
    "ETH",
    "green",
    "https://onchaingm.com/chains/morph.webp",
    ["Morph"],
    "legacy",
    "v1",
    "0x7a8Ed5FB3E9B310c9c9DE78E605c2DaB35Ad2ccc",
    "0x21F086297399f0D1bE6d881339c6D4a1692C34D8"
  ],
  [
    "opBNB",
    "opBNB",
    "opBNB",
    "BNB",
    "yellow",
    "https://onchaingm.com/chains/logoBsc.png",
    ["opBNB"],
    "legacy",
    "v1",
    "0xaB58759588A9E34c283528703Dff8E1001b84169",
    "0x0c77b95493d7AA5974229dFEdea61687523B4405"
  ],
  [
    "optimism",
    "Optimism",
    "Optimism",
    "ETH",
    "#fc0c2c",
    "https://onchaingm.com/chains/optimism.svg",
    ["Optimism"],
    "v3",
    "v2",
    "0x7a6cBf1C52F1EA604971AcC941A76Ea8a641B0AB",
    "0x306D3211a2DAa5c260daCCA68Dc5Ae05C8b00e4a"
  ],
  [
    "plasma",
    "Plasma",
    "Plasma",
    "XPL",
    "#8a9794",
    "https://onchaingm.com/chains/Plasma.jpg",
    ["Plasma"],
    "v3",
    "v2",
    "0xC9F0ea5DD7D83Fb1A7fcD96F21FB0BdCe59d25D6",
    "0xE391B8a9305330a419027Ac49cD0B9fbFDa97BFa"
  ],
  [
    "plume",
    "Plume Mainnet",
    "Plume Mainnet",
    "PLUME",
    "black",
    "https://onchaingm.com/chains/plume.jpg",
    ["Plume Mainnet", "Plume"],
    "v3",
    "v1",
    "0x8Afd2C9E65bcb9fFDa4988eaF95976742a5213E5",
    "0xF80277D58d858133beA20241BAC8a4469d838eA0"
  ],
  [
    "polygon",
    "Polygon",
    "Polygon",
    "POL",
    "#8f33d3",
    "https://onchaingm.com/chains/polygon.svg",
    ["Polygon"],
    "v3",
    "v1",
    "0x193BD80c4Ab0E8261Db61fC3243f7D9643c05e36",
    "0x6956BeB44F34cB7AA24199228fA85c4eA35911eA"
  ],
  [
    "ronin",
    "Ronin",
    "Ronin",
    "RON",
    "blue",
    "https://onchaingm.com/chains/Ronin.webp",
    ["Ronin"],
    "legacy",
    "v1",
    "0xF81Ceb493a593eF5c8961eFdE6354bf65cE0c984",
    "0x2d91014C9Ab33821C4Fa15806c63D2C053cdD10c"
  ],
  [
    "scroll",
    "Scroll",
    "Scroll",
    "ETH",
    "yellow",
    "https://onchaingm.com/chains/scroll.svg",
    ["Scroll"],
    "legacy",
    "v1",
    "0xcE8c1FcDD440b4Fd6e6c236568C74e6022767c97",
    "0x560d5D0b7D3B8b1d19DC06b2131CB1F11661e217"
  ],
  [
    "seiNetwork",
    "Sei Network",
    "Sei Network",
    "SEI",
    "black",
    "https://onchaingm.com/chains/sei.webp",
    ["Sei Network", "Sei"],
    "legacy",
    "v1",
    "0x8715c0B428B506c82492d8b7AEAd77199D0dC415",
    "0x1fb59f46ca5965593e0a0ef96e5c561613cea98b"
  ],
  [
    "shape",
    "Shape",
    "Shape",
    "ETH",
    "pink",
    "https://onchaingm.com/chains/logoShape.png",
    ["Shape"],
    "legacy",
    "v1",
    "0x8070Cb690720A90B5d543483e7B6548a29954982",
    "0x8F7daB4508D792416a1C4911464613299642952a"
  ],
  [
    "somnia",
    "Somnia",
    "Somnia",
    "SOMI",
    "purple",
    "https://onchaingm.com/chains/logoSomnia.png",
    ["Somnia"],
    "legacy",
    "v1",
    "0x8Afd2C9E65bcb9fFDa4988eaF95976742a5213E5",
    "0xc0443A08281766695B7b3A93F1d925d323b5070B"
  ],
  [
    "soneium",
    "Soneium",
    "Soneium",
    "ETH",
    "black",
    "https://onchaingm.com/chains/soneium.svg",
    ["Soneium"],
    "v3",
    "v2",
    "0x8ADA1808cc5ed8493836e6A79080ea0ea2f008eC",
    "0x9beCa318A8F01Be6233CaE0a44b1bf52248fa3DF"
  ],
  [
    "sonic",
    "Sonic",
    "Sonic",
    "S",
    "black",
    "https://onchaingm.com/chains/sonic.webp",
    ["Sonic"],
    "v3",
    "v1",
    "0xBBcbef909ef102F7B7Bc76c2582CA973F394035C",
    "0x8942887f80a10FD19Dc931B6Ba5aD861A93f4C80"
  ],
  [
    "stable",
    "Stable",
    "Stable",
    "gUSDT",
    "black",
    "https://onchaingm.com/chains/stable.jpg",
    ["Stable"],
    "legacy",
    "v1",
    "0x016ef0F56D7344d0E55f6BC2A20618E02DAE8BE0",
    "0x235e23954ACde3b6308A087Ee0C44a1a85F5D041"
  ],
  [
    "story",
    "Story",
    "Story",
    "IP",
    "blue",
    "https://onchaingm.com/chains/story.jpg",
    ["Story"],
    "legacy",
    "v1",
    "0x0fEa1dE3f1dfDAa0E0CB848aa85625Ce2433689B",
    "0xF81E1E09a1d47E1866767852dD115cA7FBB9a921"
  ],
  [
    "superposition",
    "Superposition",
    "Superposition",
    "ETH",
    "black",
    "https://onchaingm.com/chains/superposition.jpg",
    ["Superposition"],
    "legacy",
    "v1",
    "0x1e1fBE259FfBBdE253BA24ebF1BFbD7780DD1892",
    "0x1fE424F34FcbFcb63376988f26d994baEC2efD81"
  ],
  [
    "superseed",
    "Superseed",
    "Superseed",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/logoSuperseed.png",
    ["Superseed"],
    "legacy",
    "v1",
    "0xcc90b8E53f59708a429322adEC90376823AC3b17",
    "0xd4B4A561790afeBbB691911Fc83738C24190A17c"
  ],
  [
    "swanChain",
    "Swan Chain",
    "Swan Chain",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/logoSwan.png",
    ["Swan Chain", "Swan"],
    "legacy",
    "v1",
    "0xb7B643ab0742B54903236B14cD519Ff5Fdc61Edb",
    "0x1760cE440Ee86fF96cAe288118C09061d847AFE6"
  ],
  [
    "swell",
    "Swell",
    "Swell",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/swellchain.jpg",
    ["Swell"],
    "legacy",
    "v1",
    "0xBBcbef909ef102F7B7Bc76c2582CA973F394035C",
    "0x30931d3D2690B09F6Ceaf96a12E408A4b9B07147"
  ],
  [
    "taiko",
    "Taiko",
    "Taiko",
    "ETH",
    "yellow",
    "https://onchaingm.com/chains/taiko.png",
    ["Taiko"],
    "legacy",
    "v1",
    "0xB087883444cF86DB0249CDeD5562fD6a1F3CFE99",
    "0x65bd329081E23938D4d9Cea7e3B6Bd3035ec8b77"
  ],
  [
    "uniChain",
    "UniChain",
    "UniChain",
    "ETH",
    "#f726c9",
    "https://onchaingm.com/chains/unichain.svg",
    ["UniChain", "Uni Chain"],
    "v3",
    "v2",
    "0x99ab62B16Fd4d91e31724eE753A71D9253b941D3",
    "0x90e56d2BA03e927861293f1F8D254f24e59A9764"
  ],
  [
    "world",
    "World",
    "World",
    "ETH",
    "purple",
    "https://onchaingm.com/chains/world.svg",
    ["World Chain", "World"],
    "legacy",
    "v1",
    "0x58A7f5d2a1E883C40010CABc41434C17f10669b0",
    "0xE045D2f56698ABEc832d43930f404A5522ff66D9"
  ],
  [
    "xLayer",
    "X Layer",
    "X Layer",
    "OKB",
    "black",
    "https://onchaingm.com/chains/xlayer.webp",
    ["X Layer"],
    "legacy",
    "v1",
    "0xFf768644b77058Aa8ed0c7E774686C1403aaaeeB",
    "0x84A2dc4fd3EFBbAcCc2f2edfC65F1067545275c8"
  ],
  [
    "xrplEvm",
    "XRPL EVM",
    "XRPL EVM",
    "XRP",
    "black",
    "https://onchaingm.com/chains/xprl.png",
    ["XRPL EVM", "XRPL"],
    "legacy",
    "v1",
    "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    "0xe0bCb2bF209254B641b26F836985b2384B2Cd77F"
  ],
  [
    "zircuit",
    "Zircuit",
    "Zircuit",
    "ETH",
    "green",
    "https://onchaingm.com/chains/zircuit-mainnet.png",
    ["Zircuit"],
    "legacy",
    "v1",
    "0x2d76f71eDa2B790750a7Cf0cE174Fd66029009c5",
    "0xeAbc990398DdF9F7cC44c9167Ff95B7CeE2C88f4"
  ],
  [
    "zkSync",
    "zkSync",
    "zkSync",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/logoZksync.png",
    ["zkSync", "zkSync Era"],
    "legacy",
    "v1",
    "0x648F32bdda298335009732ba16705f887f108e49",
    "0x89fd0d4b8511e2a5cfdb835565d5eaa7afe72462"
  ],
  [
    "zora",
    "Zora",
    "Zora",
    "ETH",
    "black",
    "https://onchaingm.com/chains/zora.svg",
    ["Zora"],
    "legacy",
    "v1",
    "0xC15D368aCaB9C611d423FD4b97C5720cF9709CCB",
    "0x00bEF51eaB7f3D1CA6A29Fe72BdB7ddD8a5dCE72"
  ]
];

const testnets = [
  [
    "arcTestnet",
    "Arc Testnet",
    "Arc Testnet",
    "USDC",
    "black",
    "https://onchaingm.com/chains/arc.jpg",
    ["Arc Testnet", "Arc"],
    "legacy",
    "v1",
    "0x363cC75a89aE5673b427a1Fa98AFc48FfDE7Ba43",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "dacInceptionTestnet",
    "DAC Inception Testnet",
    "DAC Inception Testnet",
    "tDACC",
    "purple",
    "https://onchaingm.com/chains/dac.jpg",
    ["DAC Inception Testnet"],
    "legacy",
    "v1",
    "0x151B7a4dd5f687D122dd12eBBBfA8Bb71Ea86820",
    "0x26bdd7CCbd5EdA032625F74cE5d550384B8F299b"
  ],
  [
    "giwaSepolia",
    "Giwa Sepolia",
    "Giwa Sepolia",
    "ETH",
    "blue",
    "https://onchaingm.com/chains/giwa.svg",
    ["Giwa Sepolia"],
    "legacy",
    "v1",
    "0x7fbc940561892EB797B78Bf9AAd9511Ab4328fC0",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "iopnTestnet",
    "IOPN Testnet",
    "IOPN Testnet",
    "OPN",
    "black",
    "https://onchaingm.com/chains/iopn.jpg",
    ["IOPN Testnet", "IOPN"],
    "legacy",
    "v1",
    "0x178f55FaA0845Ae2e6348d53B9Ff3E869916b939",
    "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7"
  ],
  [
    "kiiChain",
    "Kii Chain",
    "Kii Chain",
    "KII",
    "#5b57af",
    "https://onchaingm.com/chains/kii.jpg",
    ["Kii Chain", "Kii"],
    "legacy",
    "v1",
    "0x363cC75a89aE5673b427a1Fa98AFc48FfDE7Ba43",
    "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7"
  ],
  [
    "litVMTestnet",
    "LitVM Testnet",
    "LitVM Testnet",
    "zkLTC",
    "blue",
    "https://onchaingm.com/chains/litvm.svg",
    ["LitVM Testnet"],
    "legacy",
    "v1",
    "0xA0692f67ffcEd633f9c5CfAefd83FC4F21973D01",
    "0x59c27c39A126a9B5eCADdd460C230C857e1Deb35"
  ],
  [
    "neuraTestnet",
    "Neura Testnet",
    "Neura Testnet",
    "ANKR",
    "purple",
    "https://onchaingm.com/chains/neura.jpg",
    ["Neura Testnet"],
    "legacy",
    "v1",
    "0x235e23954ACde3b6308A087Ee0C44a1a85F5D041",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "pushTestnet",
    "Push Testnet",
    "Push Testnet",
    "PC",
    "purple",
    "https://onchaingm.com/chains/push.jpg",
    ["Push Testnet", "Push"],
    "legacy",
    "v1",
    "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "rise",
    "RISE",
    "RISE",
    "ETH",
    "#000000",
    "https://onchaingm.com/chains/rice.jpg",
    ["RISE"],
    "legacy",
    "v1",
    "0x258eEfadE39fFE8379B589222E36a3e96e51268B",
    "0xA8f5448Ed409CD255543c733610e0FB5FbABa0fb"
  ],
  [
    "robinhoodChainTestnet",
    "Robinhood Chain Testnet",
    "Robinhood Chain Testnet",
    "ETH",
    "green",
    "https://onchaingm.com/chains/robinhood.png",
    ["Robinhood Chain Testnet"],
    "legacy",
    "v1",
    "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ],
  [
    "simpleChainTestnet",
    "SimpleChain Testnet",
    "SimpleChain Testnet",
    "SRW",
    "blue",
    "https://onchaingm.com/chains/simplechain.jpg",
    ["SimpleChain Testnet"],
    "legacy",
    "v1",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2",
    "0x59c27c39A126a9B5eCADdd460C230C857e1Deb35"
  ],
  [
    "x1EcoChainTestnet",
    "X1 EcoChain Testnet",
    "X1 EcoChain Testnet",
    "X1T",
    "green",
    "https://onchaingm.com/chains/x1logo.svg",
    ["X1 EcoChain Testnet"],
    "legacy",
    "v1",
    "0xC21dF1Bb620ebe7f5aE0144df50DE28ce0D47ae7",
    "0xa3d9Fbd0edB10327ECB73D2C72622E505dF468a2"
  ]
];

const chainRef = {
  abstract: "abstract",
  ancient8: "ancient8",
  apeChain: "apeChain",
  arbitrum: "arbitrum",
  arbitrumNova: "arbitrumNova",
  arcTestnet: "arcTestnet",
  avalanche: "avalanche",
  b3: "b3",
  base: "base",
  berachain: "berachain",
  blast: "blast",
  bnbChain: "bsc",
  bob: "bob",
  boba: "boba",
  celo: "celo",
  citreaMainnet: "citreaMainnet",
  codexMainnet: "codex",
  cyber: "cyber",
  dacInceptionTestnet: "dacInceptionTestnet",
  ethereum: "mainnet",
  etherlink: "etherlink",
  flare: "flare",
  fraxtal: "fraxtal",
  giwaSepolia: "giwaSepolia",
  gravity: "gravity",
  hemi: "hemi",
  hyperEvm: "hyperEvm",
  ink: "ink",
  iopnTestnet: "iopnTestnet",
  katana: "katana",
  kiiChain: "kiiChainTestnet",
  lens: "CHAIN",
  linea: "linea",
  lisk: "lisk",
  litVMTestnet: "litVmTestnet",
  mantaPacific: "manta",
  mantle: "mantle",
  megaETH: "megaEth",
  metalL2: "metalL2",
  metis: "metis",
  mezo: "mezo",
  mode: "mode",
  monad: "monad",
  morph: "morph",
  neuraTestnet: "neuraTestnet",
  opBNB: "opBNB",
  optimism: "optimism",
  plasma: "plasma",
  plume: "plume",
  polygon: "polygon",
  pushTestnet: "pushTestnet",
  rise: "riseTestnet",
  robinhoodChainTestnet: "robinhoodChainTestnet",
  ronin: "ronin",
  scroll: "scroll",
  seiNetwork: "sei",
  shape: "shape",
  simpleChainTestnet: "simpleChainTestnet",
  somnia: "somnia",
  soneium: "soneium",
  sonic: "sonic",
  stable: "stable",
  story: "story",
  superposition: "superposition",
  superseed: "superseed",
  swanChain: "swan",
  swell: "swellchain",
  taiko: "taiko",
  uniChain: "unichain",
  world: "worldchain",
  x1EcoChainTestnet: "x1EcoChainTestnet",
  xLayer: "xLayer",
  xrplEvm: "xrplevm",
  zeroGMainnet: "zeroGMainnet",
  zircuit: "zircuit",
  zkSync: "zksync",
  zora: "zora"
};

const SOURCE_NETWORK_ORDER = [
  "base",
  "soneium",
  "ink",
  "uniChain",
  "megaETH",
  "plume",
  "plasma",
  "superposition",
  "arbitrum",
  "linea",
  "ethereum",
  "celo",
  "hyperEvm",
  "optimism",
  "bnbChain",
  "polygon",
  "katana",
  "lens",
  "berachain",
  "abstract",
  "monad",
  "world",
  "lisk",
  "zkSync",
  "zora",
  "superseed",
  "mode",
  "somnia",
  "citreaMainnet",
  "seiNetwork",
  "avalanche",
  "mantaPacific",
  "scroll",
  "mezo",
  "mantle",
  "sonic",
  "morph",
  "opBNB",
  "cyber",
  "arbitrumNova",
  "gravity",
  "stable",
  "blast",
  "bob",
  "ronin",
  "apeChain",
  "zircuit",
  "fraxtal",
  "flare",
  "taiko",
  "metalL2",
  "hemi",
  "swell",
  "story",
  "xrplEvm",
  "swanChain",
  "ancient8",
  "xLayer",
  "etherlink",
  "shape",
  "codexMainnet",
  "zeroGMainnet",
  "b3",
  "boba",
  "metis",
  "dacInceptionTestnet",
  "simpleChainTestnet",
  "arcTestnet",
  "robinhoodChainTestnet",
  "litVMTestnet",
  "giwaSepolia",
  "rise",
  "kiiChain",
  "neuraTestnet",
  "pushTestnet",
  "x1EcoChainTestnet",
  "iopnTestnet"
];

const formatEntry = ([
  id,
  name,
  mainnetName,
  symbol,
  accentColor,
  logoUrl,
  keywords,
  gmVersion,
  deployVersion,
  gmContract,
  deployContract
]) => {
  const chain = chainRef[id];
  const gmLines = gmContract
    ? `    gmContract: "${gmContract}",\n    gmVersion: "${gmVersion}",\n`
    : "";

  return `  ${id}: {
    accentColor: "${accentColor}",
    chain: ${chain},
    chainId: ${chain}.id,
    deployContract: "${deployContract}",
    deployVersion: "${deployVersion}",
${gmLines}    id: "${id}",
    keywords: ${JSON.stringify(keywords)},
    logoUrl: "${logoUrl}",
    mainnetName: "${mainnetName}",
    name: "${name}",
    symbol: "${symbol}"
  }`;
};

const allNetworksMap = new Map(
  [...networks, ...testnets].map((entry) => [entry[0], entry])
);

const CARD_NETWORK_IDS = new Set([
  "lens",
  "base",
  "soneium",
  "ink",
  "uniChain",
  "megaETH",
  "plume",
  "arbitrum",
  "linea",
  "ethereum",
  "celo",
  "optimism",
  "dacInceptionTestnet",
  "simpleChainTestnet",
  "arcTestnet",
  "robinhoodChainTestnet",
  "litVMTestnet",
  "giwaSepolia",
  "rise",
  "kiiChain",
  "neuraTestnet",
  "pushTestnet",
  "x1EcoChainTestnet",
  "iopnTestnet"
]);

const orderedIds = SOURCE_NETWORK_ORDER.filter(
  (id) => CARD_NETWORK_IDS.has(id) && allNetworksMap.has(id)
);
const missingIds = [...CARD_NETWORK_IDS].filter(
  (id) => allNetworksMap.has(id) && !orderedIds.includes(id)
);

if (missingIds.length > 0) {
  console.warn("Networks not in SOURCE_NETWORK_ORDER:", missingIds);
  orderedIds.push(...missingIds.sort());
}

const entries = orderedIds
  .map((id) => formatEntry(allNetworksMap.get(id)))
  .join(",\n");
const orderExport = orderedIds.map((id) => `  "${id}"`).join(",\n");

const output = `import type { Address, Chain } from "viem";
import {
  arbitrum,
  arcTestnet,
  base,
  celo,
  giwaSepolia,
  ink,
  linea,
  mainnet,
  optimism,
  plume,
  riseTestnet,
  unichain
} from "viem/chains";
import {
  dacInceptionTestnet,
  iopnTestnet,
  kiiChainTestnet,
  litVmTestnet,
  megaEth,
  neuraTestnet,
  pushTestnet,
  robinhoodChainTestnet,
  simpleChainTestnet,
  soneium,
  x1EcoChainTestnet
} from "@/data/acrossChains";
import { CHAIN } from "@/data/chain";

export type OnchainGmNetworkId = string;
export type OnchainGmGmVersion = "legacy" | "v3";
export type OnchainGmDeployVersion = "v1" | "v2";

export interface OnchainGmNetwork {
  accentColor: string;
  chain: Chain;
  chainId: number;
  deployContract: Address;
  deployVersion: OnchainGmDeployVersion;
  gmContract?: Address;
  gmVersion?: OnchainGmGmVersion;
  id: OnchainGmNetworkId;
  keywords: string[];
  logoUrl: string;
  mainnetName: string;
  name: string;
  symbol: string;
}

export const ONCHAIN_GM_ABI = [
  {
    inputs: [{ name: "referrer", type: "address" }],
    name: "onChainGM",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "timeUntilNextGM",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "GM_FEE",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "GM_FEE_WITH_REFERRAL",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getCurrentFees",
    outputs: [
      { name: "feeInWei", type: "uint256" },
      { name: "feeWithReferralInWei", type: "uint256" },
      { name: "feeUSD", type: "uint256" },
      { name: "feeWithReferralUSD", type: "uint256" },
      { name: "ethPriceUSD", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_DEPLOY_FACTORY_ABI = [
  {
    inputs: [],
    name: "deploy",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [],
    name: "DEPLOYMENT_FEE",
    outputs: [{ type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_DEPLOY_FACTORY_V2_ABI = [
  {
    inputs: [{ name: "referral", type: "address" }],
    name: "deploy",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [],
    name: "getCurrentFees",
    outputs: [
      { name: "normalWei", type: "uint256" },
      { name: "referralWei", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ONCHAIN_GM_NETWORKS: Record<string, OnchainGmNetwork> = {
${entries}
};

export const ONCHAIN_GM_NETWORK_ORDER = [
${orderExport}
] as const;

const onchainGmNetworkSortIndex = new Map<string, number>(
  ONCHAIN_GM_NETWORK_ORDER.map((networkId, index) => [networkId, index])
);

export const getOnchainGmNetworkSortIndex = (id: OnchainGmNetworkId): number =>
  onchainGmNetworkSortIndex.get(id) ?? Number.MAX_SAFE_INTEGER;

export const sortOnchainGmNetworks = (
  values: OnchainGmNetwork[]
): OnchainGmNetwork[] =>
  [...values].sort(
    (left, right) =>
      getOnchainGmNetworkSortIndex(left.id) -
        getOnchainGmNetworkSortIndex(right.id) ||
      left.name.localeCompare(right.name)
  );

export const ONCHAIN_GM_REFERRER =
  "0x2032360d868912867d7d0c3cee9c08f0a3d2ead9" as const;
`;

writeFileSync(resolve("src/data/onchainGm.ts"), output);
console.log("Wrote", networks.length + testnets.length, "networks");
