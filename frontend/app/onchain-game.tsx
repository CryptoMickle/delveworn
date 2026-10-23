"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGameAudio } from "./use-game-audio";
import { transactionFailureMessage } from "./transaction-feedback";
import { somniaSessionFailureMessage } from "./somnia-session-feedback";
import { GameLogo } from "./game-logo";
import { RunResultShare } from "./run-result-share";
import { siteUrl } from "./site-origin";
import { somniaTimingCopy } from "./deployment-copy";
import { OnchainWalletControls } from "./onchain-wallet-controls";
import { OnchainProfileEditor } from "./onchain-profile/editor";
import { OnchainFaucet } from "./onchain-faucet";
import { GameAutoScroll } from "./game-auto-scroll";
import { createWalletViewGuard, type WalletView } from "./wallet-view-guard";
import { DungeonRecovery } from "./between-rooms";
import { DungeonRunEnd } from "./run-end";
import type { RunCardData } from "./run-card";
import {
  createWalletClient,
  custom,
  decodeEventLog,
  encodeFunctionData,
  getAddress,
  toHex,
  type Address,
  type EIP1193Provider,
} from "viem";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  WagmiProvider,
  useChainId,
  useConnect,
  useConnection,
  useDisconnect,
  useConnectors,
} from "wagmi";
import { Hooks } from "rise-wallet/wagmi";
import { P256, PublicKey, Signature } from "ox";
import {
  describeRelicEquipImpact,
  RELIC_RARITY_LABELS,
  getOfferedRelics,
  getRelicDefinition,
} from "./relics";
import { runtimeNowMs } from "./runtime-time";
import { legacyFrontendSnapshotAbi } from "./legacy-snapshot";
import type { MonsterType } from "./practice/engine";
import type { RoomView, SceneCue } from "./dungeon/scene";
import { EndlessRoom } from "./dungeon/endless-room";
import { DesktopNavigation } from "./desktop-navigation";
import {
  acknowledgeOnchainLoot,
  applyConfirmedOnchainPresentation,
  canUseOnchainPresentationAction,
  confirmedOnchainCombatCue,
  createOnchainPresentationState,
  engageOnchainEncounter,
  onchainDoorDecision,
  onchainPresentationKey,
  onchainPresentationPhase,
  onchainPresentationScope,
  onchainRoomLoot,
} from "./onchain-presentation";
import {
  EMPTY_PENDING_ROOM_LOOT,
  DUNGEON_CUSTOM_ERROR_ABI,
  PENDING_ROOM_LOOT_ABI_PARAMETER,
  V4_SESSION_FUNCTION_SIGNATURES,
  V4_SESSION_SIGNATURE_BY_ACTION,
  V4_SNAPSHOT_FUNCTION_SIGNATURE,
  bytecodeAdvertisesFunction,
  createFrontendSnapshotV4AbiParameter,
  executePendingLootAction,
  handleSnapshotCapabilityFailure,
  inheritSnapshotCapabilityProof,
  isMissingSnapshotSelectorError,
  markSnapshotCapabilitySupported,
  parseFrontendSnapshotV4,
  potionInventoryWithPendingLoot,
  scopedSnapshotCapabilities,
  selectorForSessionSignature,
  sessionPermissionAllows,
  shouldProbeSnapshotCapability,
  type SnapshotCapabilitiesBySource,
  type V4LootAction,
} from "./onchain-v4";
import {
  BossRelicReward,
  CombatActionDock,
  DungeonEntry,
  DungeonBattle,
  DungeonLog,
  GameHeader,
  GameHud,
  GoldAmount,
  RelicArtwork,
  RelicCollection,
  RoomProgressLine,
  SmallStat,
} from "./game-ui";
import { createRiseShredsClient } from "./rise-shreds-client";
import { metaMaskConnectionFailureMessage, selectMetaMaskConnector } from "./metamask-connection";
import { getConnection } from "wagmi/actions";
import { connectOrReuseWallet } from "./wallet-connection";
import {
  ACTION_READY_POLL_MS,
  ACTION_READY_TIMEOUT_MS,
  ACTIVE_CHAIN,
  ACTIVE_CHAIN_ID,
  ACTIVE_ECOSYSTEM_NAME,
  ACTIVE_NETWORK_LABEL,
  DUNGEON_ADDRESS,
  DUNGEON_EXPLORER_URL,
  MIN_VRF_DISPLAY_MS,
  RISE_WALLET_CONNECTOR_ID,
  SESSION_DURATION_SECONDS,
  TESTNET_POLLING_MS,
  VRF_CANONICAL_FALLBACK_MS,
  VRF_DELAYED_NOTICE_MS,
  activeInstantPlayProvider,
  activeRandomnessProviderLabel,
  connectedNetworkLabel,
  delayedRandomnessText,
  delayedRandomnessTitle,
  ensureActiveChain,
  eventWebSocketClient,
  isMetaMaskConnector,
  isRiseWalletConnector,
  publicClient,
  runtimeFooterLabel,
  sessionStorageKey,
  shouldRequestInstantPlayApproval,
  supportsInstantPlay,
  supportsRandomnessRetry,
  supportsThirdwebSessionKeys,
  wagmiConfig,
} from "./page-runtime-bindings";
import {
  clearSomniaSessionRecord,
  readSomniaSessionRecord,
  setSomniaSessionMode,
  wantsSomniaSessionMode,
  writeSomniaSessionRecord,
} from "./somnia-session-storage";
import {
  type SomniaSessionHandle,
  type SomniaSessionTransactionPhase,
} from "./somnia-session-keys";
import {
  canResolveVrfState,
  canonicalStateShowsSubmittedAction,
} from "./onchain-vrf";
import {
  isExplicitWalletRejection,
  pollForCanonicalRecovery,
} from "./onchain-recovery";

/*
  ============================================================
  DELVEWORN V8.6.9b
  VRF RETRY RECOVERY + TYPESCRIPT BUILD FIXES
  ============================================================
*/

const FRONTEND_SNAPSHOT_RETRY_MS = 5_000;

const SESSION_STATUS_TIMEOUT_MS = 12_000;
const SESSION_STATUS_POLL_MS = 40;

/*
  ============================================================
  BALANCE CONSTANTS
  ============================================================
*/

const MAX_POTIONS = 5;
const STARTING_POTIONS = 3;

const CAMP_POTION_STOCK = 2;
const SUPPLY_POTION_STOCK = 2;

const NORMAL_COMBAT_POTION_LIMIT = 2;
const BOSS_COMBAT_POTION_LIMIT = 3;
const SAFE_POTION_HEAL = 25;

const CAMP_ARRIVAL_HEAL = 15;
const CAMP_REST_HEAL = 30;
const SUPPLY_BANDAGE_HEAL = 25;

const MAX_ARMOR_REDUCTION_PERCENT = 50;

/*
  ============================================================
  CHARACTERS
  ============================================================
*/

const MERCHANT_IMAGE =
  "/characters/merchant-quartermaster-kevin.webp?v=merchant-20260825-v3";

const MERCHANT_NAME =
  "Quartermaster Kevin";

/*
  ============================================================
  WALLET / CLIENTS
  ============================================================
*/

type InjectedProvider =
  Parameters<
    typeof custom
  >[0];

function asInjectedProvider(
  provider: unknown
): InjectedProvider {
  if (
    !provider ||
    typeof provider !==
      "object" ||
    !("request" in provider)
  ) {
    throw new Error(
      "Connected wallet did not expose an EIP-1193 provider."
    );
  }

  return provider as
    InjectedProvider;
}

async function createConnectedWalletClient(
  account:
    Address,

  provider:
    InjectedProvider
) {
  await ensureActiveChain(
    provider
  );

  return createWalletClient({
    account,

    chain:
      ACTIVE_CHAIN,

    transport:
      custom(
        provider
      ),
  });
}

const realtimeClient =
  createRiseShredsClient();

/*
  ============================================================
  ABI
  ============================================================
*/

const frontendSnapshotAbiParameter = {
  name: "snapshot",
  type: "tuple",
  components: [
    { name: "hp", type: "uint256" },
    { name: "monsterHp", type: "uint256" },
    { name: "monsterMaxHp", type: "uint256" },
    { name: "roomsCleared", type: "uint256" },
    { name: "gold", type: "uint256" },
    { name: "potions", type: "uint256" },
    { name: "weaponLevel", type: "uint256" },
    { name: "armorLevel", type: "uint256" },
    { name: "monsterType", type: "uint8" },
    { name: "lastLootType", type: "uint8" },
    { name: "lastLootAmount", type: "uint256" },
    { name: "hasStarted", type: "bool" },
    { name: "active", type: "bool" },
    { name: "attackMin", type: "uint256" },
    { name: "attackMax", type: "uint256" },
    { name: "monsterMin", type: "uint256" },
    { name: "monsterMax", type: "uint256" },
    { name: "requestId", type: "uint256" },
    { name: "requestKind", type: "uint8" },
    { name: "playerDamage", type: "uint256" },
    { name: "monsterDamage", type: "uint256" },
    { name: "critical", type: "bool" },
    { name: "campOpen", type: "bool" },
    { name: "restUsed", type: "bool" },
    { name: "campPotionPurchases", type: "uint256" },
    { name: "combatPotionUses", type: "uint256" },
    { name: "supplyOpen", type: "bool" },
    { name: "bandageUsed", type: "bool" },
    { name: "supplyPotionPurchases", type: "uint256" },
    { name: "equippedRelic", type: "uint8" },
    { name: "relicOfferAvailable", type: "bool" },
    { name: "relicOfferRarity", type: "uint8" },
    { name: "maxHp", type: "uint256" },
    { name: "criticalChance", type: "uint256" },
    { name: "relicReviveUsed", type: "bool" },
  ],
} as const;

const frontendSnapshotV3AbiParameter = {
  name: "snapshot",
  type: "tuple",
  components: [
    {
      name: "base",
      type: "tuple",
      components:
        frontendSnapshotAbiParameter.components,
    },
    { name: "relicOffer", type: "uint8" },
    { name: "ownedRelicsMask", type: "uint16" },
    { name: "relicCounts", type: "uint16[15]" },
    { name: "baseMaxHp", type: "uint256" },
    { name: "stormMax", type: "uint256" },
  ],
} as const;

const frontendSnapshotV4AbiParameter =
  createFrontendSnapshotV4AbiParameter(
    frontendSnapshotV3AbiParameter.components
  );

const dungeonAbi = [
  ...DUNGEON_CUSTOM_ERROR_ABI,
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: "player",
        type: "address",
      },
      {
        indexed: true,
        name: "requestId",
        type: "uint256",
      },
      {
        indexed: false,
        name: "kind",
        type: "uint8",
      },
      {
        indexed: false,
        name: "numberCount",
        type: "uint32",
      },
    ],
    name: "RandomnessRequested",
    type: "event",
  },

  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: "player",
        type: "address",
      },
      {
        indexed: true,
        name: "requestId",
        type: "uint256",
      },
      {
        indexed: false,
        name: "kind",
        type: "uint8",
      },
    ],
    name: "RandomnessFulfilled",
    type: "event",
  },

  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        name: "player",
        type: "address",
      },
      {
        indexed: true,
        name: "oldRequestId",
        type: "uint256",
      },
      {
        indexed: true,
        name: "newRequestId",
        type: "uint256",
      },
      {
        indexed: false,
        name: "kind",
        type: "uint8",
      },
    ],
    name: "RandomnessRetried",
    type: "event",
  },

  {
    inputs: [],
    name: "startGame",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "attack",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "stormAttack",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "usePotion",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "enterNextRoom",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "collectLoot",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "discardLoot",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [
      {
        name: "relic",
        type: "uint8",
      },
    ],
    name: "chooseRelic",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [
      {
        name: "equip",
        type: "bool",
      },
    ],
    name: "claimRelic",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [
      {
        name: "relic",
        type: "uint8",
      },
    ],
    name: "equipOwnedRelic",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "retryRandomness",
    outputs: [
      {
        name: "newRequestId",
        type: "uint256",
      },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],
    name: "randomnessRetryAvailable",
    outputs: [
      {
        name: "",
        type: "bool",
      },
    ],
    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "",
        type: "address",
      },
    ],
    name: "pendingRequestTimestamp",
    outputs: [
      {
        name: "",
        type: "uint256",
      },
    ],
    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [],
    name: "VRF_TIMEOUT",
    outputs: [
      {
        name: "",
        type: "uint256",
      },
    ],
    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [],
    name: "supplyBuyBandage",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "supplyBuyPotion",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "campRest",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "campBuyPotion",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "campBuyWeapon",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [],
    name: "campBuyArmor",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },

  {
    inputs: [
      {
        name: "",
        type: "address",
      },
    ],

    name: "players",

    outputs: [
      {
        name: "hp",
        type: "uint256",
      },
      {
        name: "monsterHp",
        type: "uint256",
      },
      {
        name: "monsterMaxHp",
        type: "uint256",
      },
      {
        name: "roomsCleared",
        type: "uint256",
      },
      {
        name: "gold",
        type: "uint256",
      },
      {
        name: "potions",
        type: "uint256",
      },
      {
        name: "weaponLevel",
        type: "uint256",
      },
      {
        name: "armorLevel",
        type: "uint256",
      },
      {
        name: "monsterType",
        type: "uint8",
      },
      {
        name: "lastLootType",
        type: "uint8",
      },
      {
        name: "lastLootAmount",
        type: "uint256",
      },
      {
        name: "hasStarted",
        type: "bool",
      },
      {
        name: "active",
        type: "bool",
      },
    ],

    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],

    name: "combatSnapshot",

    outputs: [
      {
        name: "attackMin",
        type: "uint256",
      },
      {
        name: "attackMax",
        type: "uint256",
      },
      {
        name: "monsterMin",
        type: "uint256",
      },
      {
        name: "monsterMax",
        type: "uint256",
      },
      {
        name: "requestId",
        type: "uint256",
      },
      {
        name: "requestKind",
        type: "uint8",
      },
      {
        name: "playerDamage",
        type: "uint256",
      },
      {
        name: "monsterDamage",
        type: "uint256",
      },
      {
        name: "critical",
        type: "bool",
      },
      {
        name: "campOpen",
        type: "bool",
      },
      {
        name: "restUsed",
        type: "bool",
      },
      {
        name: "campPotionPurchases",
        type: "uint256",
      },
      {
        name: "combatPotionUses",
        type: "uint256",
      },
      {
        name: "supplyOpen",
        type: "bool",
      },
      {
        name: "bandageUsed",
        type: "bool",
      },
      {
        name: "supplyPotionPurchases",
        type: "uint256",
      },
    ],

    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],

    name: "frontendSnapshot",

    outputs: [
      frontendSnapshotAbiParameter,
    ],

    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],

    name: "frontendSnapshotV3",

    outputs: [
      frontendSnapshotV3AbiParameter,
    ],

    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],
    name: "frontendSnapshotV4",
    outputs: [frontendSnapshotV4AbiParameter],
    stateMutability: "view",
    type: "function",
  },

  {
    inputs: [
      {
        name: "playerAddress",
        type: "address",
      },
    ],
    name: "pendingRoomLoot",
    outputs: PENDING_ROOM_LOOT_ABI_PARAMETER.components,
    stateMutability: "view",
    type: "function",
  },
] as const;

type FrontendSnapshotV3Availability = {
  supported: boolean | null;
  retryAfter: number;
};

const frontendSnapshotV3Availability: Record<
  "realtime" | "canonical",
  FrontendSnapshotV3Availability
> = {
  realtime: {
    supported: null,
    retryAfter: 0,
  },
  canonical: {
    supported: null,
    retryAfter: 0,
  },
};

const frontendSnapshotV4Availability =
  new Map<
    string,
    SnapshotCapabilitiesBySource
  >();

type CachedRelicSnapshot =
  NonNullable<
    Parameters<
      typeof playerStateFromFrontendSnapshot
    >[1]
  >;

const lastRelicSnapshotByPlayer =
  new Map<
    string,
    CachedRelicSnapshot
  >();



/*
  ============================================================
  REQUEST TYPES
  ============================================================
*/

enum RequestKind {
  None = 0,
  Monster = 1,
  Attack = 2,
  Storm = 3,
  Potion = 4,
}

type GameAction =
  | "startGame"
  | "attack"
  | "stormAttack"
  | "usePotion"
  | "enterNextRoom";

type LootAction = V4LootAction;

type CampAction =
  | "campRest"
  | "campBuyPotion"
  | "campBuyWeapon"
  | "campBuyArmor";

type SupplyAction =
  | "supplyBuyBandage"
  | "supplyBuyPotion";

type RelicAction =
  | "chooseRelic"
  | "claimRelic"
  | "equipOwnedRelic";

type PendingAction =
  | GameAction
  | LootAction
  | CampAction
  | SupplyAction
  | RelicAction;

type RecoveryAction =
  | "retryRandomness";

type SessionAction =
  | PendingAction
  | RecoveryAction;

const SESSION_FUNCTION_SIGNATURES = [
  "startGame()",
  "attack()",
  "stormAttack()",
  "usePotion()",
  "enterNextRoom()",
  "chooseRelic(uint8)",
  "claimRelic(bool)",
  "equipOwnedRelic(uint8)",
  "retryRandomness()",
  "supplyBuyBandage()",
  "supplyBuyPotion()",
  "campRest()",
  "campBuyPotion()",
  "campBuyWeapon()",
  "campBuyArmor()",
  ...V4_SESSION_FUNCTION_SIGNATURES,
] as const;

/*
  ============================================================
  MONSTER PERSONALITIES
  ============================================================
*/

type MonsterPersona = {
  name: string;
  species: string;
  rank?: string;
  image: string;
  flavor: string;
  chance: string;
  baseGold: number;
  encounters: string[];
  hitLines: string[];
  killLines: string[];
};

/*
  ------------------------------------------------------------
  ZOMBIES
  ------------------------------------------------------------
*/

const zombieVariants: MonsterPersona[] = [
  {
    name: "Grave Belle",

    species: "Zombie",

    image:
      "/monsters/zombie-1-grave-belle.webp?v=art-20260825-v2",

    flavor:
      "Technically deceased. Socially still very active.",

    chance: "45%",

    baseGold: 5,

    encounters: [
      "Grave Belle notices you. Personal boundaries immediately become optional.",

      "She's undead, stylish, and suspiciously happy to see you.",

      "Grave Belle looks you up and down. Apparently dinner has arrived.",

      "Death has done very little for her confidence.",
    ],

    hitLines: [
      "Personal space remains an unresolved issue.",

      "She seems pleased with herself.",

      "That was unnecessarily intimate.",

      "Apparently manners died first.",
    ],

    killLines: [
      "Grave Belle collapses dramatically. Even now, she commits to the performance.",

      "Grave Belle has died again. Awkward.",

      "Her second death was somehow more theatrical than the first.",

      "Grave Belle exits with all the subtlety of her entrance.",
    ],
  },

  {
    name: "Miss Morgue",

    species: "Zombie",

    image:
      "/monsters/zombie-2-miss-morgue.webp?v=art-20260825-v2",

    flavor:
      "She wants brains, compliments, and preferably both.",

    chance: "45%",

    baseGold: 5,

    encounters: [
      "Miss Morgue appears with the confidence of someone who has nothing left to lose.",

      "She smiles. You immediately regret being biologically active.",

      "Miss Morgue has arrived. She seems professionally interested in your pulse.",

      "She looks surprisingly cheerful for someone with no vital signs.",
    ],

    hitLines: [
      "She calls that bedside manner.",

      "Your insurance probably does not cover this.",

      "Miss Morgue seems delighted by the result.",

      "Medical ethics have left the dungeon.",
    ],

    killLines: [
      "Miss Morgue clocks out permanently. Again.",

      "Miss Morgue is no longer accepting patients.",

      "The consultation has been terminated.",

      "Cause of death: adventurer.",
    ],
  },

  {
    name: "Velvet Rot",

    species: "Zombie",

    image:
      "/monsters/zombie-3-velvet-rot.webp?v=art-20260825-v2",

    flavor:
      "Somewhere between a nightmare and a questionable dating decision.",

    chance: "45%",

    baseGold: 5,

    encounters: [
      "Velvet Rot enters like this is somehow your fault.",

      "She makes undeath look alarmingly deliberate.",

      "Velvet Rot gives you the kind of smile usually followed by paperwork.",

      "You suddenly understand why the dungeon has no dating app.",
    ],

    hitLines: [
      "That relationship escalated quickly.",

      "She takes your discomfort as encouragement.",

      "Velvet appears satisfied. You are less enthusiastic.",

      "This date is going badly.",
    ],

    killLines: [
      "Velvet Rot dramatically exits the relationship.",

      "There will not be a second date.",

      "Velvet Rot leaves behind several red flags and some gold.",

      "It's not you. It's the sword.",
    ],
  },

  {
    name: "Lady Decomposition",

    species: "Zombie",

    image:
      "/monsters/zombie-4-lady-decomposition.webp?v=art-20260825-v2",

    flavor:
      "Beauty fades. Apparently attitude does not.",

    chance: "45%",

    baseGold: 5,

    encounters: [
      "Lady Decomposition arrives fashionably late by several centuries.",

      "She has the posture of royalty and the circulation of furniture.",

      "Lady Decomposition looks offended that you are still alive.",

      "Apparently the aristocracy survives everything except decomposition.",
    ],

    hitLines: [
      "Nobility has spoken.",

      "She considers this appropriate etiquette.",

      "The aristocracy remains surprisingly hands-on.",

      "You have offended the undead upper class.",
    ],

    killLines: [
      "Lady Decomposition finally experiences downward mobility.",

      "The undead aristocracy has lost another member.",

      "Her reign ends with significantly less dignity than intended.",

      "The estate will be hearing about this.",
    ],
  },
];

/*
  ------------------------------------------------------------
  GOBLINS
  ------------------------------------------------------------
*/

const goblinVariants: MonsterPersona[] = [
  {
    name: "Gary",

    species: "Goblin",

    image:
      "/monsters/goblin-1-gary.webp?v=art-20260825-v2",

    flavor:
      "Gary has no plan, but he is extremely committed to it.",

    chance: "35%",

    baseGold: 8,

    encounters: [
      "Gary charges. Planning was apparently optional.",

      "Gary has mistaken confidence for competence.",

      "He has a knife, several bad ideas, and absolutely nothing to lose.",

      "Gary appears. Nobody requested Gary.",
    ],

    hitLines: [
      "This has significantly improved Gary's confidence.",

      "Gary looks shocked that this worked.",

      "Gary immediately considers himself a tactical genius.",

      "This was the best moment of Gary's week.",
    ],

    killLines: [
      "Gary has been promoted to former employee.",

      "Gary's plan has encountered a minor implementation issue.",

      "Gary is no longer available for comment.",

      "Gary finally runs out of confidence.",
    ],
  },

  {
    name: "Gribnob the Unqualified",

    species: "Goblin",

    image:
      "/monsters/goblin-2-kevin-the-unqualified.webp?v=art-20260825-v2",

    flavor:
      "Nobody knows who hired Gribnob. Gribnob included.",

    chance: "35%",

    baseGold: 8,

    encounters: [
      "Gribnob arrives carrying equipment he clearly does not understand.",

      "Gribnob has received absolutely no training for this.",

      "Someone gave Gribnob responsibility. This was a mistake.",

      "Gribnob looks prepared. This is misleading.",
    ],

    hitLines: [
      "Gribnob cannot believe that worked.",

      "His annual review is going surprisingly well.",

      "Gribnob briefly achieves competence.",

      "This will absolutely go on Gribnob's résumé.",
    ],

    killLines: [
      "Gribnob has failed probation.",

      "Gribnob's contract has been terminated with immediate effect.",

      "The hiring manager has several questions to answer.",

      "Gribnob's onboarding process ends abruptly.",
    ],
  },

  {
    name: "Gribble",

    species: "Goblin",

    image:
      "/monsters/goblin-3-gribble.webp?v=art-20260825-v2",

    flavor:
      "Gribble has discovered armor. Civilization may never recover.",

    chance: "35%",

    baseGold: 8,

    encounters: [
      "Gribble has acquired equipment and immediately become unbearable.",

      "Gribble appears to have discovered the concept of preparation.",

      "Someone armed Gribble properly. Find them.",

      "Gribble looks extremely proud of several stolen objects.",
    ],

    hitLines: [
      "Gribble's investment in equipment pays dividends.",

      "He is going to talk about that hit for weeks.",

      "Gribble considers this proof of superiority.",

      "His confidence reaches dangerous levels.",
    ],

    killLines: [
      "Gribble's technological revolution ends here.",

      "Civilization narrowly avoids the Gribble era.",

      "Gribble's equipment is now available on the secondary market.",

      "Progress has once again been contained.",
    ],
  },

  {
    name: "Gary's Supervisor",

    species: "Goblin",

    image:
      "/monsters/goblin-4-garys-supervisor.webp?v=art-20260825-v2",

    flavor:
      "You finally found the person responsible for Gary.",

    chance: "35%",

    baseGold: 8,

    encounters: [
      "Gary's Supervisor would like to discuss your recent performance.",

      "Management has become aware of the Gary situation.",

      "He has a title, a coat, and no visible qualifications.",

      "You finally meet the man who approved Gary.",
    ],

    hitLines: [
      "Management considers this constructive feedback.",

      "Your performance review is deteriorating.",

      "He calls this leadership.",

      "Apparently this qualifies as employee development.",
    ],

    killLines: [
      "Gary's Supervisor has been removed from management.",

      "The organization chart just improved.",

      "Gary is now effectively unsupervised. Somehow worse.",

      "Middle management takes another historic loss.",
    ],
  },
];

/*
  ------------------------------------------------------------
  ORCS
  ------------------------------------------------------------
*/

const orcVariants: MonsterPersona[] = [
  {
    name: "Thud",

    species: "Orc",

    image:
      "/monsters/orc-1-thud.webp?v=art-20260825-v2",

    flavor:
      "Thud hits first, thinks never.",

    chance: "20%",

    baseGold: 12,

    encounters: [
      "Thud appears. The dungeon floor files a structural complaint.",

      "Thud has chosen force. To be fair, Thud always chooses force.",

      "He briefly considers strategy. The moment passes.",

      "Thud enters the room like a collapsing building.",
    ],

    hitLines: [
      "Complex negotiations have failed.",

      "Thud considers this diplomacy.",

      "The floor shakes slightly.",

      "Thud appears intellectually satisfied.",
    ],

    killLines: [
      "Thud falls over. The dungeon briefly registers seismic activity.",

      "Thud has encountered an unsolvable problem.",

      "The structural complaint has been resolved.",

      "Gravity completes the performance.",
    ],
  },

  {
    name: "Brutus",

    species: "Orc",

    image:
      "/monsters/orc-2-brutus.webp?v=art-20260825-v2",

    flavor:
      "His tactical doctrine contains one word: harder.",

    chance: "20%",

    baseGold: 12,

    encounters: [
      "Brutus has developed a strategy. Unfortunately it is still hitting things.",

      "Brutus believes subtlety is a type of weakness.",

      "His battle plan appears to have been written in crayon.",

      "Brutus arrives with several muscles and very few questions.",
    ],

    hitLines: [
      "His doctrine remains frustratingly effective.",

      "Brutus sees no reason to reconsider the plan.",

      "Thinking remains unnecessary.",

      "He seems encouraged by the simplicity of violence.",
    ],

    killLines: [
      "Brutus discovers that harder was not always the answer.",

      "The tactical doctrine requires revision.",

      "Brutus has reached the limits of applied force.",

      "The crayon battle plan requires significant amendments.",
    ],
  },

  {
    name: "Gronk",

    species: "Orc",

    image:
      "/monsters/orc-3-gronk.webp?v=art-20260825-v2",

    flavor:
      "Gronk briefly considered diplomacy. He did not enjoy it.",

    chance: "20%",

    baseGold: 12,

    encounters: [
      "Gronk enters. Diplomatic relations immediately deteriorate.",

      "Gronk has returned to his preferred negotiation format.",

      "Gronk has one facial expression. This is it.",

      "Negotiations begin without an agenda and with several muscles.",
    ],

    hitLines: [
      "Diplomacy has officially ended.",

      "Gronk considers the discussion productive.",

      "The negotiations remain physical.",

      "Gronk nods approvingly at his own technique.",
    ],

    killLines: [
      "Gronk's diplomatic mission has concluded.",

      "Peace has been restored through unconventional means.",

      "Gronk will not be attending the next summit.",

      "Formal relations have been suspended indefinitely.",
    ],
  },

  {
    name: "Meatwall",

    species: "Orc",

    image:
      "/monsters/orc-4-meatwall.webp?v=art-20260825-v2",

    flavor:
      "Less of an opponent. More of an architectural problem.",

    chance: "20%",

    baseGold: 12,

    encounters: [
      "Meatwall arrives. Technically, part of the room arrives with him.",

      "You are unsure whether to fight him or obtain planning permission.",

      "Meatwall appears to violate several building regulations.",

      "The dungeon has somehow developed shoulders.",
    ],

    hitLines: [
      "Architecture becomes unexpectedly aggressive.",

      "You have been struck by infrastructure.",

      "The building regulations remain unenforced.",

      "Meatwall continues being geographically inconvenient.",
    ],

    killLines: [
      "Meatwall becomes floorplan.",

      "The architectural problem has been demolished.",

      "Local property values immediately improve.",

      "Planning permission is no longer required.",
    ],
  },
];

/*
  ------------------------------------------------------------
  BOSSES
  ------------------------------------------------------------
*/

const bossVariants: MonsterPersona[] = [
  {
    name: "The Dungeon Lord",

    species: "Boss",

    rank: "Dungeon Management",

    image:
      "/monsters/boss-1-dungeon-lord.webp?v=art-20260825-v2",

    flavor:
      "Runs the dungeon with absolute authority and questionable administrative competence.",

    chance: "BOSS",

    baseGold: 30,

    encounters: [
      "The Dungeon Lord looks up from his paperwork. You have interrupted something deeply unnecessary.",

      "The Dungeon Lord sighs. Apparently nobody around here can do their job.",

      "The first layer of management has been notified.",

      "A crown, a title and absolutely no accountability.",
    ],

    hitLines: [
      "Management has entered the fight.",

      "This will be documented in the quarterly report.",

      "The Dungeon Lord calls this performance management.",

      "Your complaint has been denied.",
    ],

    killLines: [
      "The Dungeon Lord has been defeated. Organizational restructuring begins immediately.",

      "Dungeon management is currently unavailable.",

      "The first layer of management has collapsed.",

      "The org chart has developed a vacancy.",
    ],
  },

  {
    name: "The Senior Dungeon Lord",

    species: "Boss",

    rank: "Senior Management",

    image:
      "/monsters/boss-2-senior-dungeon-lord.webp?v=art-20260825-v2",

    flavor:
      "More authority, more paperwork, exactly the same leadership skills.",

    chance: "BOSS",

    baseGold: 30,

    encounters: [
      "Your case has been escalated to senior management.",

      "Apparently defeating his subordinate generated paperwork.",

      "The Senior Dungeon Lord has reviewed your file. He dislikes it.",

      "Management would like this matter resolved permanently.",
    ],

    hitLines: [
      "Senior management provides direct feedback.",

      "This meeting is becoming increasingly hostile.",

      "Your escalation request has been denied.",

      "The chain of command remains surprisingly physical.",
    ],

    killLines: [
      "Senior management has left the organization.",

      "Your case has now been escalated even further.",

      "The dungeon urgently requires succession planning.",

      "The promotion committee regrets everything.",
    ],
  },

  {
    name: "The Executive Overlord",

    species: "Boss",

    rank: "Executive Management",

    image:
      "/monsters/boss-3-executive-overlord.webp?v=art-20260825-v2",

    flavor:
      "Promoted beyond competence. Unfortunately, also beyond mortality.",

    chance: "BOSS",

    baseGold: 30,

    encounters: [
      "The Executive Overlord has reviewed the incident report.",

      "Your survival has become a board-level concern.",

      "He was told this would take five minutes.",

      "The executive team has finally noticed you.",
    ],

    hitLines: [
      "Executive action has been authorized.",

      "This is what leadership calls decisive action.",

      "The quarterly targets suddenly feel personal.",

      "Your KPI is now survival.",
    ],

    killLines: [
      "The executive team has lost quorum.",

      "Corporate governance has broken down completely.",

      "Your case is moving to the very top.",

      "Executive leadership has been involuntarily streamlined.",
    ],
  },

  {
    name: "The Chairman Below",

    species: "Boss",

    rank: "Board Level",

    image:
      "/monsters/boss-4-chairman-below.webp?v=art-20260825-v2",

    flavor:
      "The final authority. There is no escalation path above him.",

    chance: "BOSS",

    baseGold: 30,

    encounters: [
      "The Chairman Below has cancelled three meetings to deal with you personally.",

      "You have reached the top of an organization that should never have existed.",

      "The Chairman has read the reports. All of them.",

      "The dungeon's final escalation procedure is apparently this.",
    ],

    hitLines: [
      "The board has reached a unanimous decision.",

      "Your appeal period has expired.",

      "Corporate policy has become extremely literal.",

      "The Chairman calls this stakeholder engagement.",
    ],

    killLines: [
      "The Chairman Below has been removed by unanimous adventurer vote.",

      "The board is dissolved. Mostly because you dissolved it.",

      "The dungeon enters immediate administration.",

      "There is officially nobody left to escalate this to.",
    ],
  },
];

/*
  ============================================================
  LOOT
  ============================================================
*/

const lootTypes = [
  {
    name: "None",
    icon: "",
    chance: "",
  },

  {
    name: "Potion",
    icon: "🧪",
    chance: "30%",
  },

  {
    name: "Bonus Gold",
    icon: "🪙",
    chance: "50%",
  },

  {
    name: "Weapon Upgrade",
    icon: "⚔️",
    chance: "10%",
  },

  {
    name: "Armor Upgrade",
    icon: "🛡️",
    chance: "10%",
  },
];

/*
  ============================================================
  FETCH STATE
  ============================================================
*/

function playerStateFromFrontendSnapshot(
  snapshot: any,
  relicSnapshot?: any,
  pendingLootSnapshot?: ReturnType<typeof parseFrontendSnapshotV4>["pendingLoot"]
) {
  const ownedRelicsMask =
    Number(
      relicSnapshot
        ?.ownedRelicsMask ??
        0
    );

  const ownedRelics =
    Array.from(
      { length: 15 },
      (_, index) =>
        index + 1
    ).filter(
      (relicId) =>
        (
          ownedRelicsMask &
          (
            1 <<
            (relicId - 1)
          )
        ) !==
        0
    );

  const relicCounts = [
    0,
    ...Array.from(
      relicSnapshot
        ?.relicCounts ??
        [],
      (count) =>
        Number(
          count
        )
    ),
  ];

  return {
    hp:
      Number(
        snapshot.hp
      ),

    monsterHp:
      Number(
        snapshot.monsterHp
      ),

    monsterMaxHp:
      Number(
        snapshot.monsterMaxHp
      ),

    roomsCleared:
      Number(
        snapshot.roomsCleared
      ),

    gold:
      Number(
        snapshot.gold
      ),

    potions:
      Number(
        snapshot.potions
      ),

    weaponLevel:
      Number(
        snapshot.weaponLevel
      ),

    armorLevel:
      Number(
        snapshot.armorLevel
      ),

    monsterType:
      Number(
        snapshot.monsterType
      ),

    lastLootType:
      Number(
        snapshot.lastLootType
      ),

    lastLootAmount:
      Number(
        snapshot.lastLootAmount
      ),

    hasStarted:
      snapshot.hasStarted,

    active:
      snapshot.active,

    attackMin:
      Number(
        snapshot.attackMin
      ),

    attackMax:
      Number(
        snapshot.attackMax
      ),

    monsterDamageMin:
      Number(
        snapshot.monsterMin
      ),

    monsterDamageMax:
      Number(
        snapshot.monsterMax
      ),

    pendingRequestId:
      snapshot.requestId as bigint,

    pendingRequestKind:
      Number(
        snapshot.requestKind
      ),

    lastPlayerDamage:
      Number(
        snapshot.playerDamage
      ),

    lastMonsterDamage:
      Number(
        snapshot.monsterDamage
      ),

    lastCritical:
      snapshot.critical,

    campOpen:
      snapshot.campOpen,

    campRestUsed:
      snapshot.restUsed,

    campPotionPurchases:
      Number(
        snapshot.campPotionPurchases
      ),

    combatPotionUses:
      Number(
        snapshot.combatPotionUses
      ),

    supplyOpen:
      snapshot.supplyOpen,

    supplyBandageUsed:
      snapshot.bandageUsed,

    supplyPotionPurchases:
      Number(
        snapshot.supplyPotionPurchases
      ),

    equippedRelic:
      Number(
        snapshot.equippedRelic ??
          0
      ),

    relicOfferAvailable:
      snapshot.relicOfferAvailable ??
      false,

    relicOfferRarity:
      Number(
        snapshot.relicOfferRarity ??
          0
      ),

    relicOfferId:
      Number(
        relicSnapshot
          ?.relicOffer ??
          0
      ),

    ownedRelics,

    relicCounts,

    baseMaxHp:
      Number(
        relicSnapshot
          ?.baseMaxHp ??
          snapshot.maxHp ??
          100
      ),

    stormMax:
      Number(
        relicSnapshot
          ?.stormMax ??
          (
            Number(
              snapshot.attackMin ??
              8
            ) +
            Number(
              snapshot.attackMax ??
              12
            )
          )
      ),

    supportsRelicCollection:
      Boolean(
        relicSnapshot
      ),

    supportsPendingLoot:
      Boolean(
        pendingLootSnapshot
      ),

    pendingLoot:
      pendingLootSnapshot ??
      EMPTY_PENDING_ROOM_LOOT,

    maxHp:
      Number(
        snapshot.maxHp ??
          100
      ),

    criticalChance:
      Number(
        snapshot.criticalChance ??
          15
      ),

    relicReviveUsed:
      snapshot.relicReviveUsed ??
      false,
  };
}

async function fetchPlayerState(
  playerAddress:
    Address,

  source:
    "realtime" | "canonical" =
      "canonical"
) {
  const reader =
    source ===
    "realtime"
      ? realtimeClient ?? publicClient
      : publicClient;

  let snapshot: unknown;
  const v4Capabilities =
    scopedSnapshotCapabilities(
      frontendSnapshotV4Availability,
      ACTIVE_CHAIN_ID,
      DUNGEON_ADDRESS
    );
  const v4Availability =
    v4Capabilities[source];
  const v3Availability =
    frontendSnapshotV3Availability[
      source
    ];
  const playerCacheKey =
    playerAddress.toLowerCase();

  inheritSnapshotCapabilityProof(
    v4Availability,
    Object.values(
      v4Capabilities
    )
  );
  const shouldTryV4 =
    shouldProbeSnapshotCapability(
      v4Availability,
      runtimeNowMs()
    );

  if (shouldTryV4) {
    try {
      const v4Snapshot =
        await reader.readContract({
          address: DUNGEON_ADDRESS,
          abi: dungeonAbi,
          functionName: "frontendSnapshotV4",
          args: [playerAddress],
          ...(source === "realtime"
            ? { blockTag: "pending" as const }
            : {}),
        });
      const parsed =
        parseFrontendSnapshotV4(
          v4Snapshot
        );

      markSnapshotCapabilitySupported(
        v4Availability
      );
      v3Availability.supported = true;
      v3Availability.retryAfter = 0;
      lastRelicSnapshotByPlayer.set(
        playerCacheKey,
        parsed.relicSnapshot
      );
      return playerStateFromFrontendSnapshot(
        parsed.baseSnapshot,
        parsed.relicSnapshot,
        parsed.pendingLoot
      );
    } catch (error) {
      let selectorDefinitelyAbsent = false;
      if (isMissingSnapshotSelectorError(error)) {
        try {
          const bytecode = await publicClient.getBytecode({
            address: DUNGEON_ADDRESS,
          });
          selectorDefinitelyAbsent = Boolean(bytecode) &&
            !bytecodeAdvertisesFunction(
              bytecode,
              V4_SNAPSHOT_FUNCTION_SIGNATURE
            );
        } catch {
          // A failed bytecode proof is ambiguous, so the V4 read fails closed.
        }
      }
      handleSnapshotCapabilityFailure(
        v4Availability,
        runtimeNowMs(),
        FRONTEND_SNAPSHOT_RETRY_MS,
        error,
        selectorDefinitelyAbsent
      );
    }
  }

  const shouldTryV3 =
    v3Availability.supported !==
      false ||
    runtimeNowMs() >=
      v3Availability.retryAfter;

  if (
    shouldTryV3
  ) {
    try {
      const relicSnapshot =
        await reader.readContract({
        address:
          DUNGEON_ADDRESS,

        abi:
          dungeonAbi,

        functionName:
          "frontendSnapshotV3",

        args: [
          playerAddress,
        ],

        ...(
          source ===
          "realtime"
            ? {
                blockTag:
                  "pending" as const,
              }
            : {}
        ),
        });

      v3Availability.supported =
        true;
      v3Availability.retryAfter =
        0;
      lastRelicSnapshotByPlayer.set(
        playerCacheKey,
        relicSnapshot
      );
      return playerStateFromFrontendSnapshot(
        relicSnapshot.base,
        relicSnapshot
      );
    } catch {
      v3Availability.supported =
        false;
      v3Availability.retryAfter =
        runtimeNowMs() +
        FRONTEND_SNAPSHOT_RETRY_MS;
      // Fall back for this read, then retry V3 after a short cooldown.
    }
  }

  try {
    snapshot =
      await reader.readContract({
        address:
          DUNGEON_ADDRESS,

        abi:
          dungeonAbi,

        functionName:
          "frontendSnapshot",

        args: [
          playerAddress,
        ],

        ...(
          source ===
          "realtime"
            ? {
                blockTag:
                  "pending" as const,
              }
            : {}
        ),
      });
  } catch (
    v2SnapshotError
  ) {
    try {
      snapshot =
        await reader.readContract({
          address:
            DUNGEON_ADDRESS,

          abi:
            legacyFrontendSnapshotAbi,

          functionName:
            "frontendSnapshot",

          args: [
            playerAddress,
          ],

          ...(
            source ===
            "realtime"
              ? {
                  blockTag:
                    "pending" as const,
                }
              : {}
          ),
        });
    } catch {
      throw v2SnapshotError;
    }
  }

  return playerStateFromFrontendSnapshot(
    snapshot,
    lastRelicSnapshotByPlayer.get(
      playerCacheKey
    )
  );
}

type PlayerState =
  Awaited<
    ReturnType<
      typeof fetchPlayerState
    >
  >;

type VrfCacheEntry = {
  player: Address;
  requestId: bigint;
  kind: number;
  source: VrfCompletionSource;
  receivedAt: number;
};

type VrfCompletionSource =
  | "shreds"
  | "websocket"
  | "http"
  | "state-polling";

type ActionProgressPhase =
  | "idle"
  | SomniaSessionTransactionPhase
  | "vrf"
  | "syncing";

type LatencyBenchmarkSample = {
  id: string;
  action: string;
  mode: string;
  smartAccount: SmartAccountLatencyBreakdown | null;
  vrfSource: VrfCompletionSource | null;
  submissionMs: number;
  vrfMs: number;
  stateSyncMs: number;
  totalMs: number;
};

type SmartAccountLatencyBreakdown = {
  preparationMs: number;
  gasEstimationMs: number;
  paymasterMs: number;
  bundlerSubmissionMs: number;
  inclusionWaitMs: number;
  receiptPollCount: number;
  receiptPollingIntervalMs: number;
  totalMs: number;
};

type ActionTiming = {
  name: string;
  mode: string;
  expectedRequestKind: number;
  startedAt: number;
  lastStageAt: number;
  smartAccount: SmartAccountLatencyBreakdown | null;
  submissionConfirmedAt: number | null;
  vrfEventReceivedAt: number | null;
  vrfSource: VrfCompletionSource | null;
  stateReadStartedAt: number | null;
  stateReadCompletedAt: number | null;
  sampleCompleted: boolean;
};

/*
  ============================================================
  GENERIC HELPERS
  ============================================================
*/

function sleep(
  ms: number
) {
  return new Promise(
    (resolve) =>
      setTimeout(
        resolve,
        ms
      )
  );
}

function playerStateChanged(
  before: PlayerState,
  after: PlayerState
) {
  return (
    before.hp !== after.hp ||
    before.monsterHp !== after.monsterHp ||
    before.monsterMaxHp !== after.monsterMaxHp ||
    before.roomsCleared !== after.roomsCleared ||
    before.gold !== after.gold ||
    before.potions !== after.potions ||
    before.weaponLevel !== after.weaponLevel ||
    before.armorLevel !== after.armorLevel ||
    before.monsterType !== after.monsterType ||
    before.lastLootType !== after.lastLootType ||
    before.lastLootAmount !== after.lastLootAmount ||
    before.hasStarted !== after.hasStarted ||
    before.active !== after.active ||
    before.lastPlayerDamage !== after.lastPlayerDamage ||
    before.lastMonsterDamage !== after.lastMonsterDamage ||
    before.lastCritical !== after.lastCritical ||
    before.campOpen !== after.campOpen ||
    before.campRestUsed !== after.campRestUsed ||
    before.campPotionPurchases !== after.campPotionPurchases ||
    before.combatPotionUses !== after.combatPotionUses ||
    before.supplyOpen !== after.supplyOpen ||
    before.supplyBandageUsed !== after.supplyBandageUsed ||
    before.supplyPotionPurchases !== after.supplyPotionPurchases ||
    before.equippedRelic !== after.equippedRelic ||
    before.relicOfferAvailable !== after.relicOfferAvailable ||
    before.relicOfferRarity !== after.relicOfferRarity ||
    before.relicOfferId !== after.relicOfferId ||
    before.ownedRelics.join(",") !== after.ownedRelics.join(",") ||
    before.relicCounts.join(",") !== after.relicCounts.join(",") ||
    before.baseMaxHp !== after.baseMaxHp ||
    before.stormMax !== after.stormMax ||
    before.maxHp !== after.maxHp ||
    before.criticalChance !== after.criticalChance ||
    before.relicReviveUsed !== after.relicReviveUsed ||
    before.supportsPendingLoot !== after.supportsPendingLoot ||
    before.pendingLoot.available !== after.pendingLoot.available ||
    before.pendingLoot.room !== after.pendingLoot.room ||
    before.pendingLoot.gold !== after.pendingLoot.gold ||
    before.pendingLoot.lootType !== after.pendingLoot.lootType ||
    before.pendingLoot.lootAmount !== after.pendingLoot.lootAmount
  );
}

function randomChoice<T>(
  values: readonly T[]
): T {
  return values[
    Math.floor(
      Math.random() *
        values.length
    )
  ];
}

function randomUint256() {
  const words =
    new Uint32Array(
      8
    );

  crypto.getRandomValues(
    words
  );

  let result =
    BigInt(0);

  for (
    const word
    of words
  ) {
    result =
      (
        result <<
        BigInt(32)
      ) |
      BigInt(word);
  }

  return result;
}

function buildRandomNumbers(
  requestKind: number
) {
  let count = 1;

  if (
    requestKind ===
    RequestKind.Attack
  ) {
    count = 5;
  }

  if (
    requestKind ===
    RequestKind.Storm
  ) {
    count = 4;
  }

  return Array.from(
    {
      length:
        count,
    },

    () =>
      randomUint256()
  );
}

/*
  ============================================================
  MONSTER TIER HELPERS
  ============================================================
*/

function getRegularTier(
  room: number
) {
  if (room <= 9) {
    return 0;
  }

  if (room <= 19) {
    return 1;
  }

  if (room <= 29) {
    return 2;
  }

  return 3;
}

function getBossTier(
  room: number
) {
  if (room <= 10) {
    return 0;
  }

  if (room <= 20) {
    return 1;
  }

  if (room <= 30) {
    return 2;
  }

  return 3;
}

function getMonsterPersona(
  monsterType: number,
  room: number
): MonsterPersona {
  if (
    monsterType === 0
  ) {
    return zombieVariants[
      getRegularTier(
        room
      )
    ];
  }

  if (
    monsterType === 1
  ) {
    return goblinVariants[
      getRegularTier(
        room
      )
    ];
  }

  if (
    monsterType === 2
  ) {
    return orcVariants[
      getRegularTier(
        room
      )
    ];
  }

  return bossVariants[
    getBossTier(
      room
    )
  ];
}

/*
  ============================================================
  BOSS DIALOG
  ============================================================
*/

function getBossDialogue(
  room: number
) {
  if (room >= 60) {
    return (
      '"I no longer wish to discuss this."'
    );
  }

  if (room >= 50) {
    return (
      '"WHY ARE YOU STILL HERE?"'
    );
  }

  if (room >= 40) {
    return (
      '"You have reached the board. There is nowhere left to escalate."'
    );
  }

  if (room >= 30) {
    return (
      '"Your continued survival has become an executive-level concern."'
    );
  }

  if (room >= 20) {
    return (
      '"Your case has been escalated. I was told you would be less persistent."'
    );
  }

  return (
    '"Ah. Another adventurer. How original."'
  );
}

/*
  ============================================================
  ECONOMY HELPERS
  ============================================================
*/

function scaledGoldReward(
  monsterType: number,
  room: number
) {
  const monster =
    getMonsterPersona(
      monsterType,
      room
    );

  return (
    monster.baseGold +
    Math.floor(
      (
        monster.baseGold *
        (room - 1)
      ) /
        20
    )
  );
}

function relicOutgoingPercent(
  relicId: number,
  storm: boolean
) {
  if (relicId === 1) return 110;
  if (relicId === 2) return 95;
  if (relicId === 3) return storm ? 80 : 100;
  if (relicId === 4) return 120;
  if (relicId === 6) return storm ? 130 : 95;
  if (relicId === 7 || relicId === 8) return 95;
  if (relicId === 9) return storm ? 145 : 95;
  if (relicId === 10) return 95;
  if (relicId === 11) return storm ? 100 : 85;
  if (relicId === 12) return 105;
  if (relicId === 13) return 135;
  if (relicId === 15) return 130;
  return 100;
}

function combatRelicSummary(
  relicId: number,
  currentCriticalChance: number,
  storm: boolean
) {
  const effects: string[] = [];
  const damageChange =
    relicOutgoingPercent(
      relicId,
      storm
    ) -
    100;

  if (damageChange !== 0) {
    effects.push(
      `${damageChange > 0 ? "+" : ""}${damageChange}% DAMAGE`
    );
  }

  if (!storm) {
    const criticalBonus =
      currentCriticalChance -
      15;
    if (criticalBonus > 0) {
      effects.push(
        `+${criticalBonus} PP CRITICAL`
      );
    }
    if (relicId === 11) {
      effects.push(
        "3× CRITICAL HITS"
      );
    }
  }

  return effects.length > 0
    ? effects.join(
        " · "
      )
    : null;
}

function getCampPrices(
  bossRoom: number
) {
  const tier =
    Math.max(
      0,

      Math.floor(
        bossRoom /
          10
      ) - 1
    );

  return {
    rest:
      25 +
      tier * 5,

    potion:
      20 +
      tier * 5,

    weapon:
      60 +
      tier * 20,

    armor:
      60 +
      tier * 20,
  };
}

function getSupplyPrices(
  roomCleared: number
) {
  const tier =
    Math.max(
      0,

      Math.floor(
        (
          roomCleared -
          5
        ) /
          10
      )
    );

  return {
    bandage:
      20 +
      tier * 5,

    potion:
      25 +
      tier * 5,
  };
}

/*
  ============================================================
  POTION MATH
  ============================================================
*/

function getCombatPotionEstimate(
  hp: number,
  maxHp: number,
  monsterMin: number,
  monsterMax: number
) {
  const retaliationMin =
    Math.ceil(
      monsterMin /
        2
    );

  const retaliationMax =
    Math.ceil(
      monsterMax /
        2
    );

  const bestFinalHp =
    Math.min(
      maxHp,

      hp +
        25 -
        retaliationMin
    );

  const worstFinalHp =
    Math.min(
      maxHp,

      hp +
        25 -
        retaliationMax
    );

  return {
    min:
      worstFinalHp -
      hp,

    max:
      bestFinalHp -
      hp,
  };
}

function formatSigned(
  value: number
) {
  if (value > 0) {
    return `+${value}`;
  }

  return `${value}`;
}

function formatNetRange(
  min: number,
  max: number
) {
  if (min === max) {
    return (
      `${formatSigned(min)} HP`
    );
  }

  return (
    `${formatSigned(min)} to ${formatSigned(max)} HP`
  );
}

/*
  ============================================================
  HUMOR
  ============================================================
*/

const criticalLines = [
  "CRITICAL HIT! Anatomy has left the chat.",

  "CRITICAL HIT! That looked expensive.",

  "CRITICAL HIT! Several workplace regulations were violated.",

  "CRITICAL HIT! Completely reasonable amount of force.",

  "CRITICAL HIT! The paperwork will be incredible.",

  "CRITICAL HIT! Nobody needs to see the incident report.",

  "CRITICAL HIT! Absolutely textbook. A very concerning textbook.",
];

const normalDeathLines = [
  "☠️ You died. The dungeon updates its statistics.",

  "☠️ You died. Please leave your equipment with reception.",

  "☠️ Your run has been terminated with immediate effect.",

  "☠️ You died. Management appreciates your contribution.",

  "☠️ The dungeon records another successful onboarding.",

  "☠️ You have been permanently removed from the workflow.",

  "☠️ Your adventure has entered an indefinite leave of absence.",
];

const stormDeathLines = [
  "☠️ You died. The storm declines responsibility.",

  "☠️ You trusted the storm. The storm did not reciprocate.",

  "☠️ The forecast called for poor decisions.",

  "☠️ Storm-related consequences have occurred.",

  "☠️ You gambled on the weather and lost.",

  "☠️ The storm worked perfectly. Just not for you.",
];

const stormZeroLines = [
  "⚡ Storm Attack deals 0 DAMAGE. The storm has apparently taken the day off.",

  "⚡ Storm Attack deals 0 DAMAGE. Magnificent presentation. No measurable effect.",

  "⚡ Storm Attack deals 0 DAMAGE. Somewhere, thunder quietly apologizes.",

  "⚡ Storm Attack deals 0 DAMAGE. You successfully intimidate the atmosphere.",

  "⚡ Storm Attack deals 0 DAMAGE. The weather department denies involvement.",

  "⚡ Storm Attack deals 0 DAMAGE. A light breeze would have been more effective.",
];

function stormLine(
  template: string,
  damage: number
) {
  return template.replace(
    "{damage}",
    `${damage}`
  );
}

const stormLowLines = [
  "⚡ Storm Attack deals {damage} DAMAGE. Nobody is impressed.",

  "⚡ Storm Attack deals {damage} DAMAGE. Technically, something happened.",

  "⚡ Storm Attack deals {damage} DAMAGE. More drizzle than thunderstorm.",

  "⚡ Storm Attack deals {damage} DAMAGE. The monster looks mildly inconvenienced.",

  "⚡ Storm Attack deals {damage} DAMAGE. Expectations have been adjusted downward.",

  "⚡ Storm Attack deals {damage} DAMAGE. Dramatic entrance, modest results.",

  "⚡ Storm Attack deals {damage} DAMAGE. The atmosphere tried its best.",
];

const stormMediumLines = [
  "⚡ Storm Attack deals {damage} DAMAGE. Acceptable chaos.",

  "⚡ Storm Attack deals {damage} DAMAGE. The weather is beginning to cooperate.",

  "⚡ Storm Attack deals {damage} DAMAGE. Surprisingly respectable.",

  "⚡ Storm Attack deals {damage} DAMAGE. Nobody is filing a complaint.",

  "⚡ Storm Attack deals {damage} DAMAGE. Reasonably irresponsible.",

  "⚡ Storm Attack deals {damage} DAMAGE. The storm earns a satisfactory rating.",

  "⚡ Storm Attack deals {damage} DAMAGE. Dangerous enough to justify the button.",
];

const stormHighLines = [
  "⚡ Storm Attack deals {damage} DAMAGE. Completely intentional.",

  "⚡ Storm Attack deals {damage} DAMAGE. We will pretend that was calculated.",

  "⚡ Storm Attack deals {damage} DAMAGE. Shockingly competent.",

  "⚡ Storm Attack deals {damage} DAMAGE. Exactly as planned. Probably.",

  "⚡ Storm Attack deals {damage} DAMAGE. The weather department approves.",

  "⚡ Storm Attack deals {damage} DAMAGE. Suddenly this seems like a good strategy.",

  "⚡ Storm Attack deals {damage} DAMAGE. Risk management has left the dungeon.",
];

const stormExtremeLines = [
  "⚡ Storm Attack deals {damage} DAMAGE. The storm has chosen violence.",

  "⚡ Storm Attack deals {damage} DAMAGE. That escalated meteorologically.",

  "⚡ Storm Attack deals {damage} DAMAGE. Forecast: catastrophic.",

  "⚡ Storm Attack deals {damage} DAMAGE. Several insurance policies just expired.",

  "⚡ Storm Attack deals {damage} DAMAGE. The atmosphere has become a weapon.",

  "⚡ Storm Attack deals {damage} DAMAGE. Completely unreasonable. Excellent.",

  "⚡ Storm Attack deals {damage} DAMAGE. Thunder would like credit for this.",
];

function getStormMessage(
  damage: number,
  stormMax: number
) {
  if (damage === 0) {
    return randomChoice(
      stormZeroLines
    );
  }

  const ratio =
    stormMax > 0
      ? damage /
        stormMax
      : 0;

  if (ratio < 0.25) {
    return stormLine(
      randomChoice(
        stormLowLines
      ),
      damage
    );
  }

  if (ratio < 0.55) {
    return stormLine(
      randomChoice(
        stormMediumLines
      ),
      damage
    );
  }

  if (ratio < 0.85) {
    return stormLine(
      randomChoice(
        stormHighLines
      ),
      damage
    );
  }

  return stormLine(
    randomChoice(
      stormExtremeLines
    ),
    damage
  );
}

function getLootMessage(
  state: PlayerState
) {
  if (
    state.supportsPendingLoot &&
    state.pendingLoot.available
  ) {
    if (state.pendingLoot.lootType === 1) {
      return "🧪 A potion dropped.";
    }
    if (state.pendingLoot.lootType === 2) {
      return `🪙 Bonus gold +${state.pendingLoot.lootAmount} dropped.`;
    }
    if (state.pendingLoot.lootType === 3) {
      return "⚔️ A weapon upgrade dropped.";
    }
    if (state.pendingLoot.lootType === 4) {
      return "🛡️ An armor upgrade dropped.";
    }
    return "";
  }

  if (
    state.lastLootType ===
    1
  ) {
    return (
      `🧪 Potion acquired. Smells illegal. Inventory ${state.potions}/${MAX_POTIONS}.`
    );
  }

  if (
    state.lastLootType ===
    2
  ) {
    return (
      `🪙 Bonus Gold +${state.lastLootAmount}. You find money. No questions are asked.`
    );
  }

  if (
    state.lastLootType ===
    3
  ) {
    const bonus =
      state.weaponLevel *
      2;

    return (
      `⚔️ Weapon upgraded to Level ${state.weaponLevel}. +${bonus} DAMAGE. Finally, a weapon with standards.`
    );
  }

  if (
    state.lastLootType ===
    4
  ) {
    return (
      `🛡️ Armor upgraded to Level ${state.armorLevel}. Absorbs up to ${state.armorLevel} DAMAGE per hit, capped at ${MAX_ARMOR_REDUCTION_PERCENT}% reduction.`
    );
  }

  return "";
}

/*
  ============================================================
  PAGE
  ============================================================
*/

function ChainProviders({
  children,
}: {
  children:
    React.ReactNode;
}) {
  const [
    queryClient,
  ] =
    useState(
      () =>
        new QueryClient()
    );

  return (
    <WagmiProvider
      config={
        wagmiConfig
      }
      reconnectOnMount={true}
    >
      <QueryClientProvider
        client={
          queryClient
        }
      >
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default function OnchainGame() {
  return (
    <ChainProviders>
      <DelvewornGame />
    </ChainProviders>
  );
}

function DelvewornGame() {
  const audio = useGameAudio();
  const interactionLock = useRef(false);
  const [actionFeedback, setActionFeedback] = useState("Choose an action. Results appear here after confirmation.");
  const {
    address:
      wagmiAddress,
    isConnected,
    connector,
  } =
    useConnection();

  const chainId =
    useChainId();

  const connectMutation =
    useConnect();

  const disconnectMutation =
    useDisconnect();

  const connectors =
    useConnectors();

  const grantPermissions =
    Hooks.useGrantPermissions();

  const revokePermissions =
    Hooks.useRevokePermissions();

  const permissionsQuery =
    Hooks.usePermissions({
      query: {
        enabled:
          supportsInstantPlay(),
      },
    });

  const [
    player,
    setPlayer,
  ] =
    useState<
      PlayerState | null
    >(null);

  const [
    connectedAddress,
    setConnectedAddress,
  ] =
    useState<
      Address | null
    >(null);

  const [
    walletMessage,
    setWalletMessage,
  ] =
    useState<string>(
      ""
    );

  const [
    walletChoiceOpen,
    setWalletChoiceOpen,
  ] = useState(false);

  const [
    sessionPrivateKey,
    setSessionPrivateKey,
  ] =
    useState<
      `0x${string}` | null
    >(null);

  const [
    sessionPublicKey,
    setSessionPublicKey,
  ] =
    useState<
      string | null
    >(null);

  const [
    sessionAuthorized,
    setSessionAuthorized,
  ] =
    useState(false);

  const [
    somniaSessionMode,
    setSomniaSessionModeEnabled,
  ] = useState(false);

  const [
    somniaSessionHandle,
    setSomniaSessionHandle,
  ] = useState<SomniaSessionHandle | null>(null);

  const [
    somniaSessionCreating,
    setSomniaSessionCreating,
  ] = useState(false);

  const walletViewRef = useRef(createWalletViewGuard());
  const [selectedWalletView, setSelectedWalletView] = useState<WalletView | null>(null);

  function selectWalletView(owner: string, mode: WalletView["mode"]) {
    const view = walletViewRef.current.select(owner, mode);
    setSelectedWalletView(view);
    return view;
  }

  function clearWalletView() {
    walletViewRef.current.clear();
    setSelectedWalletView(null);
  }

  const somniaModeIntentRef = useRef<boolean | null>(null);
  // Connecting for test tokens must not open an existing run or restore a session.
  const faucetEntryIntentRef = useRef(false);
  const [faucetEntryOpen, setFaucetEntryOpen] = useState(false);
  const walletTransitionLockRef = useRef(false);
  const [walletTransitionPending, setWalletTransitionPending] = useState(false);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    pendingAction,
    setPendingAction,
  ] =
    useState<
      PendingAction | null
    >(null);

  const [
    rollingKind,
    setRollingKind,
  ] =
    useState<number>(
      RequestKind.None
    );

  const [
    actionProgressPhase,
    setActionProgressPhase,
  ] =
    useState<ActionProgressPhase>(
      "idle"
    );

  const [
    vrfDelayed,
    setVrfDelayed,
  ] =
    useState(false);

  const [
    vrfRetryAvailable,
    setVrfRetryAvailable,
  ] =
    useState(false);

  const [
    vrfRetrying,
    setVrfRetrying,
  ] =
    useState(false);

  const [
    combatLog,
    setCombatLog,
  ] =
    useState<string[]>(
      []
    );

  const [
    lootFlash,
    setLootFlash,
  ] =
    useState(false);

  const [
    onchainPresentation,
    setOnchainPresentation,
  ] = useState(createOnchainPresentationState);

  const [
    sceneCue,
    setSceneCue,
  ] = useState<SceneCue>(null);

  const [
    sceneCueScope,
    setSceneCueScope,
  ] = useState<string | null>(null);

  const [
    sceneCueId,
    setSceneCueId,
  ] = useState(0);

  const sceneCueTimerRef =
    useRef<number | null>(null);
  const sceneCueSequenceRef = useRef(0);
  const presentedSceneActionRef = useRef<string | null>(null);
  const sceneAudioRef = useRef<{
    scope: string | null;
    cueId: number;
    sounds: NonNullable<ReturnType<typeof confirmedOnchainCombatCue>>;
  } | null>(null);

  const presentationScope =
    onchainPresentationScope(
      chainId,
      connectedAddress,
      selectedWalletView
    );

  const [
    mobileLogOpen,
    setMobileLogOpen,
  ] =
    useState(false);

  /*
    A VRF completion event can arrive before the canonical RPC state
    is ready to accept the next transaction. Keep a separate hard
    action lock so the UI can never submit the next Attack / Storm /
    Potion while the previous request is still considered pending by
    the RPC used by MetaMask for simulation.
  */
  const [
    actionReady,
    setActionReady,
  ] =
    useState(true);

  const [
    canonicalSyncing,
    setCanonicalSyncing,
  ] =
    useState(false);

  const [
    latencySamples,
    setLatencySamples,
  ] =
    useState<
      LatencyBenchmarkSample[]
    >([]);

  const canonicalRecoveryRef =
    useRef<{ view: WalletView | null; playerAddress: Address } | null>(null);

  const sessionBundleFailureRef =
    useRef<
      Map<string, string>
    >(
      new Map()
    );

  const vrfResultsRef =
    useRef<
      Map<
        string,
        VrfCacheEntry
      >
    >(
      new Map()
    );

  const connectedAddressRef =
    useRef<
      Address | null
    >(null);

  const actionTimingRef =
    useRef<
      ActionTiming | null
    >(null);

  const bossRewardRef =
    useRef<HTMLDivElement | null>(
      null
    );

  const audibleBoss = Boolean(player?.hasStarted && player.active && player.monsterType === 3 && player.monsterHp > 0 && connectedAddress);
  const { setBossBattle } = audio;
  useEffect(() => {
    setBossBattle(audibleBoss);
    return () => setBossBattle(false);
  }, [audibleBoss, setBossBattle]);

  function timingLog(
    stage: string
  ) {
    const timing =
      actionTimingRef.current;

    if (!timing) {
      console.info(
        `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} TIMING] ${stage}`
      );

      return;
    }

    const now =
      runtimeNowMs();

    console.info(
      `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} TIMING] ${timing.name} ${stage}: +${now - timing.startedAt}ms total, +${now - timing.lastStageAt}ms stage`
    );

    timing.lastStageAt =
      now;
  }

  function completeLatencyBenchmark() {
    const timing =
      actionTimingRef.current;

    if (
      !timing ||
      timing.sampleCompleted ||
      timing.expectedRequestKind ===
        RequestKind.None
    ) {
      return;
    }

    const completedAt =
      runtimeNowMs();

    const submissionConfirmedAt =
      timing.submissionConfirmedAt ??
      completedAt;

    const vrfEventReceivedAt =
      timing.vrfEventReceivedAt ??
      timing.stateReadCompletedAt ??
      completedAt;

    const stateReadCompletedAt =
      timing.stateReadCompletedAt ??
      completedAt;

    const stateSyncStartedAt =
      timing.vrfEventReceivedAt ??
      timing.stateReadStartedAt ??
      stateReadCompletedAt;

    const sample:
      LatencyBenchmarkSample = {
        id:
          `${timing.startedAt}-${timing.name}`,
        action:
          timing.name,
        mode:
          timing.mode,
        smartAccount:
          timing.smartAccount,
        vrfSource:
          timing.vrfSource,
        submissionMs:
          Math.max(
            0,
            submissionConfirmedAt -
              timing.startedAt
          ),
        vrfMs:
          Math.max(
            0,
            vrfEventReceivedAt -
              submissionConfirmedAt
          ),
        stateSyncMs:
          Math.max(
            0,
            stateReadCompletedAt -
              stateSyncStartedAt
          ),
        totalMs:
          Math.max(
            0,
            completedAt -
              timing.startedAt
          ),
      };

    timing.sampleCompleted =
      true;

    setLatencySamples(
      (samples) => [
        sample,
        ...samples,
      ].slice(
        0,
        8
      )
    );

    console.info(
      `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} BENCHMARK]`,
      sample
    );
  }

  useEffect(() => {
    connectedAddressRef.current =
      connectedAddress;
  }, [
    connectedAddress,
  ]);

  useEffect(() => {
    return () => {
      if (sceneCueTimerRef.current !== null) {
        window.clearTimeout(sceneCueTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!somniaSessionHandle) {
      return;
    }

    const remainingMs = Math.max(
      0,
      somniaSessionHandle.record.expiresAt - Date.now()
    );
    const timeout = window.setTimeout(() => {
      setSomniaSessionHandle(null);
      setPlayer(null);
      setWalletMessage(
        "The popup-free session expired. Approve a new temporary session to continue."
      );
    }, remainingMs);

    return () => window.clearTimeout(timeout);
  }, [somniaSessionHandle]);

  const permissionList =
    (
      permissionsQuery.data ??
      []
    ) as unknown as ReadonlyArray<{
      id?:
        string;

      expiry?:
        number;

      key?: {
        publicKey?:
          string;
      };

      permissions?: {
        calls?: ReadonlyArray<{
          to?: string;
          signature?: string;
        }>;
      };
    }>;

  const activePermission =
    permissionList.find(
      (
        permission
      ) => {
        if (
          !sessionPublicKey ||
          !permission.key
            ?.publicKey
        ) {
          return false;
        }

        return (
          permission.key.publicKey
            .toLowerCase() ===
            sessionPublicKey.toLowerCase() &&
          Number(
            permission.expiry ??
              0
          ) >
            Math.floor(
              runtimeNowMs() /
                1000
            )
        );
      }
    );

  const hasSession =
    Boolean(
      sessionPrivateKey &&
      sessionPublicKey &&
      (
        activePermission ||
        sessionAuthorized
      )
    );

  const hasSomniaSession =
    Boolean(
      somniaSessionMode &&
      somniaSessionHandle
    );

  const isRiseWallet =
    isRiseWalletConnector(
      connector
    );

  const isMetaMask =
    isMetaMaskConnector(
      connector
    );

  const canPlay =
    Boolean(
      (
        isRiseWallet &&
        hasSession
      ) ||
      (
        isMetaMask &&
        (
          !somniaSessionMode ||
          hasSomniaSession
        )
      )
    );

  const walletControlsBusy = Boolean(
    loading || walletTransitionPending || somniaSessionCreating ||
    grantPermissions.isPending || revokePermissions.isPending ||
    pendingAction !== null || vrfRetrying || canonicalSyncing ||
    rollingKind !== RequestKind.None ||
    (player && (!actionReady || player.pendingRequestId > BigInt(0)))
  );

  function loadStoredSession(
    address: Address
  ) {
    const stored =
      localStorage.getItem(
        sessionStorageKey(
          address
        )
      ) as
        | `0x${string}`
        | null;

    if (!stored) {
      setSessionPrivateKey(
        null
      );

      setSessionPublicKey(
        null
      );

      setSessionAuthorized(
        false
      );

      return;
    }

    try {
      const publicKey =
        PublicKey.toHex(
          P256.getPublicKey({
            privateKey:
              stored,
          }),
          {
            includePrefix:
              false,
          }
        );

      setSessionPrivateKey(
        stored
      );

      setSessionPublicKey(
        publicKey
      );

      setSessionAuthorized(
        false
      );
    } catch (
      error
    ) {
      console.warn(
        "Stored session key could not be loaded:",
        error
      );

      localStorage.removeItem(
        sessionStorageKey(
          address
        )
      );

      setSessionPrivateKey(
        null
      );

      setSessionPublicKey(
        null
      );

      setSessionAuthorized(
        false
      );
    }
  }

  /*
    ==========================================================
    LOG
    ==========================================================
  */

  function addMessages(
    messages:
      string[]
  ) {
    if (
      messages.length ===
      0
    ) {
      return;
    }

    setCombatLog(
      (previous) =>
        [
          ...[
            ...messages,
          ].reverse(),

          ...previous,
        ].slice(
          0,
          18
        )
    );
  }

  function flashLoot() {
    setLootFlash(
      true
    );

    setTimeout(
      () => {
        setLootFlash(
          false
        );
      },

      900
    );
  }

  /*
    ==========================================================
    RECEIPT
    ==========================================================
  */

  async function waitForReceipt(
    hash:
      `0x${string}`
  ) {
    /*
      Use the HTTP client for receipts.

      Shreds remains the fast path for lean RandomnessFulfilled completion events,
      but a temporary WebSocket disconnect must never prevent a
      submitted gameplay transaction from completing in the UI.
    */
    return publicClient
      .waitForTransactionReceipt(
        {
          hash,

          pollingInterval:
            200,
        }
      );
  }

  async function waitForCanonicalReceipt(
    hash:
      `0x${string}`
  ) {
    return publicClient
      .waitForTransactionReceipt(
        {
          hash,

          pollingInterval:
            200,
        }
      );
  }

  /*
    ==========================================================
    REALTIME VRF EVENT CACHE
    ==========================================================
  */

  useEffect(() => {
    if (!connectedAddress) {
      vrfResultsRef.current.clear();
      return;
    }

    const watchedAddress =
      connectedAddress;

    vrfResultsRef.current.clear();

    /*
      The lean RandomnessFulfilled completion signal is consumed through two independent paths:

      1. Shreds or standard WebSocket: fastest path.
      2. HTTP event polling: reliability fallback.

      The HTTP watcher is intentionally always active. If RISE closes
      the WebSocket, gameplay continues instead of becoming dependent
      on a single long-lived socket.
    */
    const ingestVrfResult = (
      rawPlayer:
        Address,

      requestId:
        bigint,

      kind:
        number,

      source:
        VrfCompletionSource
    ) => {
      const normalizedPlayer =
        getAddress(
          rawPlayer
        );

      if (
        normalizedPlayer.toLowerCase() !==
          watchedAddress.toLowerCase()
      ) {
        return;
      }

      const cacheKey =
        requestId.toString();

      const existing =
        vrfResultsRef.current.get(
          cacheKey
        );

      const entry:
        VrfCacheEntry =
          existing ??
          {
            player:
              normalizedPlayer,

            requestId,

            kind:
              Number(
                kind
              ),

            source,

            receivedAt:
              runtimeNowMs(),
          };

      /*
        The same completion can arrive first through a realtime feed and
        later through the HTTP watcher. Preserve the original receivedAt so a
        delayed duplicate from a previous attack can never masquerade as
        the completion for a new attack of the same kind.
      */
      vrfResultsRef.current.set(
        cacheKey,
        entry
      );

      const actionTiming =
        actionTimingRef.current;

      if (
        actionTiming &&
        actionTiming.vrfEventReceivedAt ===
          null &&
        actionTiming.expectedRequestKind ===
          entry.kind &&
        entry.receivedAt >=
          actionTiming.startedAt
      ) {
        actionTiming.vrfEventReceivedAt =
          entry.receivedAt;

        actionTiming.vrfSource =
          entry.source;
      }

      timingLog(
        `RandomnessFulfilled received via ${source} (request ${requestId.toString()}, kind ${Number(kind)})`
      );

      const activeAddress =
        connectedAddressRef.current;

      if (
        activeAddress &&
        entry.player.toLowerCase() ===
          activeAddress.toLowerCase()
      ) {
        setWalletMessage(
          ""
        );
      }
    };

    const unwatchShreds =
      realtimeClient
        ? realtimeClient.watchShreds({
        includeStateChanges:
          false,

        onShred:
          (
            shred
          ) => {
            for (
              const transaction
              of shred.transactions
            ) {
              for (
                const log
                of transaction.logs
              ) {
                if (
                  log.address.toLowerCase() !==
                  DUNGEON_ADDRESS.toLowerCase()
                ) {
                  continue;
                }

                try {
                  const decoded =
                    decodeEventLog({
                      abi:
                        dungeonAbi,

                      data:
                        log.data,

                      topics:
                        log.topics as unknown as [
                          `0x${string}`,
                          ...`0x${string}`[],
                        ],
                    });

                  if (
                    decoded.eventName !==
                    "RandomnessFulfilled"
                  ) {
                    continue;
                  }

                  const args =
                    decoded.args as {
                      player:
                        Address;

                      requestId:
                        bigint;

                      kind:
                        number;
                    };

                  ingestVrfResult(
                    args.player,
                    args.requestId,
                    Number(
                      args.kind
                    ),
                    "shreds"
                  );
                } catch (
                  error
                ) {
                  console.debug(
                    "Ignoring unrelated Shreds log:",
                    error
                  );
                }
              }
            }
          },

        onError:
          (
            error
          ) => {
            /*
              Do not surface this as a gameplay error.
              Viem will reconnect the socket, while the HTTP event
              watcher below continues tracking VRF completions.
            */
            console.warn(
              "RISE Shreds connection interrupted; HTTP event fallback remains active:",
              error
            );
          },
        })
        : () => {};

    const unwatchWebSocketEvents =
      eventWebSocketClient
        ? eventWebSocketClient.watchContractEvent({
            address:
              DUNGEON_ADDRESS,

            abi:
              dungeonAbi,

            eventName:
              "RandomnessFulfilled",

            args: {
              player:
                watchedAddress,
            },

            poll:
              false,

            onLogs:
              (
                logs
              ) => {
                for (
                  const log
                  of logs
                ) {
                  const args =
                    log.args as {
                      player?:
                        Address;

                      requestId?:
                        bigint;

                      kind?:
                        number;
                    };

                  if (
                    !args.player ||
                    args.requestId ===
                      undefined ||
                    args.kind ===
                      undefined
                  ) {
                    continue;
                  }

                  ingestVrfResult(
                    args.player,
                    args.requestId,
                    Number(
                      args.kind
                    ),
                    "websocket"
                  );
                }
              },

            onError:
              (
                error
              ) => {
                console.warn(
                  `${ACTIVE_NETWORK_LABEL} WebSocket interrupted; HTTP event fallback remains active:`,
                  error
                );
              },
          })
        : () => {};

    const unwatchHttpEvents =
      publicClient.watchContractEvent({
        address:
          DUNGEON_ADDRESS,

        abi:
          dungeonAbi,

        eventName:
          "RandomnessFulfilled",

        args: {
          player:
            watchedAddress,
        },

        pollingInterval:
          Math.max(
            TESTNET_POLLING_MS,
            250
          ),

        onLogs:
          (
            logs
          ) => {
            for (
              const log
              of logs
            ) {
              const args =
                log.args as {
                  player?:
                    Address;

                  requestId?:
                    bigint;

                  kind?:
                    number;
                };

              if (
                !args.player ||
                args.requestId ===
                  undefined ||
                args.kind ===
                  undefined
              ) {
                continue;
              }

              ingestVrfResult(
                args.player,
                args.requestId,
                Number(
                  args.kind
                ),
                "http"
              );
            }
          },

        onError:
          (
            error
          ) => {
            console.warn(
              `${ACTIVE_NETWORK_LABEL} event polling issue:`,
              error
            );
          },
      });

    return () => {
      unwatchShreds();
      unwatchWebSocketEvents();
      unwatchHttpEvents();
      vrfResultsRef.current.clear();
    };
  }, [
    connectedAddress,
  ]);

  /*
    ==========================================================
    FAST VRF
    ==========================================================
  */

  function isPlayerViewCurrent(view: WalletView | null, playerAddress: Address) {
    return walletViewRef.current.isCurrent(view) &&
      connectedAddressRef.current?.toLowerCase() === playerAddress.toLowerCase();
  }

  async function finalizeCanonicalAction(
    playerAddress:
      Address,

    displayStartedAt:
      number,

    expectedState:
      PlayerState | null,

    view: WalletView | null
  ):
    Promise<
      PlayerState | null
    > {
    if (!isPlayerViewCurrent(view, playerAddress)) return null;

    setCanonicalSyncing(
      true
    );

    setActionReady(
      false
    );

    const deadline =
      runtimeNowMs() +
      ACTION_READY_TIMEOUT_MS;

    while (
      isPlayerViewCurrent(view, playerAddress) && runtimeNowMs() <
      deadline
    ) {
      try {
        const canonical =
          await fetchPlayerState(
            playerAddress,
            "canonical"
          );

        if (!isPlayerViewCurrent(view, playerAddress)) return null;

        if (
          canonical.pendingRequestId ===
            BigInt(0) &&
          (
            !expectedState ||
            !playerStateChanged(
              expectedState,
              canonical
            )
          )
        ) {
          const remainingDisplay =
            MIN_VRF_DISPLAY_MS -
            (
              runtimeNowMs() -
              displayStartedAt
            );

          if (
            remainingDisplay >
            0
          ) {
            await sleep(
              remainingDisplay
            );

            if (!isPlayerViewCurrent(view, playerAddress)) return null;
          }

          setPlayer(
            canonical
          );

          setActionReady(
            true
          );

          setCanonicalSyncing(
            false
          );

          setWalletMessage(
            ""
          );

          return canonical;
        }
      } catch (
        error
      ) {
        if (!isPlayerViewCurrent(view, playerAddress)) return null;
        console.debug(
          "Canonical action lock still waiting:",
          error
        );
      }

      await sleep(
        ACTION_READY_POLL_MS
      );
    }

    if (!isPlayerViewCurrent(view, playerAddress)) return null;

    setWalletMessage(
      "RISE randomness is resolved, but canonical state is still catching up. Actions stay locked until the next transaction is safe to send."
    );

    /*
      Continue recovery in the background. This is deliberately
      started only after a confirmed VRF transaction, never when the
      wallet prompt first opens, so an early canonical read cannot
      unlock the UI before the transaction has actually landed.
    */
    if (
      !canonicalRecoveryRef.current ||
      canonicalRecoveryRef.current.view !== view ||
      canonicalRecoveryRef.current.playerAddress.toLowerCase() !== playerAddress.toLowerCase()
    ) {
      const recovery = { view, playerAddress };
      canonicalRecoveryRef.current = recovery;

      void (async () => {
        try {
          while (
            isPlayerViewCurrent(view, playerAddress)
          ) {
            try {
              const canonical =
                await fetchPlayerState(
                  playerAddress,
                  "canonical"
                );

              if (!isPlayerViewCurrent(view, playerAddress)) return;

              if (
                canonical.pendingRequestId ===
                  BigInt(0) &&
                (
                  !expectedState ||
                  !playerStateChanged(
                    expectedState,
                    canonical
                  )
                )
              ) {
                setPlayer(
                  canonical
                );

                setActionReady(
                  true
                );

                setCanonicalSyncing(
                  false
                );

                setWalletMessage(
                  ""
                );

                return;
              }
            } catch (
              error
            ) {
              if (!isPlayerViewCurrent(view, playerAddress)) return;
              console.debug(
                "Background canonical recovery still waiting:",
                error
              );
            }

            await sleep(
              ACTION_READY_POLL_MS
            );
          }
        } finally {
          // A cancelled owner's cleanup must not erase a newer recovery.
          if (canonicalRecoveryRef.current === recovery) {
            canonicalRecoveryRef.current = null;
          }
        }
      })();
    }

    return null;
  }

  function presentResolvedScene(
    beforeState: PlayerState | null,
    resolvedState: PlayerState
  ) {
    if (!beforeState || resolvedState.pendingRequestId !== BigInt(0)) {
      return;
    }

    if (!walletViewRef.current.isCurrent(selectedWalletView)) {
      return;
    }

    const action = actionTimingRef.current?.name;
    const actionKey = `${presentationScope}:${actionTimingRef.current?.startedAt}:${action}`;
    if (presentedSceneActionRef.current === actionKey) return;
    presentedSceneActionRef.current = actionKey;
    setOnchainPresentation((current) =>
      applyConfirmedOnchainPresentation(
        current,
        presentationScope,
        action ?? "",
        beforeState,
        resolvedState
      )
    );

    if (action === "startGame") {
      if (sceneCueTimerRef.current !== null) {
        window.clearTimeout(sceneCueTimerRef.current);
        sceneCueTimerRef.current = null;
      }
      setSceneCue(null);
      setSceneCueScope(null);
      sceneAudioRef.current = null;
    }

    if (
      action === "attack" ||
      action === "stormAttack" ||
      action === "usePotion"
    ) {
      if (sceneCueTimerRef.current !== null) {
        window.clearTimeout(sceneCueTimerRef.current);
      }

      const sounds = confirmedOnchainCombatCue(action, beforeState, resolvedState);
      if (!sounds) return;
      const cueId = ++sceneCueSequenceRef.current;
      sceneAudioRef.current = { scope: presentationScope, cueId, sounds };
      setSceneCue(sounds.cue);
      setSceneCueScope(presentationScope);
      setSceneCueId(cueId);
      // A fatal result replaces the room with the run-end screen.
      if (!resolvedState.active) {
        sceneAudioRef.current = null;
        audio.playOutcome("death");
      }
      sceneCueTimerRef.current = window.setTimeout(() => {
        setSceneCue(null);
        setSceneCueScope(null);
        sceneCueTimerRef.current = null;
      }, 360);
    }

  }

  function playSceneCueAudio(cue: Exclude<SceneCue, null>, cueId: number) {
    const queued = sceneAudioRef.current;
    if (!queued || queued.scope !== presentationScope || queued.cueId !== cueId || queued.sounds.cue !== cue) return;
    sceneAudioRef.current = null;
    audio.playSceneAction(queued.sounds.actionSound);
    if (queued.sounds.outcomeSound) audio.playOutcome(queued.sounds.outcomeSound);
  }

  function finishFastVrfResolution(
    playerAddress:
      Address,

    displayStartedAt:
      number,

    resolvedState:
      PlayerState,

    stage:
      string,

    view: WalletView | null,

    beforeState: PlayerState | null
  ): PlayerState | null {
    if (!isPlayerViewCurrent(view, playerAddress)) return null;

    setActionProgressPhase(
      "syncing"
    );

    presentResolvedScene(
      beforeState,
      resolvedState
    );

    setPlayer(
      resolvedState
    );

    setVrfDelayed(
      false
    );

    setVrfRetryAvailable(
      false
    );

    setActionReady(
      false
    );

    setCanonicalSyncing(
      true
    );

    setWalletMessage(
      ""
    );

    timingLog(
      stage
    );

    completeLatencyBenchmark();

    void finalizeCanonicalAction(
      playerAddress,
      displayStartedAt,
      resolvedState,
      view
    ).then(
      (canonical) => {
        if (!isPlayerViewCurrent(view, playerAddress)) return;
        timingLog(
          canonical
            ? "canonical action lock released"
            : "canonical action lock continuing in background"
        );
      }
    );

    return resolvedState;
  }

  async function waitForFastVRF(
    requestId:
      bigint,

    playerAddress:
      Address,

    displayStartedAt:
      number,

    expectedKind:
      number,

    eventReceivedAfter:
      number,

    beforeState:
      PlayerState | null,

    bundleId:
      string | null = null,

    view: WalletView | null = walletViewRef.current.capture()
  ):
    Promise<
      PlayerState | null
    > {
    if (!isPlayerViewCurrent(view, playerAddress)) return null;

    let observedRequestId =
      requestId;

    let sawPendingRequest =
      requestId !==
      BigInt(0);

    let delayedNoticeShown =
      false;

    let lastRetryAvailabilityCheck =
      0;

    setVrfRetryAvailable(
      false
    );

    while (isPlayerViewCurrent(view, playerAddress)) {
      const elapsed =
        runtimeNowMs() -
        displayStartedAt;

      if (
        bundleId
      ) {
        const bundleFailure =
          sessionBundleFailureRef.current.get(
            bundleId
          );

        if (
          bundleFailure
        ) {
          sessionBundleFailureRef.current.delete(
            bundleId
          );

          throw new Error(
            bundleFailure
          );
        }
      }

      if (
        elapsed >=
          VRF_CANONICAL_FALLBACK_MS &&
        !sawPendingRequest
      ) {
        try {
          const canonical =
            await fetchPlayerState(
              playerAddress,
              "canonical"
            );

          if (!isPlayerViewCurrent(view, playerAddress)) return null;

          const changed =
            beforeState
              ? playerStateChanged(
                  beforeState,
                  canonical
                )
              : false;

          if (
            canonical.pendingRequestId ===
              BigInt(0) &&
            !changed
          ) {
            throw new Error(
              "RISE Wallet accepted the action, but no onchain gameplay request appeared. The action was unlocked safely so it can be tried again."
            );
          }
        } catch (
          error
        ) {
          if (!isPlayerViewCurrent(view, playerAddress)) return null;
          if (
            error instanceof Error &&
            error.message.includes(
              "no onchain gameplay request appeared"
            )
          ) {
            throw error;
          }

          console.debug(
            "Submission watchdog canonical read delayed:",
            error
          );
        }
      }

      if (
        !delayedNoticeShown &&
        elapsed >=
          VRF_DELAYED_NOTICE_MS
      ) {
        delayedNoticeShown =
          true;

        setVrfDelayed(
          true
        );

        timingLog(
          "VRF delayed notice shown"
        );
      }

      if (
        elapsed >=
          VRF_DELAYED_NOTICE_MS &&
        supportsRandomnessRetry() &&
        runtimeNowMs() -
          lastRetryAvailabilityCheck >=
          1_000
      ) {
        lastRetryAvailabilityCheck =
          runtimeNowMs();

        try {
          const available =
            await publicClient.readContract({
              address:
                DUNGEON_ADDRESS,

              abi:
                dungeonAbi,

              functionName:
                "randomnessRetryAvailable",

              args: [
                playerAddress,
              ],
            });

          if (!isPlayerViewCurrent(view, playerAddress)) return null;

          setVrfRetryAvailable(
            Boolean(
              available
            )
          );
        } catch (
          error
        ) {
          if (!isPlayerViewCurrent(view, playerAddress)) return null;
          console.debug(
            "VRF retry availability check delayed:",
            error
          );
        }
      }

      let cached:
        VrfCacheEntry |
        undefined;

      if (
        observedRequestId !==
        BigInt(0)
      ) {
        cached =
          vrfResultsRef.current.get(
            observedRequestId.toString()
          );
      } else {
        /*
          Session-key gameplay does not wait for wallet_getCallsStatus
          on the critical path. Match the lean completion event by
          player + request kind + action start time.
        */
        for (
          const entry
          of vrfResultsRef.current.values()
        ) {
          if (
            entry.player.toLowerCase() ===
              playerAddress.toLowerCase() &&
            entry.kind ===
              expectedKind &&
            entry.receivedAt >=
              eventReceivedAfter
          ) {
            if (
              !cached ||
              entry.receivedAt >
                cached.receivedAt
            ) {
              cached =
                entry;
            }
          }
        }
      }

      if (
        cached &&
        cached.player.toLowerCase() ===
          playerAddress.toLowerCase()
      ) {
        try {
          const actionTiming =
            actionTimingRef.current;

          if (
            actionTiming &&
            actionTiming.stateReadStartedAt ===
              null
          ) {
            actionTiming.stateReadStartedAt =
              runtimeNowMs();
          }

          timingLog(
            `starting state read via ${cached.source}`
          );

          const resolvedState =
            await fetchPlayerState(
              playerAddress,
              cached.source ===
                "http"
                ? "canonical"
                : "realtime"
            );

          if (!isPlayerViewCurrent(view, playerAddress)) return null;

          timingLog(
            `state read via ${cached.source} completed`
          );

          if (actionTiming) {
            actionTiming.stateReadCompletedAt =
              runtimeNowMs();
          }

          const changed = beforeState
            ? playerStateChanged(beforeState, resolvedState)
            : false;

          if (canResolveVrfState(
            resolvedState.pendingRequestId,
            sawPendingRequest,
            changed
          )) {
            const remainingDisplay =
              MIN_VRF_DISPLAY_MS -
              (
                runtimeNowMs() -
                displayStartedAt
              );

            if (
              remainingDisplay >
              0
            ) {
              await sleep(
                remainingDisplay
              );

              if (!isPlayerViewCurrent(view, playerAddress)) return null;
            }

            return finishFastVrfResolution(
              playerAddress,
              displayStartedAt,
              resolvedState,
              "VRF resolved; canonical action lock engaged",
              view,
              beforeState
            );
          }
        } catch (
          error
        ) {
          if (!isPlayerViewCurrent(view, playerAddress)) return null;
          console.debug(
            "VRF completion event arrived; state read is still catching up:",
            error
          );
        }
      }

      /*
        Poll pending/realtime state in parallel with the event listeners.

        Important: a frontend timeout must NEVER unlock the action while
        the contract still has pendingRequestId != 0. This preserves the
        original action context so the battle log can be generated even
        when the active network fulfills VRF several minutes late.
      */
      if (
        elapsed >
        600
      ) {
        try {
          const realtime =
            await fetchPlayerState(
              playerAddress,
              "realtime"
            );

          if (!isPlayerViewCurrent(view, playerAddress)) return null;

          if (
            realtime.pendingRequestId >
            BigInt(0)
          ) {
            sawPendingRequest =
              true;

            observedRequestId =
              realtime.pendingRequestId;
          }

          const changed =
            beforeState
              ? playerStateChanged(
                  beforeState,
                  realtime
                )
              : false;

          if (canResolveVrfState(
            realtime.pendingRequestId,
            sawPendingRequest,
            changed
          )) {
            const actionTiming =
              actionTimingRef.current;

            if (
              actionTiming &&
              !actionTiming.vrfSource
            ) {
              actionTiming.vrfSource =
                "state-polling";
            }

            const remainingDisplay =
              MIN_VRF_DISPLAY_MS -
              (
                runtimeNowMs() -
                displayStartedAt
              );

            if (
              remainingDisplay >
              0
            ) {
              await sleep(
                remainingDisplay
              );

              if (!isPlayerViewCurrent(view, playerAddress)) return null;
            }

            return finishFastVrfResolution(
              playerAddress,
              displayStartedAt,
              realtime,
              "VRF resolved via pending-state recovery; canonical action lock engaged",
              view,
              beforeState
            );
          }
        } catch (
          error
        ) {
          if (!isPlayerViewCurrent(view, playerAddress)) return null;
          console.debug(
            "Realtime VRF recovery still waiting:",
            error
          );
        }

        /*
          Periodically verify canonical state too. This is intentionally
          a recovery path, not the visual critical path.
        */
        if (
          elapsed %
            2_000 <
          TESTNET_POLLING_MS
        ) {
          try {
            const canonical =
              await fetchPlayerState(
                playerAddress,
                "canonical"
              );

            if (!isPlayerViewCurrent(view, playerAddress)) return null;

            if (
              canonical.pendingRequestId >
              BigInt(0)
            ) {
              sawPendingRequest =
                true;

              observedRequestId =
                canonical.pendingRequestId;
            }

            const changed =
              beforeState
                ? playerStateChanged(
                    beforeState,
                    canonical
                  )
                : false;

            if (canResolveVrfState(
              canonical.pendingRequestId,
              sawPendingRequest,
              changed
            )) {
              return finishFastVrfResolution(
                playerAddress,
                displayStartedAt,
                canonical,
                "VRF resolved via canonical recovery; canonical action lock engaged",
                view,
                beforeState
              );
            }
          } catch (
            error
          ) {
            if (!isPlayerViewCurrent(view, playerAddress)) return null;
            console.debug(
              "Canonical VRF recovery still waiting:",
              error
            );
          }
        }
      }

      await sleep(
        TESTNET_POLLING_MS
      );
    }

    return null;
  }

  function extractRandomnessRequestId(
    receipt:
      Awaited<
        ReturnType<
          typeof waitForReceipt
        >
      >,

    playerAddress:
      Address,

    expectedKind:
      number
  ):
    bigint | null {
    for (
      const log
      of receipt.logs
    ) {
      if (
        log.address.toLowerCase() !==
        DUNGEON_ADDRESS.toLowerCase()
      ) {
        continue;
      }

      try {
        const decoded =
          decodeEventLog({
            abi:
              dungeonAbi,

            data:
              log.data,

            topics:
              log.topics as unknown as [
                `0x${string}`,
                ...`0x${string}`[],
              ],
          });

        if (
          decoded.eventName !==
          "RandomnessRequested"
        ) {
          continue;
        }

        const args =
          decoded.args as {
            player:
              Address;

            requestId:
              bigint;

            kind:
              number;

            numberCount:
              number;
          };

        if (
          args.player.toLowerCase() ===
            playerAddress.toLowerCase() &&
          Number(
            args.kind
          ) ===
            expectedKind
        ) {
          return args.requestId;
        }
      } catch {
        // Ignore unrelated logs.
      }
    }

    return null;
  }

  /*
    ==========================================================
    LOAD
    ==========================================================
  */

  async function loadPlayer(
    playerAddress:
      Address
  ) {
    const view = walletViewRef.current.capture();
    if (!isPlayerViewCurrent(view, playerAddress)) return;
    try {
      const state =
        await fetchPlayerState(
          playerAddress,
          "canonical"
        );

      if (!isPlayerViewCurrent(view, playerAddress)) return;

      /*
        Startup must never wait for an old VRF request to resolve before
        rendering the game. If RISE still has a pending request from a
        previous action, show the current onchain state immediately, keep
        gameplay locked, and recover the VRF in the background.
      */
      setPlayer(
        state
      );

      setActionReady(
        state.pendingRequestId ===
          BigInt(0)
      );

      // A live VRF request is not the same thing as canonical finalization.
      setCanonicalSyncing(
        false
      );

      setLoading(
        false
      );

      if (
        state.pendingRequestId >
        BigInt(0)
      ) {
        const displayStartedAt =
          runtimeNowMs();

        setRollingKind(
          state.pendingRequestKind
        );

        setVrfDelayed(
          false
        );

        setVrfRetryAvailable(
          false
        );

        void (async () => {
          try {
            const recovered =
              await waitForFastVRF(
                state.pendingRequestId,
                playerAddress,
                displayStartedAt,
                state.pendingRequestKind,
                0,
                state,
                null,
                view
              );

            if (
              isPlayerViewCurrent(view, playerAddress) && recovered
            ) {
              addMessages([
                `🎲 Pending ${activeRandomnessProviderLabel()} request resolved.`,
              ]);
            }
          } catch (
            error
          ) {
            if (!isPlayerViewCurrent(view, playerAddress)) return;
            console.error(
              "Background startup VRF recovery failed:",
              error
            );
          } finally {
            if (isPlayerViewCurrent(view, playerAddress)) {
              setRollingKind(
                RequestKind.None
              );

              setVrfDelayed(
                false
              );

              setVrfRetryAvailable(
                false
              );
            }
          }
        })();
      } else {
        setRollingKind(
          RequestKind.None
        );

        setVrfDelayed(
          false
        );

        setVrfRetryAvailable(
          false
        );
      }
    } catch (
      error
    ) {
      if (!isPlayerViewCurrent(view, playerAddress)) return;
      console.error(
        error
      );

      setWalletMessage(
        `Could not read Delveworn from ${ACTIVE_NETWORK_LABEL}.`
      );

      setLoading(
        false
      );
    }
  }

  async function restoreSomniaInstantPlay(
    ownerAddress: Address
  ) {
    const view = selectWalletView(ownerAddress, "somnia-session");
    connectedAddressRef.current = ownerAddress;
    setSomniaSessionModeEnabled(
      true
    );

    setSomniaSessionMode(
      ownerAddress,
      true
    );

    const record =
      readSomniaSessionRecord(
        ownerAddress
      );

    if (!record) {
      setSomniaSessionHandle(
        null
      );

      setConnectedAddress(
        ownerAddress
      );

      setPlayer(
        null
      );

      setLoading(
        false
      );

      return;
    }

    try {
      const {
        restoreSomniaSession,
      } = await import(
        "./somnia-session-keys"
      );

      const handle =
        await restoreSomniaSession(
          record
        );

      if (!walletViewRef.current.isCurrent(view)) return;
      connectedAddressRef.current = handle.record.smartAccountAddress;
      setSomniaSessionHandle(
        handle
      );

      setConnectedAddress(
        handle.record.smartAccountAddress
      );

      await loadPlayer(
        handle.record.smartAccountAddress
      );
    } catch (
      error
    ) {
      if (!walletViewRef.current.isCurrent(view)) return;
      console.warn(
        "Stored Somnia session could not be restored:",
        error
      );

      clearSomniaSessionRecord(
        ownerAddress
      );

      setSomniaSessionHandle(
        null
      );

      setConnectedAddress(
        ownerAddress
      );

      setPlayer(
        null
      );

      setLoading(
        false
      );

      setWalletMessage(
        "The previous popup-free session expired or was revoked. Approve a new temporary session to continue."
      );
    }
  }

  async function connectWallet(
    wallet:
      "rise" |
      "metamask" |
      "somnia-session",
    purpose: "play" | "faucet" = "play"
  ) {
    if (walletControlsBusy || walletTransitionLockRef.current) return;
    walletTransitionLockRef.current = true;
    setWalletTransitionPending(true);
    faucetEntryIntentRef.current = purpose === "faucet";
    setFaucetEntryOpen(purpose === "faucet");
    const label =
      wallet ===
        "rise"
        ? "RISE Wallet"
        : "MetaMask";

    const wantsSomniaSession =
      wallet ===
        "somnia-session";

    if (purpose === "play") somniaModeIntentRef.current = wantsSomniaSession;

    try {
      if (
        wantsSomniaSession &&
        !supportsThirdwebSessionKeys()
      ) {
        throw new Error(
          "Somnia popup-free play is not enabled for this deployment."
        );
      }

      setSomniaSessionModeEnabled(
        wantsSomniaSession
      );

      setWalletMessage(
        ""
      );

      setLoading(
        purpose === "play"
      );

      const connectorToUse = wallet === "rise"
        ? connectors.find(candidate => candidate.id === RISE_WALLET_CONNECTOR_ID)
        : await selectMetaMaskConnector(connectors, getConnection(wagmiConfig).connector);

      if (
        !connectorToUse
      ) {
        throw new Error(
          label + " connector is unavailable."
        );
      }

      const connection = await connectOrReuseWallet({
        config: wagmiConfig,
        connector: connectorToUse,
        chainId: ACTIVE_CHAIN_ID,
        connect: parameters => connectMutation.mutateAsync(parameters),
      });

      if (connection.reused) {
        if (purpose === "faucet") return;
        const ownerAddress = connection.address;

        if (
          wantsSomniaSession
        ) {
          await restoreSomniaInstantPlay(
            ownerAddress
          );
        } else {
          selectWalletView(ownerAddress, "standard");
          connectedAddressRef.current = ownerAddress;
          setSomniaSessionMode(
            ownerAddress,
            false
          );

          setSomniaSessionHandle(
            null
          );

          setConnectedAddress(
            ownerAddress
          );

          await loadPlayer(
            ownerAddress
          );
        }

        return;
      }
    } catch (
      error
    ) {
      console.error(
        error
      );

      if (wantsSomniaSession) {
        somniaModeIntentRef.current = false;
        setSomniaSessionModeEnabled(false);
      }

      setLoading(
        false
      );

      setWalletMessage(
        wallet === "rise" ? label + " connection failed." : metaMaskConnectionFailureMessage(error)
      );
    } finally {
      walletTransitionLockRef.current = false;
      setWalletTransitionPending(false);
    }
  }

  async function createSomniaInstantPlaySession() {
    if (walletControlsBusy || walletTransitionLockRef.current) return;
    const view = walletViewRef.current.capture();
    if (
      !wagmiAddress ||
      !connector ||
      !isMetaMask
    ) {
      setWalletMessage(
        "Connect MetaMask first."
      );

      return;
    }

    const ownerAddress =
      getAddress(
        wagmiAddress
      );

    walletTransitionLockRef.current = true;
    try {
      setSomniaSessionCreating(
        true
      );

      setWalletMessage(
        ""
      );

      const {
        createSomniaSession,
      } = await import(
        "./somnia-session-keys"
      );

      const handle =
        await createSomniaSession(
          ownerAddress,
          await connector.getProvider() as EIP1193Provider
        );

      if (!walletViewRef.current.isCurrent(view)) return;
      connectedAddressRef.current = handle.record.smartAccountAddress;
      writeSomniaSessionRecord(
        handle.record
      );

      setSomniaSessionMode(
        ownerAddress,
        true
      );

      setSomniaSessionHandle(
        handle
      );

      setConnectedAddress(
        handle.record.smartAccountAddress
      );

      setLoading(
        true
      );

      await loadPlayer(
        handle.record.smartAccountAddress
      );
    } catch (
      error
    ) {
      if (!walletViewRef.current.isCurrent(view)) return;
      console.error(
        error
      );

      setWalletMessage(
        somniaSessionFailureMessage(error)
      );
    } finally {
      walletTransitionLockRef.current = false;
      setSomniaSessionCreating(
        false
      );
    }
  }

  async function createSession() {
    if (
      supportsThirdwebSessionKeys() &&
      somniaSessionMode
    ) {
      await createSomniaInstantPlaySession();
      return;
    }

    if (
      !connectedAddress ||
      !connector
    ) {
      setWalletMessage(
        "Connect RISE Wallet first."
      );

      return;
    }

    if (
      connector.id !==
      RISE_WALLET_CONNECTOR_ID
    ) {
      setWalletMessage(
        "Instant Play requires the RISE Wallet connector. Reset the wallet connection and reconnect with RISE Wallet."
      );

      return;
    }

    try {
      setWalletMessage(
        ""
      );

      const privateKey =
        P256.randomPrivateKey();

      const publicKey =
        PublicKey.toHex(
          P256.getPublicKey({
            privateKey,
          }),
          {
            includePrefix:
              false,
          }
        );

      await grantPermissions
        .mutateAsync({
          connector,

          key: {
            publicKey,
            type:
              "p256",
          },

          expiry:
            Math.floor(
              runtimeNowMs() /
                1000
            ) +
            SESSION_DURATION_SECONDS,

          feeToken:
            null,

          permissions: {
            calls:
              SESSION_FUNCTION_SIGNATURES.map(
                (
                  signature
                ) => ({
                  to:
                    DUNGEON_ADDRESS,

                  signature:
                    selectorForSessionSignature(
                      signature
                    ) as `0x${string}`,
                })
              ),
          },
        } as never);

      localStorage.setItem(
        sessionStorageKey(
          connectedAddress
        ),
        privateKey
      );

      setSessionPrivateKey(
        privateKey
      );

      setSessionPublicKey(
        publicKey
      );

      setSessionAuthorized(
        true
      );

      await permissionsQuery
        .refetch();

      setWalletMessage(
        ""
      );
    } catch (
      error
    ) {
      console.error(
        error
      );

      const message =
        errorText(
          error
        );

      if (
        message.includes(
          "wallet_grantPermissions"
        ) ||
        message.includes(
          "does not exist"
        ) ||
        message.includes(
          "not available"
        )
      ) {
        setWalletMessage(
          "This connection is using a standard browser-wallet provider, which cannot create RISE session keys. Reset the connection, then reconnect through RISE Wallet / passkey."
        );

        return;
      }

      setWalletMessage(
        "Could not enable Instant Play. The permission request was cancelled or failed."
      );
    }
  }

  async function resetWalletConnection() {
    if (walletControlsBusy || walletTransitionLockRef.current) return;
    walletTransitionLockRef.current = true;
    setWalletTransitionPending(true);
    clearWalletView();
    connectedAddressRef.current = null;
    somniaModeIntentRef.current = false;
    try {
      if (
        connectedAddress &&
        isRiseWallet
      ) {
        localStorage.removeItem(
          sessionStorageKey(
            connectedAddress
          )
        );
      }

      setSessionPrivateKey(
        null
      );

      setSessionPublicKey(
        null
      );

      setSessionAuthorized(
        false
      );

      if (
        wagmiAddress
      ) {
        setSomniaSessionMode(
          getAddress(
            wagmiAddress
          ),
          false
        );
      }

      setSomniaSessionModeEnabled(
        false
      );

      setSomniaSessionHandle(
        null
      );

      setPlayer(
        null
      );

      setConnectedAddress(
        null
      );

      setWalletMessage(
        ""
      );

      if (
        isConnected
      ) {
        await disconnectMutation
          .mutateAsync();
      }
    } catch (
      error
    ) {
      console.error(
        error
      );

      setWalletMessage(
        "Could not reset the wallet connection. Reload the page and try again."
      );
    } finally {
      walletTransitionLockRef.current = false;
      setWalletTransitionPending(false);
    }
  }

  async function revokeSession() {
    if (walletControlsBusy || walletTransitionLockRef.current) return;
    const view = walletViewRef.current.capture();
    if (
      !connectedAddress
    ) {
      return;
    }

    walletTransitionLockRef.current = true;
    setWalletTransitionPending(true);
    try {
      if (
        hasSomniaSession &&
        somniaSessionHandle &&
        wagmiAddress &&
        connector
      ) {
        const ownerAddress =
          getAddress(
            wagmiAddress
          );

        const {
          revokeSomniaSession,
        } = await import(
          "./somnia-session-keys"
        );

        const result =
          await revokeSomniaSession(
            somniaSessionHandle.record,
            await connector.getProvider() as EIP1193Provider
          );

        const receipt =
          await waitForReceipt(
            result.transactionHash
          );

        if (
          receipt.status !==
            "success"
        ) {
          throw new Error(
            "Session revocation reverted."
          );
        }

        if (!walletViewRef.current.isCurrent(view)) return;
        selectWalletView(ownerAddress, "standard");
        somniaModeIntentRef.current = false;
        connectedAddressRef.current = ownerAddress;
        clearSomniaSessionRecord(
          ownerAddress
        );

        setSomniaSessionHandle(
          null
        );

        setSomniaSessionModeEnabled(
          false
        );

        setConnectedAddress(
          ownerAddress
        );

        setLoading(
          true
        );

        await loadPlayer(
          ownerAddress
        );

        return;
      }

      if (
        activePermission
          ?.id
      ) {
        await revokePermissions
          .mutateAsync({
            id:
              activePermission.id,
          } as never);
      }

      localStorage.removeItem(
        sessionStorageKey(
          connectedAddress
        )
      );

      setSessionPrivateKey(
        null
      );

      setSessionPublicKey(
        null
      );

      setSessionAuthorized(
        false
      );

      await permissionsQuery
        .refetch();
    } catch (
      error
    ) {
      if (!walletViewRef.current.isCurrent(view)) return;
      console.error(
        error
      );

      setWalletMessage(
        "Could not revoke the current Instant Play session."
      );
    } finally {
      walletTransitionLockRef.current = false;
      setWalletTransitionPending(false);
    }
  }

  type SessionReceiptLog = {
    address:
      Address;

    data:
      `0x${string}`;

    topics:
      readonly `0x${string}`[];
  };

  type SessionStatusReceipt = {
    transactionHash:
      `0x${string}`;

    status?:
      string;

    logs?:
      SessionReceiptLog[];
  };

  type SessionSendResult = {
    hash:
      `0x${string}` |
      null;

    logs:
      SessionReceiptLog[];

    bundleId:
      string;
  };

  function successfulSessionReceipt(
    receipts:
      SessionStatusReceipt[] |
      undefined
  ):
    SessionStatusReceipt | null {
    const successful =
      (receipts ?? []).filter(
        (receipt) =>
          receipt.status !==
          "0x0"
      );

    if (
      successful.length ===
      0
    ) {
      return null;
    }

    /*
      RISE Wallet can report bundle status 500 (partial revert) even
      when the Delveworn call itself succeeded. Prefer the successful
      receipt that actually emitted a log from our game contract.
    */
    const dungeonReceipt =
      successful.find(
        (receipt) =>
          (receipt.logs ?? []).some(
            (log) =>
              log.address.toLowerCase() ===
              DUNGEON_ADDRESS.toLowerCase()
          )
      );

    return (
      dungeonReceipt ??
      successful[
        successful.length - 1
      ] ??
      null
    );
  }

  async function monitorSessionBundle(
    provider: {
      request: (args: {
        method: string;
        params?: unknown[];
      }) => Promise<any>;
    },
    bundleId: string
  ) {
    const deadline =
      runtimeNowMs() +
      SESSION_STATUS_TIMEOUT_MS;

    while (runtimeNowMs() < deadline) {
      try {
        const status =
          await provider.request({
            method: "wallet_getCallsStatus",
            params: [bundleId],
          }) as {
            status: number;
            receipts?: SessionStatusReceipt[];
          };

        if (status.status === 200) {
          sessionBundleFailureRef.current.delete(
            bundleId
          );
          return;
        }

        if (status.status === 500) {
          const receipt =
            successfulSessionReceipt(status.receipts);

          if (receipt?.transactionHash) {
            console.debug(
              "RISE Wallet bundle reported partial status after gameplay completion.",
              status
            );
          } else {
            console.warn(
              "RISE Wallet bundle partially reverted without a successful gameplay receipt.",
              status
            );

            sessionBundleFailureRef.current.set(
              bundleId,
              "RISE Wallet partially reverted the gameplay bundle before a successful dungeon transaction was confirmed."
            );
          }
          return;
        }

        if (
          status.status === 300 ||
          status.status === 400
        ) {
          console.error(
            "RISE Wallet background bundle failure:",
            status
          );

          sessionBundleFailureRef.current.set(
            bundleId,
            `RISE Wallet rejected the gameplay bundle with status ${status.status}.`
          );
          return;
        }
      } catch (error) {
        console.debug(
          "RISE Wallet background status check delayed:",
          error
        );
      }

      await sleep(250);
    }
  }

  function errorText(
    error: unknown
  ) {
    if (
      error instanceof
      Error
    ) {
      return (
        `${error.name}: ${error.message}`
      );
    }

    try {
      return JSON.stringify(
        error
      );
    } catch {
      return String(
        error
      );
    }
  }

  async function sendDungeonSessionCall(
    functionName:
      SessionAction,

    waitForStatus =
      true,

    args:
      readonly unknown[] = [],

    onSubmitted?: () => void
  ):
    Promise<
      SessionSendResult
    > {
    if (
      !connectedAddress ||
      !connector ||
      !sessionPrivateKey ||
      !sessionPublicKey ||
      !hasSession
    ) {
      throw new Error(
        "Instant Play session is not active."
      );
    }

    timingLog(
      "connector.getProvider start"
    );

    setActionProgressPhase(
      "preparing"
    );

    const provider =
      (
        await connector
          .getProvider()
      ) as {
        request:
          (
            args: {
              method:
                string;

              params?:
                unknown[];
            }
          ) =>
            Promise<any>;
      };

    timingLog(
      "connector.getProvider done"
    );

    const data =
      encodeFunctionData({
        abi:
          dungeonAbi,

        functionName,

        args,
      } as any);

    let lastError:
      unknown = null;

    for (
      let attempt = 0;
      attempt < 12;
      attempt++
    ) {
      try {
        timingLog(
          `wallet_prepareCalls start (attempt ${attempt + 1})`
        );

        const prepared =
          await provider.request({
            method:
              "wallet_prepareCalls",

            params: [
              {
                calls: [
                  {
                    to:
                      DUNGEON_ADDRESS,

                    data,
                  },
                ],

                chainId:
                  toHex(
                    chainId
                  ),

                from:
                  connectedAddress,

                atomicRequired:
                  true,

                key: {
                  publicKey:
                    sessionPublicKey,

                  type:
                    "p256",
                },
              },
            ],
          });

        timingLog(
          "wallet_prepareCalls done"
        );

        const {
          digest,
          capabilities,
          ...request
        } =
          prepared as {
            digest:
              `0x${string}`;

            capabilities?:
              unknown;

            [key:
              string]:
              unknown;
          };

        timingLog(
          "P256 sign start"
        );

        const signature =
          Signature.toHex(
            P256.sign({
              payload:
                digest,

              privateKey:
                sessionPrivateKey,
            })
          );

        timingLog(
          "P256 sign done"
        );

        timingLog(
          "wallet_sendPreparedCalls start"
        );

        setActionProgressPhase(
          "submitting"
        );

        const result =
          await provider.request({
            method:
              "wallet_sendPreparedCalls",

            params: [
              {
                ...request,

                ...(
                  capabilities
                    ? {
                        capabilities,
                      }
                    : {}
                ),

                signature,
              },
            ],
          });

        timingLog(
          "wallet_sendPreparedCalls done"
        );

        const bundleId =
          Array.isArray(
            result
          )
            ? result[0]
                ?.id
            : result?.id;

        if (!bundleId) {
          throw new Error(
            "RISE Wallet returned no call bundle id."
          );
        }

        onSubmitted?.();

        setActionProgressPhase(
          "inclusion"
        );

        if (!waitForStatus) {
          timingLog(
            `bundle accepted (${bundleId})`
          );

          /*
            Fast gameplay path: the signed session-key bundle has been
            accepted. Do not block the animation on wallet status polling.
            The lean RandomnessFulfilled event confirms gameplay success;
            wallet status continues in the background for diagnostics.
          */
          sessionBundleFailureRef.current.delete(
            bundleId
          );

          void monitorSessionBundle(
            provider,
            bundleId
          );

          return {
            hash: null,
            logs: [],
            bundleId,
          };
        }

        const deadline =
          runtimeNowMs() +
          SESSION_STATUS_TIMEOUT_MS;

        while (
          runtimeNowMs() <
          deadline
        ) {
          const status =
            await provider.request({
              method:
                "wallet_getCallsStatus",

              params: [
                bundleId,
              ],
            }) as {
              status:
                number;

              receipts?:
                SessionStatusReceipt[];
            };

          if (
            status.status ===
            200
          ) {
            const receipt =
              successfulSessionReceipt(
                status.receipts
              );

            if (
              !receipt
                ?.transactionHash
            ) {
              throw new Error(
                "RISE Wallet confirmed the call but returned no successful transaction receipt."
              );
            }

            return {
              hash:
                receipt.transactionHash,

              logs:
                receipt.logs ??
                [],

              bundleId,
            };
          }

          if (
            status.status ===
            500
          ) {
            /*
              500 means the bundle partially reverted, not that every
              transaction failed. The RISE Wallet smart-account flow can
              still contain a successful Delveworn receipt. If that
              receipt exists, continue with the normal VRF/state flow
              instead of showing a false transaction-failed alert.
            */
            const receipt =
              successfulSessionReceipt(
                status.receipts
              );

            console.warn(
              "RISE Wallet returned partial bundle status 500.",
              status
            );

            if (
              receipt
                ?.transactionHash
            ) {
              return {
                hash:
                  receipt.transactionHash,

                logs:
                  receipt.logs ??
                  [],

                bundleId,
              };
            }

            throw new Error(
              "RISE Wallet partially reverted the bundle and returned no successful receipt."
            );
          }

          if (
            status.status ===
              300 ||
            status.status ===
              400
          ) {
            console.error(
              "RISE Wallet terminal bundle failure:",
              status
            );

            throw new Error(
              `RISE Wallet call failed with status ${status.status}.`
            );
          }

          await sleep(
            SESSION_STATUS_POLL_MS
          );
        }

        throw new Error(
          "RISE Wallet call status timed out."
        );
      } catch (
        error
      ) {
        lastError =
          error;

        const message =
          errorText(
            error
          );

        /*
          If the previous VRF callback has visually completed a few
          milliseconds before the wallet's simulation view catches up,
          retry locally. No popup is involved, so this is invisible to
          the player.
        */
        if (
          /randomness pending/i.test(
            message
          ) &&
          attempt <
            11
        ) {
          await sleep(
            75
          );

          continue;
        }

        throw error;
      }
    }

    throw (
      lastError ??
      new Error(
        "Session call failed."
      )
    );
  }

  async function sendDungeonStandardCall(
    functionName:
      SessionAction,

    args:
      readonly unknown[] = [],

    onSubmitted?: () => void
  ): Promise<
    SessionSendResult
  > {
    if (
      !connectedAddress ||
      !connector
    ) {
      throw new Error(
        "Standard wallet is not connected."
      );
    }

    const provider =
      asInjectedProvider(
        await connector
          .getProvider()
      );

    const walletClient =
      await createConnectedWalletClient(
        connectedAddress,
        provider
      );

    const data =
      encodeFunctionData({
        abi:
          dungeonAbi,

        functionName,

        args,
      } as never);

    setActionProgressPhase(
      "submitting"
    );

    const hash =
      await walletClient
        .sendTransaction({
          account:
            connectedAddress,
          chain:
            ACTIVE_CHAIN,
          to:
            DUNGEON_ADDRESS,
          data,
        });

    onSubmitted?.();

    setActionProgressPhase(
      "inclusion"
    );

    const receipt =
      await waitForReceipt(
        hash
      );

    if (
      receipt.status !==
        "success"
    ) {
      throw new Error(
        "Wallet transaction reverted."
      );
    }

    return {
      hash,
      logs:
        receipt.logs as unknown as
          SessionReceiptLog[],
      bundleId:
        "",
    };
  }

  async function sendDungeonSomniaSessionCall(
    functionName:
      SessionAction,

    waitForStatus =
      true,

    args:
      readonly unknown[] = [],

    onSubmitted?: () => void
  ): Promise<
    SessionSendResult
  > {
    if (
      !somniaSessionHandle ||
      !hasSomniaSession
    ) {
      throw new Error(
        "Somnia popup-free session is not active."
      );
    }

    const data =
      encodeFunctionData({
        abi:
          dungeonAbi,

        functionName,

        args,
      } as never);

    const {
      sendSomniaSessionTransaction,
    } = await import(
      "./somnia-session-keys"
    );

    const result =
      await sendSomniaSessionTransaction(
        somniaSessionHandle.record,
        data,
        (
          phase
        ) => {
          setActionProgressPhase(
            phase
          );
        }
      );

    onSubmitted?.();

    if (actionTimingRef.current) {
      actionTimingRef.current.smartAccount =
        result.benchmark;
    }

    timingLog(
      "Somnia smart-account transaction confirmed"
    );

    if (!waitForStatus) {
      /*
        Thirdweb's smart-account sender has already waited for the ERC-4337
        user operation receipt before returning the transaction hash. VRF
        actions are completed by the lean RandomnessFulfilled watcher, so a
        second HTTP receipt lookup only delays the animation without adding a
        stronger confirmation signal.
      */
      return {
        hash:
          result.transactionHash,
        logs: [],
        bundleId:
          "",
      };
    }

    const receipt =
      await waitForReceipt(
        result.transactionHash
      );

    if (
      receipt.status !==
        "success"
    ) {
      throw new Error(
        "Somnia session transaction reverted."
      );
    }

    return {
      hash:
        result.transactionHash,
      logs:
        receipt.logs as unknown as
          SessionReceiptLog[],
      bundleId:
        "",
    };
  }

  async function sendDungeonActionCall(
    functionName:
      SessionAction,

    waitForStatus =
      true,

    args:
      readonly unknown[] = [],

    onSubmitted?: () => void
  ): Promise<
    SessionSendResult
  > {
    if (
      isRiseWallet
    ) {
      if (
        !hasSession
      ) {
        throw new Error(
          "Instant Play session is not active."
        );
      }

      if (
        (functionName === "collectLoot" || functionName === "discardLoot") &&
        !sessionAuthorized &&
        !sessionPermissionAllows(
          activePermission,
          DUNGEON_ADDRESS,
          V4_SESSION_SIGNATURE_BY_ACTION[functionName]
        )
      ) {
        // Sessions granted before V4 do not include these selectors. Use the
        // connected wallet for this one call instead of submitting an action
        // the temporary key is not authorized to make.
        return sendDungeonStandardCall(
          functionName,
          args,
          onSubmitted
        );
      }

      return sendDungeonSessionCall(
        functionName,
        waitForStatus,
        args,
        onSubmitted
      );
    }

    if (
      isMetaMask
    ) {
      if (
        somniaSessionMode
      ) {
        return sendDungeonSomniaSessionCall(
          functionName,
          waitForStatus,
          args,
          onSubmitted
        );
      }

      return sendDungeonStandardCall(
        functionName,
        args,
        onSubmitted
      );
    }

    throw new Error(
      supportsInstantPlay()
        ? "Connect RISE Wallet or MetaMask before continuing."
        : "Connect MetaMask before continuing."
    );
  }

  async function retryVrf() {
    if (
      !supportsRandomnessRetry() ||
      !connectedAddress ||
      !canPlay ||
      canonicalSyncing ||
      vrfRetrying
    ) {
      return;
    }

    let originalRequestId =
      BigInt(0);

    try {
      setVrfRetrying(
        true
      );

      setWalletMessage(
        ""
      );

      const available =
        await publicClient.readContract({
          address:
            DUNGEON_ADDRESS,

          abi:
            dungeonAbi,

          functionName:
            "randomnessRetryAvailable",

          args: [
            connectedAddress,
          ],
        });

      if (!available) {
        setVrfRetryAvailable(
          false
        );

        return;
      }

      const beforeRetry =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      originalRequestId =
        beforeRetry.pendingRequestId;

      if (
        beforeRetry.pendingRequestId ===
        BigInt(0)
      ) {
        setPlayer(
          beforeRetry
        );

        setVrfRetryAvailable(
          false
        );

        setVrfDelayed(
          false
        );

        setRollingKind(
          RequestKind.None
        );

        setActionReady(
          true
        );

        return;
      }

      console.info(
        `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} VRF] retrying request ${beforeRetry.pendingRequestId.toString()}`
      );

      await sendDungeonActionCall(
        "retryRandomness"
      );

      const afterRetry =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      setPlayer(
        afterRetry
      );

      setVrfRetryAvailable(
        false
      );

      if (
        afterRetry.pendingRequestId ===
        BigInt(0)
      ) {
        setVrfDelayed(
          false
        );

        setRollingKind(
          RequestKind.None
        );

        setActionReady(
          true
        );

        setCanonicalSyncing(
          false
        );

        setWalletMessage(
          ""
        );

        return;
      }

      setActionReady(
        false
      );

      setRollingKind(
        afterRetry.pendingRequestKind
      );

      setVrfDelayed(
        true
      );

      setWalletMessage(
        ""
      );

      console.info(
        `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} VRF] request ${beforeRetry.pendingRequestId.toString()} replaced by ${afterRetry.pendingRequestId.toString()}`
      );
    } catch (
      error
    ) {
      console.error(
        "VRF retry failed:",
        error
      );

      /*
        The session bundle may have landed even if wallet status polling
        failed. Re-read canonical state before presenting a failure so we
        never encourage a duplicate retry of a request that was already
        replaced or fulfilled.
      */
      try {
        const recovered =
          await fetchPlayerState(
            connectedAddress,
            "canonical"
          );

        setPlayer(
          recovered
        );

        if (
          recovered.pendingRequestId ===
          BigInt(0)
        ) {
          setVrfRetryAvailable(
            false
          );

          setVrfDelayed(
            false
          );

          setRollingKind(
            RequestKind.None
          );

          setActionReady(
            true
          );

          setCanonicalSyncing(
            false
          );

          setWalletMessage(
            ""
          );

          return;
        }

        if (
          originalRequestId !==
            BigInt(0) &&
          recovered.pendingRequestId !==
            originalRequestId
        ) {
          setVrfRetryAvailable(
            false
          );

          setActionReady(
            false
          );

          setRollingKind(
            recovered.pendingRequestKind
          );

          setVrfDelayed(
            true
          );

          setWalletMessage(
            ""
          );

          console.info(
            `[${ACTIVE_ECOSYSTEM_NAME.toUpperCase()} VRF] retry landed despite wallet status error: ${originalRequestId.toString()} -> ${recovered.pendingRequestId.toString()}`
          );

          return;
        }

        const stillAvailable =
          await publicClient.readContract({
            address:
              DUNGEON_ADDRESS,

            abi:
              dungeonAbi,

            functionName:
              "randomnessRetryAvailable",

            args: [
              connectedAddress,
            ],
          });

        setVrfRetryAvailable(
          Boolean(
            stillAvailable
          )
        );
      } catch (
        recoveryError
      ) {
        console.debug(
          "VRF retry recovery read not ready:",
          recoveryError
        );
      }

      setWalletMessage(
        "The VRF retry could not be confirmed. The original action remains locked safely; try RETRY VRF again only if the button reappears."
      );
    } finally {
      setVrfRetrying(
        false
      );
    }
  }

  function extractRandomnessRequestIdFromLogs(
    logs:
      SessionReceiptLog[],

    playerAddress:
      Address,

    expectedKind:
      number
  ):
    bigint | null {
    for (
      const log
      of logs
    ) {
      if (
        log.address.toLowerCase() !==
        DUNGEON_ADDRESS.toLowerCase()
      ) {
        continue;
      }

      try {
        const decoded =
          decodeEventLog({
            abi:
              dungeonAbi,

            data:
              log.data,

            topics:
              log.topics as unknown as [
                `0x${string}`,
                ...`0x${string}`[],
              ],
          });

        if (
          decoded.eventName !==
          "RandomnessRequested"
        ) {
          continue;
        }

        const args =
          decoded.args as {
            player:
              Address;

            requestId:
              bigint;

            kind:
              number;
          };

        if (
          args.player.toLowerCase() ===
            playerAddress.toLowerCase() &&
          Number(
            args.kind
          ) ===
            expectedKind
        ) {
          return args.requestId;
        }
      } catch {
        // Ignore unrelated logs.
      }
    }

    return null;
  }

  /*
    ==========================================================
    PENDING LOOT TRANSACTION
    ==========================================================
  */

  async function runPendingLootTransaction(
    functionName: LootAction
  ) {
    if (
      !player ||
      !connectedAddress ||
      !player.supportsPendingLoot ||
      !player.pendingLoot.available ||
      player.pendingLoot.room !== player.roomsCleared ||
      interactionLock.current ||
      !actionReady ||
      canonicalSyncing ||
      player.pendingRequestId > BigInt(0)
    ) {
      return;
    }

    const playerAddress = connectedAddress;
    const view = walletViewRef.current.capture();
    let submissionObserved = false;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(functionName);
      setActionProgressPhase("preparing");

      if (!canPlay) {
        setWalletMessage(
          supportsInstantPlay()
            ? "Connect RISE Wallet or MetaMask before continuing."
            : "Connect MetaMask before continuing."
        );
        return;
      }

      const after = await executePendingLootAction(
        () => sendDungeonActionCall(
          functionName,
          true,
          [],
          () => {
            submissionObserved = true;
          }
        ),
        () => fetchPlayerState(playerAddress, "canonical")
      );
      if (!isPlayerViewCurrent(view, playerAddress)) return;

      setPlayer(after);
      setActionReady(true);
      setCanonicalSyncing(false);
      setActionFeedback(
        functionName === "collectLoot"
          ? "Loot collected."
          : "Loot left behind."
      );
      if (functionName === "collectLoot") {
        audio.playOutcome("loot");
        addMessages(["🎒 Loot collected."]);
      } else {
        addMessages(["🚪 You leave the loot behind."]);
      }
    } catch (error) {
      // A wallet or receipt waiter may throw after inclusion. These actions
      // are idempotent, so every error gets one canonical recovery read before
      // the floor remains visible or the UI reports failure.
      try {
        const recovered = await fetchPlayerState(
          playerAddress,
          "canonical"
        );
        if (!isPlayerViewCurrent(view, playerAddress)) return;
        setPlayer(recovered);
        if (!recovered.pendingLoot.available) {
          setActionReady(true);
          setCanonicalSyncing(false);
          setActionFeedback(
            functionName === "collectLoot"
              ? "Loot collected."
              : "Loot left behind."
          );
          return;
        }
      } catch (recoveryError) {
        console.warn("Pending loot recovery read failed:", recoveryError);
      }

      if (!isPlayerViewCurrent(view, playerAddress)) return;
      if (!submissionObserved && isExplicitWalletRejection(error)) {
        setActionReady(true);
        setCanonicalSyncing(false);
        setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
        return;
      }

      setActionReady(false);
      setCanonicalSyncing(true);
      setWalletMessage(
        "Loot confirmation was interrupted. Actions stay paused while the latest result is checked."
      );
      const settled = await pollForCanonicalRecovery({
        readCanonical: () => fetchPlayerState(playerAddress, "canonical"),
        isRecovered: (state) => !state.pendingLoot.available,
        wait: () => sleep(ACTION_READY_POLL_MS),
        now: runtimeNowMs,
        deadline: runtimeNowMs() + ACTION_READY_TIMEOUT_MS,
        isActive: () => isPlayerViewCurrent(view, playerAddress),
        onReadError: (recoveryError) => {
          console.debug("Pending loot recovery still waiting:", recoveryError);
        },
      });
      if (!isPlayerViewCurrent(view, playerAddress)) return;
      if (settled) {
        setPlayer(settled);
        setActionReady(true);
        setCanonicalSyncing(false);
        setWalletMessage("");
        setActionFeedback(
          functionName === "collectLoot"
            ? "Loot collected."
            : "Loot left behind."
        );
        return;
      }

      console.error("Pending loot action failed:", error);
      setWalletMessage(
        "Loot confirmation is still pending. Actions remain paused; reload to restore the latest confirmed floor."
      );
    } finally {
      interactionLock.current = false;
      if (isPlayerViewCurrent(view, playerAddress)) {
        setActionProgressPhase("idle");
        setPendingAction(null);
      }
    }
  }

  /*
    ==========================================================
    RELIC TRANSACTION
    ==========================================================
  */

  async function runRelicTransaction(
    relicId: number,
    equip = true
  ) {
    if (
      !player ||
      !connectedAddress ||
      !player.relicOfferAvailable ||
      player.pendingLoot.available
    ) {
      return;
    }

    if (
      !actionReady ||
      canonicalSyncing ||
      player.pendingRequestId >
        BigInt(0)
    ) {
      return;
    }

    if (interactionLock.current || !actionReady || canonicalSyncing || player.pendingRequestId > BigInt(0)) return;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(
        player.supportsRelicCollection
          ? "claimRelic"
          : "chooseRelic"
      );

      if (
        !canPlay
      ) {
        setWalletMessage(
          "Connect RISE Wallet or MetaMask before continuing."
        );

        return;
      }

      const definition =
        getRelicDefinition(
          relicId
        );

      await sendDungeonActionCall(
        player.supportsRelicCollection
          ? "claimRelic"
          : "chooseRelic",
        true,
        player.supportsRelicCollection
          ? [equip]
          : [relicId]
      );

      const after =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      setPlayer(
        after
      );

      setActionReady(
        true
      );

      setCanonicalSyncing(
        false
      );

      audio.playOutcome("relic");
      setActionFeedback(`Relic choice confirmed · ${getRelicDefinition(after.equippedRelic).name} equipped · HP ${after.hp}/${after.maxHp}.`);
      addMessages([
        `✨ RELIC ACQUIRED: ${definition.name}${equip ? " and equipped" : ""}.`,
        `${definition.effect} ${definition.tradeoff}`.trim(),
      ]);
    } catch (
      error
    ) {
      console.error(
        "Relic selection failed:",
        error
      );

      setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
    } finally {
      interactionLock.current = false;
      setPendingAction(
        null
      );
    }
  }

  async function runEquipRelicTransaction(
    relicId: number
  ) {
    if (
      !player ||
      !connectedAddress ||
      !player.supportsRelicCollection ||
      !player.active ||
      player.monsterHp > 0 ||
      player.relicOfferAvailable ||
      player.equippedRelic === relicId
    ) {
      return;
    }

    if (interactionLock.current || !actionReady || canonicalSyncing || player.pendingRequestId > BigInt(0)) return;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(
        "equipOwnedRelic"
      );

      await sendDungeonActionCall(
        "equipOwnedRelic",
        true,
        [relicId]
      );

      const after =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      setPlayer(
        after
      );
      setActionReady(
        true
      );
      setCanonicalSyncing(
        false
      );

      const definition =
        getRelicDefinition(
          relicId
        );
      audio.playOutcome("relic");
      setActionFeedback(`Relic choice confirmed · ${getRelicDefinition(after.equippedRelic).name} equipped · HP ${after.hp}/${after.maxHp}.`);
      addMessages([
        relicId === 0
          ? "◆ Relic unequipped. The collection remains on payroll."
          : `◆ ${definition.name} is now the active relic.`,
      ]);
    } catch (
      error
    ) {
      console.error(
        "Relic equip failed:",
        error
      );
      setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
    } finally {
      interactionLock.current = false;
      setPendingAction(
        null
      );
    }
  }

  /*
    ==========================================================
    SUPPLY TRANSACTION
    ==========================================================
  */

  async function runSupplyTransaction(
    functionName:
      SupplyAction
  ) {
    if (
      !player ||
      !connectedAddress
    ) {
      return;
    }

    if (interactionLock.current || !actionReady || player.pendingRequestId > BigInt(0)) return;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(
        functionName
      );

      if (
        !canPlay
      ) {
        setWalletMessage(
          "Connect RISE Wallet or MetaMask before continuing."
        );

        return;
      }

      const before =
        player;

      const prices =
        getSupplyPrices(
          before.roomsCleared
        );

      await sendDungeonActionCall(
        functionName
      );

      const after =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      setPlayer(
        after
      );

      const messages:
        string[] = [];

      if (
        functionName ===
        "supplyBuyBandage"
      ) {
        const healed =
          Math.max(
            0,

            after.hp -
              before.hp
          );

        messages.push(
          `❤️ Kevin patches you up for ${healed} HP.`
        );

        messages.push(
          `🪙 ${prices.bandage} gold changes hands. Kevin refuses to provide a receipt.`
        );
      }

      if (
        functionName ===
        "supplyBuyPotion"
      ) {
        messages.push(
          `🧪 Kevin sells you a suspicious potion. Inventory ${after.potions}/${MAX_POTIONS}.`
        );

        messages.push(
          `🪙 ${prices.potion} gold spent.`
        );

        messages.push(
          `📦 Kevin has ${Math.max(
            0,

            SUPPLY_POTION_STOCK -
              after
                .supplyPotionPurchases
          )}/${SUPPLY_POTION_STOCK} potions left.`
        );
      }

      setActionFeedback(messages.join(" "));
      audio.playOutcome("loot");
      addMessages(
        messages
      );
    } catch (
      error
    ) {
      console.error(
        error
      );

      setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
    } finally {
      interactionLock.current = false;
      setPendingAction(
        null
      );
    }
  }

  /*
    ==========================================================
    CAMP TRANSACTION
    ==========================================================
  */

  async function runCampTransaction(
    functionName:
      CampAction
  ) {
    if (
      !player ||
      !connectedAddress
    ) {
      return;
    }

    if (interactionLock.current || !actionReady || player.pendingRequestId > BigInt(0)) return;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(
        functionName
      );

      if (
        !canPlay
      ) {
        setWalletMessage(
          "Connect RISE Wallet or MetaMask before continuing."
        );

        return;
      }

      const before =
        player;

      const bossRoom =
        before.roomsCleared +
        1;

      const prices =
        getCampPrices(
          bossRoom
        );

      await sendDungeonActionCall(
        functionName
      );

      const after =
        await fetchPlayerState(
          connectedAddress,
          "canonical"
        );

      setPlayer(
        after
      );

      const messages:
        string[] = [];

      if (
        functionName ===
        "campRest"
      ) {
        const healed =
          Math.max(
            0,

            after.hp -
              before.hp
          );

        messages.push(
          `❤️ Kevin provides accommodations of questionable hygiene. +${healed} HP.`
        );

        messages.push(
          `🪙 ${prices.rest} gold spent.`
        );
      }

      if (
        functionName ===
        "campBuyPotion"
      ) {
        messages.push(
          `🧪 Potion purchased from Kevin. Inventory ${after.potions}/${MAX_POTIONS}.`
        );

        messages.push(
          `🪙 ${prices.potion} gold spent.`
        );
      }

      if (
        functionName ===
        "campBuyWeapon"
      ) {
        messages.push(
          `⚔️ Weapon upgraded to Level ${after.weaponLevel}.`
        );

        messages.push(
          `⚔️ Weapon now provides +${after.weaponLevel * 2} DAMAGE.`
        );

        messages.push(
          `🪙 ${prices.weapon} gold spent. Kevin insists it was a bargain.`
        );
      }

      if (
        functionName ===
        "campBuyArmor"
      ) {
        messages.push(
          `🛡️ Armor upgraded to Level ${after.armorLevel}.`
        );

        messages.push(
          `🛡️ Armor absorbs up to ${after.armorLevel} DAMAGE per hit, with a maximum ${MAX_ARMOR_REDUCTION_PERCENT}% reduction.`
        );

        messages.push(
          `🪙 ${prices.armor} gold spent.`
        );
      }

      setActionFeedback(messages.join(" "));
      audio.playOutcome("loot");
      addMessages(
        messages
      );
    } catch (
      error
    ) {
      console.error(
        error
      );

      setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
    } finally {
      interactionLock.current = false;
      setPendingAction(
        null
      );
    }
  }

  /*
    ==========================================================
    GAME TRANSACTION
    ==========================================================
  */

  async function runGameTransaction(
    functionName:
      GameAction
  ) {
    // Reject duplicate clicks before they can replace the in-flight cue identity.
    if (interactionLock.current) return;
    if (
      !player ||
      !connectedAddress
    ) {
      return;
    }

    const presentationPhase =
      onchainPresentationPhase(
        onchainPresentation,
        presentationScope,
        player
      );
    const combatPresentationAction =
      player.monsterHp > 0 &&
      (
        functionName === "attack" ||
        functionName === "stormAttack" ||
        functionName === "usePotion"
      );

    if (
      combatPresentationAction &&
      !canUseOnchainPresentationAction(
        onchainPresentation,
        presentationScope,
        player,
        busy,
        "combat"
      )
    ) {
      if (presentationPhase === "explore") {
        setActionFeedback("Approach the monster before choosing a combat action.");
      } else {
        setWalletMessage(
          `Previous action is still finalizing on ${ACTIVE_ECOSYSTEM_NAME}. Please wait until the action buttons unlock.`
        );
      }
      return;
    }

    if (
      !actionReady ||
      player.pendingRequestId >
        BigInt(0)
    ) {
      setWalletMessage(
        `Previous action is still finalizing on ${ACTIVE_ECOSYSTEM_NAME}. Please wait until the action buttons unlock.`
      );

      return;
    }

    const actionStartedAt =
      runtimeNowMs();

    actionTimingRef.current = {
      name: functionName,
      mode:
        isRiseWallet
          ? "RISE Instant Play"
          : somniaSessionMode &&
              hasSomniaSession
            ? "Somnia Popup-free Play"
            : ACTIVE_ECOSYSTEM_NAME === "Somnia"
              ? "Somnia Verified Run"
              : "MetaMask Standard Play",
      expectedRequestKind:
        RequestKind.None,
      startedAt:
        actionStartedAt,
      lastStageAt:
        actionStartedAt,
      smartAccount:
        null,
      submissionConfirmedAt:
        null,
      vrfEventReceivedAt:
        null,
      vrfSource:
        null,
      stateReadStartedAt:
        null,
      stateReadCompletedAt:
        null,
      sampleCompleted:
        false,
    };

    timingLog(
      "button handler start"
    );

    const playerAddress = connectedAddress;
    const actionView = walletViewRef.current.capture();
    let submissionObserved = false;
    interactionLock.current = true;
    setWalletMessage("");
    audio.playAction("click");

    try {
      setPendingAction(
        functionName
      );

      if (
        !canPlay
      ) {
        setWalletMessage(
          supportsInstantPlay()
            ? "Connect RISE Wallet or MetaMask before continuing."
            : "Connect MetaMask before continuing."
        );

        return;
      }

      setLootFlash(
        false
      );

      const before =
        player;

      let expectedRequestKind =
        RequestKind.None;

      if (
        functionName ===
          "startGame" ||
        functionName ===
          "enterNextRoom"
      ) {
        expectedRequestKind =
          RequestKind.Monster;
      }

      if (
        functionName ===
        "attack"
      ) {
        expectedRequestKind =
          RequestKind.Attack;
      }

      if (
        functionName ===
        "stormAttack"
      ) {
        expectedRequestKind =
          RequestKind.Storm;
      }

      if (
        functionName ===
          "usePotion" &&
        before.monsterHp >
          0
      ) {
        expectedRequestKind =
          RequestKind.Potion;
      }

      let vrfDisplayStartedAt =
        0;

      const roomNumber =
        before.roomsCleared +
        1;

      const beforeMonster =
        getMonsterPersona(
          before.monsterType,
          roomNumber
        );

      if (
        expectedRequestKind !==
        RequestKind.None
      ) {
        if (
          actionTimingRef.current
        ) {
          actionTimingRef.current.expectedRequestKind =
            expectedRequestKind;
        }

        setActionReady(
          false
        );

        vrfDisplayStartedAt =
          runtimeNowMs();

        setVrfDelayed(
          false
        );

        setVrfRetryAvailable(
          false
        );

        setRollingKind(
          expectedRequestKind
        );

        setActionProgressPhase(
          "preparing"
        );
      }

      const sessionResult =
        await sendDungeonActionCall(
          functionName,
          expectedRequestKind ===
            RequestKind.None,
          [],
          () => {
            submissionObserved = true;
          }
        );

      if (
        actionTimingRef.current
      ) {
        actionTimingRef.current.submissionConfirmedAt =
          runtimeNowMs();
      }

      timingLog(
        expectedRequestKind ===
          RequestKind.None
          ? "transaction flow completed"
          : "transaction confirmed; VRF wait active"
      );

      if (
        expectedRequestKind !==
        RequestKind.None
      ) {
        setActionProgressPhase(
          "vrf"
        );
      }

      let resolved:
        PlayerState | null =
          null;

      if (
        expectedRequestKind !==
        RequestKind.None
      ) {
        const requestId =
          extractRandomnessRequestIdFromLogs(
            sessionResult.logs,
            connectedAddress,
            expectedRequestKind
          );

        if (
          requestId ===
          null
        ) {
          /*
            Expected on the session fast path: receipt polling is not on
            the critical path, so completion is matched by player + kind
            + action start time instead of by receipt-derived request ID.
          */
          timingLog(
            "waitForFastVRF start (event match mode)"
          );

          resolved =
            await waitForFastVRF(
              BigInt(0),
              connectedAddress,
              vrfDisplayStartedAt,
              expectedRequestKind,
              vrfDisplayStartedAt,
              before,
              sessionResult.bundleId,
              actionView
            );
        } else {
          resolved =
            await waitForFastVRF(
              requestId,
              connectedAddress,
              vrfDisplayStartedAt,
              expectedRequestKind,
              vrfDisplayStartedAt,
              before,
              sessionResult.bundleId,
              actionView
            );
        }

        setVrfDelayed(
          false
        );

        setVrfRetryAvailable(
          false
        );

        setRollingKind(
          RequestKind.None
        );

        if (
          !resolved
        ) {
          return;
        }
      } else {
        resolved =
          await fetchPlayerState(
            connectedAddress,
            "canonical"
          );

        presentResolvedScene(
          before,
          resolved
        );

        setPlayer(
          resolved
        );

        setActionReady(
          true
        );

        setCanonicalSyncing(
          false
        );
      }

      // Only confirmed contract snapshots may produce result feedback.
      if (functionName === "attack" || functionName === "stormAttack" || functionName === "usePotion") {
        const result = functionName === "usePotion"
          ? `Potion: ${formatSigned(resolved.hp - before.hp)} net HP · ${resolved.lastMonsterDamage} damage taken.`
          : `${functionName === "stormAttack" ? "Storm" : "Attack"}: ${resolved.lastPlayerDamage} damage${resolved.lastCritical ? " · CRITICAL" : ""} · ${resolved.lastMonsterDamage} taken.`;
        const cleared = resolved.roomsCleared > before.roomsCleared;
        setActionFeedback(`${result} HP ${resolved.hp}/${resolved.maxHp}.${cleared ? ` ${before.monsterType === 3 ? "Management defeated!" : "Room cleared!"} ${resolved.supportsPendingLoot ? "Loot dropped." : "Loot confirmed."}` : ""}`);
        audio.setBossBattle(Boolean(resolved.active && resolved.monsterType === 3 && resolved.monsterHp > 0));
      } else {
        setActionFeedback(`Room ${resolved.roomsCleared + 1} · ${resolved.campOpen ? "Prepare at Kevin's camp." : resolved.supplyOpen ? "Supplies available from Kevin." : "Encounter confirmed. Choose your next move."}`);
        if (resolved.monsterHp > 0) audio.playCharacter(getMonsterPersona(resolved.monsterType, resolved.roomsCleared + 1).name);
      }

      const messages:
        string[] = [];

      if (
        functionName ===
        "startGame"
      ) {
        const monster =
          getMonsterPersona(
            resolved
              .monsterType,
            1
          );

        messages.push(
          "🏰 A new journey begins."
        );

        messages.push(
          `🧪 Starting supplies: ${STARTING_POTIONS} potions.`
        );

        messages.push(
          "🎲 Fast VRF selected your first encounter."
        );

        messages.push(
          `👁️ ${monster.name}: ${randomChoice(
            monster.encounters
          )}`
        );

        setCombatLog(
          [
            ...messages,
          ].reverse()
        );

        return;
      }

      if (
        functionName ===
        "enterNextRoom"
      ) {
        const nextRoom =
          resolved
            .roomsCleared +
          1;

        const monster =
          getMonsterPersona(
            resolved
              .monsterType,
            nextRoom
          );

        messages.push(
          `🚪 You enter Room ${nextRoom}.`
        );

        if (
          resolved
            .monsterType ===
          3
        ) {
          messages.push(
            `👑 ${monster.name} · ${monster.rank ?? "Management"}`
          );

          messages.push(
            getBossDialogue(
              nextRoom
            )
          );
        } else {
          messages.push(
            "🎲 VRF selects the encounter."
          );

          messages.push(
            `👁️ ${monster.name}: ${randomChoice(
              monster.encounters
            )}`
          );
        }

        addMessages(
          messages
        );

        return;
      }

      if (
        functionName ===
        "attack"
      ) {
        const defeated =
          before.monsterHp >
            0 &&
          resolved.monsterHp ===
            0 &&
          resolved.roomsCleared ===
            before.roomsCleared +
              1;

        if (
          resolved.lastCritical
        ) {
          messages.push(
            `💥 ${randomChoice(
              criticalLines
            )} ${resolved.lastPlayerDamage} DAMAGE.`
          );
        } else {
          messages.push(
            `⚔️ You hit ${beforeMonster.name} for ${resolved.lastPlayerDamage} DAMAGE.`
          );
        }

        if (
          defeated
        ) {
          messages.push(
            `☠️ ${randomChoice(
              beforeMonster.killLines
            )}`
          );

          const reward =
            scaledGoldReward(
              before.monsterType,
              roomNumber
            );

          messages.push(
            resolved.supportsPendingLoot
              ? `🪙 ${reward} base gold dropped.`
              : `🪙 Base reward: ${reward} gold.`
          );

          const lootMessage =
            getLootMessage(
              resolved
            );

          if (
            lootMessage
          ) {
            messages.push(
              lootMessage
            );

            flashLoot();
          }

          if (
            before.monsterType ===
            3
          ) {
            messages.push(
              "👑 MANAGEMENT DEFEATED."
            );
          }

          if (
            resolved.supplyOpen
          ) {
            messages.push(
              "🧰 QUARTERMASTER KEVIN HAS APPEARED."
            );
          }

          if (
            resolved.campOpen
          ) {
            messages.push(
              "⛺ BOSS CAMP UNLOCKED."
            );

            messages.push(
              `👑 Management awaits in Room ${resolved.roomsCleared + 1}.`
            );
          }
        } else {
          if (
            resolved
              .lastMonsterDamage >
            0
          ) {
            messages.push(
              `💔 ${beforeMonster.name} hits you for ${resolved.lastMonsterDamage} DAMAGE. ${randomChoice(
                beforeMonster.hitLines
              )}`
            );
          }
        }

        if (
          !resolved.active
        ) {
          messages.push(
            randomChoice(
              normalDeathLines
            )
          );
        }

        addMessages(
          messages
        );

        return;
      }

      if (
        functionName ===
        "stormAttack"
      ) {
        const defeated =
          before.monsterHp >
            0 &&
          resolved.monsterHp ===
            0 &&
          resolved.roomsCleared ===
            before.roomsCleared +
              1;

        const stormMax =
          before.attackMin +
          before.attackMax;

        if (
          defeated
        ) {
          messages.push(
            `⚡ Storm Attack deals ${resolved.lastPlayerDamage} DAMAGE and finishes ${beforeMonster.name}.`
          );

          messages.push(
            `☠️ ${randomChoice(
              beforeMonster.killLines
            )}`
          );

          const reward =
            scaledGoldReward(
              before.monsterType,
              roomNumber
            );

          messages.push(
            resolved.supportsPendingLoot
              ? `🪙 ${reward} base gold dropped.`
              : `🪙 Base reward: ${reward} gold.`
          );

          const lootMessage =
            getLootMessage(
              resolved
            );

          if (
            lootMessage
          ) {
            messages.push(
              lootMessage
            );

            flashLoot();
          }

          if (
            before.monsterType ===
            3
          ) {
            messages.push(
              "👑 MANAGEMENT DEFEATED."
            );
          }

          if (
            resolved.supplyOpen
          ) {
            messages.push(
              "🧰 QUARTERMASTER KEVIN HAS APPEARED."
            );
          }

          if (
            resolved.campOpen
          ) {
            messages.push(
              "⛺ BOSS CAMP UNLOCKED."
            );
          }
        } else {
          messages.push(
            getStormMessage(
              resolved
                .lastPlayerDamage,
              stormMax
            )
          );

          if (
            resolved
              .lastMonsterDamage >
            0
          ) {
            messages.push(
              `💔 ${beforeMonster.name} retaliates for ${resolved.lastMonsterDamage} DAMAGE. ${randomChoice(
                beforeMonster.hitLines
              )}`
            );
          }
        }

        if (
          !resolved.active
        ) {
          messages.push(
            randomChoice(
              stormDeathLines
            )
          );
        }

        addMessages(
          messages
        );

        return;
      }

      if (
        functionName ===
        "usePotion"
      ) {
        const netHealing =
          resolved.hp -
          before.hp;

        if (
          before.monsterHp >
          0
        ) {
          messages.push(
            `🧪 Potion used. Net HP change: ${formatSigned(
              netHealing
            )}.`
          );

          messages.push(
            `💔 ${beforeMonster.name} retaliates for ${resolved.lastMonsterDamage} DAMAGE.`
          );

          const limit =
            before.monsterType ===
              3
              ? BOSS_COMBAT_POTION_LIMIT
              : NORMAL_COMBAT_POTION_LIMIT;

          messages.push(
            `🧪 Combat potion use: ${resolved.combatPotionUses}/${limit}.`
          );
        } else {
          messages.push(
            `🧪 Potion used between rooms. ${formatSigned(
              netHealing
            )} HP.`
          );
        }

        if (
          !resolved.active
        ) {
          messages.push(
            randomChoice(
              normalDeathLines
            )
          );
        }

        addMessages(
          messages
        );
      }
    } catch (
      error
    ) {
      if (!isPlayerViewCurrent(actionView, playerAddress)) return;

      const applySubmittedFallback = async (fallback: PlayerState) => {
        const changed = playerStateChanged(player, fallback);
        if (!canonicalStateShowsSubmittedAction(
          fallback.pendingRequestId,
          changed
        )) {
          return false;
        }

        console.warn(
          "Action landed despite an interrupted confirmation:",
          error
        );
        setWalletMessage(
          "The action reached the game. Refreshing the latest safe state."
        );
        if (changed) {
          presentResolvedScene(player, fallback);
        }
        setPlayer(fallback);

        if (fallback.pendingRequestId > BigInt(0)) {
          setActionReady(false);
          setCanonicalSyncing(false);
          setRollingKind(fallback.pendingRequestKind);
          await waitForFastVRF(
            fallback.pendingRequestId,
            playerAddress,
            actionStartedAt,
            fallback.pendingRequestKind,
            0,
            player,
            null,
            actionView
          );
        } else {
          setActionReady(true);
          setCanonicalSyncing(false);
          setWalletMessage("");
        }
        return true;
      };

      const recoverAmbiguousSubmission = async () => {
        setActionReady(false);
        setCanonicalSyncing(true);
        setWalletMessage(
          "Confirmation was interrupted. Actions stay paused while the latest game state is checked."
        );
        const recovered = await pollForCanonicalRecovery({
          readCanonical: () => fetchPlayerState(playerAddress, "canonical"),
          isRecovered: (state) => canonicalStateShowsSubmittedAction(
            state.pendingRequestId,
            playerStateChanged(player, state)
          ),
          wait: () => sleep(ACTION_READY_POLL_MS),
          now: runtimeNowMs,
          deadline: runtimeNowMs() + ACTION_READY_TIMEOUT_MS,
          isActive: () => isPlayerViewCurrent(actionView, playerAddress),
          onReadError: (recoveryError) => {
            console.debug(
              "Ambiguous action recovery still waiting:",
              recoveryError
            );
          },
        });
        if (!isPlayerViewCurrent(actionView, playerAddress)) return;
        if (recovered && await applySubmittedFallback(recovered)) return;
        setWalletMessage(
          "Confirmation is still pending. Actions remain paused; reload to restore the latest confirmed game state."
        );
      };

      try {
        const fallback = await fetchPlayerState(
          playerAddress,
          "canonical"
        );
        if (!isPlayerViewCurrent(actionView, playerAddress)) return;

        if (await applySubmittedFallback(fallback)) return;

        if (!submissionObserved && isExplicitWalletRejection(error)) {
          setActionReady(true);
          setCanonicalSyncing(false);
          console.error(error);
          setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
          return;
        }

        await recoverAmbiguousSubmission();
      } catch (fallbackError) {
        if (!isPlayerViewCurrent(actionView, playerAddress)) return;
        console.warn(
          "Canonical recovery read not ready:",
          fallbackError
        );
        if (!submissionObserved && isExplicitWalletRejection(error)) {
          setActionReady(true);
          setCanonicalSyncing(false);
          setWalletMessage(transactionFailureMessage(error, ACTIVE_NETWORK_LABEL));
          return;
        }

        await recoverAmbiguousSubmission();
      }
    } finally {
      interactionLock.current = false;
      if (isPlayerViewCurrent(actionView, playerAddress)) {
        setRollingKind(RequestKind.None);
        setActionProgressPhase("idle");
        setPendingAction(null);
      }
    }
  }

  /*
    ==========================================================
    MOUNT
    ==========================================================
  */

  useEffect(() => {
    if (
      !isConnected ||
      !wagmiAddress
    ) {
      clearWalletView();
      connectedAddressRef.current = null;
      setConnectedAddress(
        null
      );

      setPlayer(
        null
      );

      setSomniaSessionHandle(
        null
      );

      setSomniaSessionModeEnabled(
        false
      );

      setLoading(
        false
      );

      return;
    }

    const supportedConnector =
      connector &&
      (
        isRiseWalletConnector(
          connector
        ) ||
        isMetaMaskConnector(
          connector
        )
      );

    if (
      !supportedConnector
    ) {
      clearWalletView();
      connectedAddressRef.current = null;
      setConnectedAddress(
        null
      );

      setPlayer(
        null
      );

      setLoading(
        false
      );

      setWalletMessage(
        supportsInstantPlay()
          ? "Unsupported wallet connection. Connect RISE Wallet or MetaMask."
          : "Unsupported wallet connection. Connect MetaMask."
      );

      return;
    }

    const address =
      getAddress(
        wagmiAddress
      );

    if (faucetEntryIntentRef.current) {
      clearWalletView();
      connectedAddressRef.current = null;
      setConnectedAddress(null);
      setPlayer(null);
      setSomniaSessionHandle(null);
      setLoading(false);
      return;
    }

    const shouldRestoreSomniaSession =
      isMetaMaskConnector(
        connector
      ) &&
      supportsThirdwebSessionKeys() &&
      (
        somniaModeIntentRef.current ?? wantsSomniaSessionMode(address)
      );

    if (
      shouldRestoreSomniaSession
    ) {
      setConnectedAddress(
        address
      );

      setPlayer(
        null
      );

      setLoading(
        true
      );

      void restoreSomniaInstantPlay(
        address
      );

      return;
    }

    selectWalletView(address, "standard");
    connectedAddressRef.current = address;
    setConnectedAddress(
      address
    );

    setSomniaSessionModeEnabled(
      false
    );

    setSomniaSessionHandle(
      null
    );

    if (
      connector.id ===
        RISE_WALLET_CONNECTOR_ID
    ) {
      loadStoredSession(
        address
      );

      void permissionsQuery
        .refetch();
    } else {
      setSessionPrivateKey(
        null
      );

      setSessionPublicKey(
        null
      );

      setSessionAuthorized(
        false
      );
    }

    setLoading(
      true
    );

    void loadPlayer(
      address
    );
  }, [
    isConnected,
    wagmiAddress,
    connector,
  ]);

  useLayoutEffect(() => {
    if (
      (
        onchainPresentation.scope === presentationScope &&
        onchainPresentation.loot !== null
      ) ||
      !player?.supportsRelicCollection ||
      player.pendingLoot.available ||
      !player.relicOfferAvailable
    ) {
      return;
    }

    bossRewardRef.current?.focus({ preventScroll: true });
    bossRewardRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [
    player?.relicOfferAvailable,
    player?.relicOfferId,
    player?.supportsRelicCollection,
    player?.pendingLoot.available,
    onchainPresentation,
    presentationScope,
  ]);

  /*
    ==========================================================
    LOADING
    ==========================================================
  */

  const needsInstantPlayApproval =
    shouldRequestInstantPlayApproval({
      isConnected,
      connectedAddress,
      isRiseWallet,
      hasSession,
      isMetaMask,
      somniaSessionMode,
      hasSomniaSession,
    });

  if (
    loading && !faucetEntryOpen
  ) {
    return (
      <main className="delveworn-onchain-mode min-h-screen bg-[#090909] text-white flex items-center justify-center">
        <div className="max-w-md px-6 text-center"><GameLogo /><p role="status" className="mt-6">Connecting to {ACTIVE_NETWORK_LABEL}…</p><p className="mt-3 text-sm text-zinc-400">Check your wallet for a request. You can return home while the connection loads.</p></div>
      </main>
    );
  }

  if (
    faucetEntryOpen ||
    ((!connectedAddress || !player) && !needsInstantPlayApproval)
  ) {
    return (
      <main className="practice-shell delveworn-onchain-mode min-h-screen bg-[#090909] px-4 py-6 text-white lg:px-8 lg:py-8">
        <div className="practice-column mx-auto w-full max-w-md lg:max-w-6xl">
          <GameHeader
            mode="onchain"
            eyebrow={`LIVE ON ${ACTIVE_NETWORK_LABEL.toUpperCase()}`}
            subtitle={ACTIVE_ECOSYSTEM_NAME === "Somnia" ? "Verified Run" : "Enter the dungeon"}
            meta={`VERIFIABLE VRF · WALLET-SIGNED ACTIONS · CHAIN ID ${ACTIVE_CHAIN_ID}`}
          />
          <section className="practice-main-card relative mb-4 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
            <DungeonEntry
              mode="onchain"
              eyebrow={walletChoiceOpen
                ? "CHOOSE YOUR ENTRY"
                : ACTIVE_ECOSYSTEM_NAME === "Somnia"
                  ? "SOMNIA VERIFIED RUN"
                  : "FULLY ONCHAIN EXPEDITION"}
              description={walletChoiceOpen
                ? supportsInstantPlay()
                  ? activeInstantPlayProvider() === "rise-wallet"
                    ? "Choose Instant Play with RISE Wallet, or Standard Play with MetaMask."
                    : "Choose popup-free play through a temporary Somnia smart-account session, or confirm every action with MetaMask. Both options use the same fully onchain game and verifiable VRF."
                  : `Connect MetaMask for standard wallet-signed play on ${ACTIVE_NETWORK_LABEL}.`
                : ACTIVE_ECOSYSTEM_NAME === "Somnia"
                  ? "Play with contract-backed state and verifiable randomness. Each move waits for confirmation. Practice is available from the menu for instant local play."
                  : "Enter the live testnet game. Actions, randomness, progress and rewards are verifiable onchain."}
              proofFooter={
                <a href={DUNGEON_EXPLORER_URL} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2 transition hover:text-white">
                  VIEW CONTRACT · {DUNGEON_ADDRESS.slice(0, 6)}…{DUNGEON_ADDRESS.slice(-4)} ↗
                </a>
              }
            >
              {walletChoiceOpen ? (
                <div className="mt-6 w-full">
                  {supportsInstantPlay() && (
                    <button
                      type="button"
                      disabled={walletControlsBusy}
                      onClick={() =>
                        connectWallet(
                          activeInstantPlayProvider() === "rise-wallet"
                            ? "rise"
                            : "somnia-session"
                        )
                      }
                      className="delveworn-primary-cta w-full rounded-xl py-4 text-lg font-black transition"
                    >
                      {activeInstantPlayProvider() === "rise-wallet"
                        ? "⚡ RISE WALLET · INSTANT PLAY"
                        : "🔑 METAMASK · POPUP-FREE PLAY"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => connectWallet("metamask")}
                    disabled={walletControlsBusy}
                    className={`${supportsInstantPlay() ? "mt-3 " : ""}w-full rounded-xl border border-zinc-700 bg-zinc-800 py-4 text-lg font-black text-white transition hover:bg-zinc-700`}
                  >
                    {ACTIVE_ECOSYSTEM_NAME === "Somnia"
                      ? "🦊 METAMASK · CONFIRM EACH ACTION"
                      : "🦊 METAMASK · STANDARD PLAY"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletChoiceOpen(false)}
                    className="mt-4 text-[10px] text-zinc-500 underline transition hover:text-zinc-300"
                  >
                    back to entrance
                  </button>
                  <p className="mt-3 text-[10px] text-zinc-600">
                    {supportsInstantPlay()
                      ? activeInstantPlayProvider() === "rise-wallet"
                        ? "MetaMask confirms each action. RISE Wallet enables popup-free play after one session approval."
                        : "Popup-free play removes repeated wallet approvals, not the time needed for bundling, block inclusion and verified randomness."
                      : "MetaMask confirms each onchain action."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-6 grid w-full grid-cols-2 gap-3">
                    <SmallStat label="STARTING POTIONS" value={`🧪 ${STARTING_POTIONS}`} />
                    <SmallStat label="MERCHANT" value="🧰 Every 5 rooms" />
                    <SmallStat label="BOSS" value="👑 Every 10 rooms" />
                    <SmallStat label="PROGRESS" value="⛓️ Fully onchain" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalletChoiceOpen(true)}
                    disabled={walletControlsBusy}
                    className="delveworn-primary-cta mt-7 w-full rounded-xl py-4 text-lg font-black transition"
                  >
                    {isConnected ? "⚔️ CHOOSE HOW TO PLAY" : "⚔️ CONNECT WALLET TO ENTER"}
                  </button>
                  <p className="mt-4 text-[10px] text-zinc-600">{isConnected
                    ? "Wallet connected. You can claim test STT below, then choose how to play."
                    : "Wallet connection happens after you enter."}</p>
                </>
              )}
              <OnchainFaucet
                address={isConnected && isMetaMask ? wagmiAddress : null}
                onConnect={() => void connectWallet("metamask", "faucet")}
                busy={walletControlsBusy}
              />
              {walletMessage && <p role="status" className="mt-4 text-sm text-red-400">{walletMessage}</p>}
            </DungeonEntry>
          </section>
        </div>
      </main>
    );
  }

  if (
    needsInstantPlayApproval &&
    connectedAddress
  ) {
    return (
      <main className="delveworn-onchain-mode min-h-screen bg-[#090909] text-white px-4 py-10">

        <div className="w-full max-w-md mx-auto text-center">

          <p className="text-xs tracking-[0.35em] text-orange-400 mb-2">
            LIVE ON {ACTIVE_NETWORK_LABEL.toUpperCase()}
          </p>

          <h1 className="text-4xl font-black tracking-tight">
            <GameLogo />
          </h1>

          <p className="text-zinc-400 mt-2">
            Enable popup-free gameplay
          </p>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-7 mt-8">

            <div className="text-6xl">
              🔑
            </div>

            <h2 className="text-2xl font-black mt-4">
              {supportsThirdwebSessionKeys()
                ? "Popup-free Play"
                : "Instant Play"}
            </h2>

            <p className="text-sm text-zinc-400 mt-3">
              {supportsThirdwebSessionKeys()
                ? "Approve one temporary ERC-4337 session with MetaMask. After that, Delveworn actions are sent through the restricted session key without repeated wallet popups. The smart account starts as a separate onchain player."
                : "Approve one temporary session key. After that, Attack, Storm, Potions, shops, room changes and VRF recovery are signed locally without wallet popups."}
            </p>

            <div className="bg-black/40 border border-zinc-800 rounded-xl p-4 mt-5 text-left">

              <p className="text-xs text-zinc-500">
                PERMISSIONS
              </p>

              <p className="text-sm mt-2">
                ✓ Delveworn contract only
              </p>

              <p className="text-sm mt-2">
                {supportsThirdwebSessionKeys()
                  ? "✓ Zero-value contract calls only"
                  : "✓ Gameplay + VRF recovery only"}
              </p>

              <p className="text-sm mt-2">
                ✓ No token transfers
              </p>

              <p className="text-sm mt-2">
                ✓ Expires after 8 hours
              </p>

            </div>

            <button
              onClick={
                createSession
              }

              disabled={supportsThirdwebSessionKeys()
                ? walletControlsBusy
                : grantPermissions.isPending || walletTransitionPending}

              className="w-full bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-black font-black text-lg py-4 rounded-xl transition mt-6"
            >
              {grantPermissions.isPending || somniaSessionCreating
                ? "CREATING SESSION..."
                : supportsThirdwebSessionKeys()
                  ? "🔑 ENABLE POPUP-FREE PLAY"
                  : "🔑 ENABLE INSTANT PLAY"}
            </button>

            {supportsThirdwebSessionKeys() && (
              <button
                type="button"
                onClick={() => connectWallet("metamask")}
                disabled={walletControlsBusy}
                className="mt-3 min-h-11 w-full rounded-xl border border-zinc-600 px-4 py-3 text-sm font-bold text-zinc-200 disabled:opacity-50"
              >
                CONTINUE WITH STANDARD METAMASK
              </button>
            )}

            {walletMessage && (
              <>
                <p className="text-sm text-red-400 mt-4">
                  {walletMessage}
                </p>

                <button
                  onClick={
                    resetWalletConnection
                  }
                  disabled={walletControlsBusy}
                  className="w-full mt-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold py-3 rounded-xl transition"
                >
                  RESET WALLET CONNECTION
                </button>
              </>
            )}

            <p className="text-[10px] text-zinc-600 mt-5">
              {connectedNetworkLabel(connectedAddress)}
            </p>

          </div>

        </div>

      </main>
    );
  }

  if (
    !connectedAddress ||
    !player
  ) {
    return (
      <main className="delveworn-onchain-mode min-h-screen bg-[#090909] text-white flex items-center justify-center">
        <div className="max-w-md px-6 text-center">
          <GameLogo />
          <p role="status" className="mt-6">The wallet connection needs a refresh.</p>
          <p className="mt-3 text-sm text-zinc-400">Return to the entrance, then choose your wallet mode again.</p>
          <button
            type="button"
            onClick={resetWalletConnection}
            disabled={walletControlsBusy}
            className="mt-6 min-h-11 rounded-xl border border-zinc-600 bg-zinc-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            RETURN TO ENTRANCE
          </button>
        </div>
      </main>
    );
  }

  /*
    ==========================================================
    DERIVED STATE
    ==========================================================
  */

  const offeredRelics =
    getOfferedRelics(
      player.relicOfferRarity
    );

  const awardedRelic =
    getRelicDefinition(
      player.relicOfferId
    );

  const awardedRelicCount =
    player.relicCounts[
      player.relicOfferId
    ] ??
    0;

  const totalRelicDrops =
    player.relicCounts.reduce(
      (total, count) =>
        total +
        count,
      0
    );

  const equippedRelic =
    getRelicDefinition(
      player.equippedRelic
    );

  const relicEquipPreview =
    describeRelicEquipImpact({
      currentMaxHp:
        player.maxHp,
      baseMaxHp:
        player.baseMaxHp,
      relicId:
        awardedRelic.id,
    });

  const attackRelicSummary =
    combatRelicSummary(
      player.equippedRelic,
      player.criticalChance,
      false
    );

  const stormRelicSummary =
    combatRelicSummary(
      player.equippedRelic,
      player.criticalChance,
      true
    );

  const relicOfferRarityLabel =
    RELIC_RARITY_LABELS[
      player.relicOfferRarity
    ] ?? "Unknown";

  const currentRoom =
    player.roomsCleared +
    1;

  const monster =
    getMonsterPersona(
      player.monsterType,
      currentRoom
    );

  const currentLoot =
    lootTypes[
      player.lastLootType
    ] ??
    lootTypes[0];

  const stormMax =
    player.stormMax;

  const isBoss =
    player.monsterType ===
      3 &&
    player.monsterHp >
      0;

  const isBossRoom =
    currentRoom %
      10 ===
    0;

  const requestKind =
    rollingKind !==
    RequestKind.None
      ? rollingKind
      : player
          .pendingRequestKind;

  const randomnessPending =
    canonicalSyncing ||
    requestKind !==
      RequestKind.None ||
    player
      .pendingRequestId >
      BigInt(0);

  const busy =
    walletTransitionPending ||
    somniaSessionCreating ||
    pendingAction !==
      null ||
    randomnessPending ||
    !actionReady;

  const roomCleared =
    player.hasStarted &&
    player.active &&
    player.monsterHp ===
      0 &&
    !randomnessPending;

  const recoveryActive = roomCleared && !player.relicOfferAvailable;
  const endedActive = player.hasStarted && !player.active;

  const activeEncounterPresentation =
    onchainPresentation.scope === presentationScope &&
    onchainPresentation.encounter?.room === currentRoom
      ? onchainPresentation.encounter
      : null;

  const sceneRoom =
    player.monsterHp === 0
      ? Math.max(1, player.roomsCleared)
      : currentRoom;

  const sceneMonster =
    getMonsterPersona(
      player.monsterType,
      sceneRoom
    );

  const scenePhase: RoomView["phase"] =
    onchainPresentationPhase(
      onchainPresentation,
      presentationScope,
      player
    );

  const roomLoot =
    onchainRoomLoot(
      onchainPresentation,
      presentationScope,
      player
    );

  const roomLootActive =
    scenePhase === "loot";

  const safePotionPhase =
    scenePhase === "loot" ||
    scenePhase === "recovery";

  const safePotionDisabledReason =
    !canPlay
      ? "Connect a supported wallet to use a potion."
      : busy
        ? "Wait for the current onchain action to finish."
        : player.potions === 0
          ? "No potions available."
          : player.hp >= player.maxHp
            ? "HP is already full."
            : null;

  const sceneRoomTurns =
    activeEncounterPresentation?.roomTurns ??
    (
      player.lastPlayerDamage > 0 ||
      player.lastMonsterDamage > 0 ||
      player.lastCritical
        ? 1
        : 0
    );

  const bossRelicPending =
    player.relicOfferAvailable;
  const presentationPlayer = player;
  const presentationAddress = connectedAddress;

  function acknowledgeRoomLoot(skipped: boolean) {
    if (!canUseOnchainPresentationAction(
      onchainPresentation,
      presentationScope,
      presentationPlayer,
      busy,
      "acknowledge-loot"
    )) {
      return;
    }

    if (presentationPlayer.supportsPendingLoot) {
      if (!skipped) {
        void runPendingLootTransaction("collectLoot");
      }
      return;
    }

    audio.playAction("click");
    setOnchainPresentation((current) =>
      acknowledgeOnchainLoot(
        current,
        presentationScope,
        presentationPlayer.roomsCleared
      )
    );
    setActionFeedback(
      `${skipped ? "Pickup skipped" : "Loot acknowledged"}. Gold and rolled loot were already credited by the confirmed onchain result.${bossRelicPending ? " Choose what to do with the boss relic next." : ""}`
    );
  }

  function engageSceneMonster() {
    if (!canUseOnchainPresentationAction(
      onchainPresentation,
      presentationScope,
      presentationPlayer,
      busy,
      "approach"
    )) {
      return;
    }

    audio.playAction("click");
    setOnchainPresentation((current) =>
      engageOnchainEncounter(
        current,
        presentationScope,
        currentRoom
      )
    );
    setActionFeedback(`${sceneMonster.name} is in range. Choose your move.`);
  }

  function enterSceneDoor(leaveLoot = false) {
    const decision = onchainDoorDecision(
      onchainPresentation,
      presentationScope,
      presentationPlayer,
      busy,
      leaveLoot
    );

    if (decision === "acknowledge-relic") {
      acknowledgeRoomLoot(true);
      return;
    }
    if (decision === "discard-loot") {
      void runPendingLootTransaction("discardLoot");
      return;
    }
    if (decision === "enter-next-room") {
      void runGameTransaction("enterNextRoom");
    }
  }

  function useSafePotion() {
    if (
      !isPlayerViewCurrent(selectedWalletView, presentationAddress) ||
      interactionLock.current ||
      !canPlay ||
      !actionReady ||
      canonicalSyncing ||
      presentationPlayer.pendingRequestId > BigInt(0) ||
      presentationPlayer.potions === 0 ||
      presentationPlayer.hp >= presentationPlayer.maxHp ||
      !canUseOnchainPresentationAction(
        onchainPresentation,
        presentationScope,
        presentationPlayer,
        busy,
        "safe-potion"
      )
    ) {
      return;
    }

    void runGameTransaction("usePotion");
  }

  const inCombat =
    player.hasStarted &&
    player.active &&
    player.monsterHp >
      0;

  /*
    POTIONS
  */

  const potionInventoryFull =
    potionInventoryWithPendingLoot(
      player.potions,
      player.pendingLoot
    ) >=
    MAX_POTIONS;

  const combatPotionLimit =
    isBoss
      ? BOSS_COMBAT_POTION_LIMIT
      : NORMAL_COMBAT_POTION_LIMIT;

  const combatPotionLimitReached =
    inCombat &&
    player.combatPotionUses >=
      combatPotionLimit;

  const potionEstimate =
    getCombatPotionEstimate(
      player.hp,
      player.maxHp,
      player.monsterDamageMin,
      player.monsterDamageMax
    );

  /*
    SUPPLY
  */

  const supplyPrices =
    getSupplyPrices(
      player.roomsCleared
    );

  const supplyPotionsRemaining =
    Math.max(
      0,

      SUPPLY_POTION_STOCK -
        player
          .supplyPotionPurchases
    );

  /*
    CAMP
  */

  const bossRoom =
    player.campOpen
      ? player.roomsCleared +
        1
      : Math.ceil(
          currentRoom /
            10
        ) *
        10;

  const campPrices =
    getCampPrices(
      bossRoom
    );

  const campPotionsRemaining =
    Math.max(
      0,

      CAMP_POTION_STOCK -
        player
          .campPotionPurchases
    );

  /*
    EQUIPMENT
  */

  const weaponBonus =
    player.weaponLevel *
    2;

  const armorAbsorption =
    player.armorLevel;

  /*
    ==========================================================
    PAGE SUBTITLE
    ==========================================================
  */

  let subtitle =
    "Enter the dungeon";

  if (
    player.hasStarted &&
    !player.active
  ) {
    subtitle =
      "Your run has ended";

  } else if (
    player.campOpen
  ) {
    subtitle =
      `Camp before Room ${currentRoom}`;

  } else if (
    player.supplyOpen
  ) {
    subtitle =
      `Supply Stop · Room ${player.roomsCleared}`;

  } else if (
    roomCleared
  ) {
    subtitle =
      `Room ${player.roomsCleared} cleared`;

  } else if (
    isBoss
  ) {
    subtitle =
      `Room ${currentRoom} · BOSS`;

  } else if (
    player.hasStarted
  ) {
    subtitle =
      `Room ${currentRoom}`;
  }

  /*
    ==========================================================
    VRF OVERLAY COPY
    ==========================================================
  */

  let rollingIcon =
    "🎲";

  let rollingLabel =
    "FAST VRF";

  let rollingTitle =
    "ROLLING RANDOMNESS";

  let rollingText =
    "The dungeon is making questionable decisions...";

  let rollingIconClass =
    "combat-intent-random";

  if (
    requestKind ===
    RequestKind.Monster
  ) {
    rollingIcon =
      isBossRoom
        ? "👑"
        : "🚪";

    rollingIconClass =
      "combat-intent-enter";

    rollingTitle =
      isBossRoom
        ? "MANAGEMENT INCOMING"
        : "ROLLING ENCOUNTER";

    rollingText =
      isBossRoom
        ? "Your case has been escalated..."
        : "Selecting your next problem...";
  }

  if (
    requestKind ===
    RequestKind.Attack
  ) {
    rollingIcon =
      "⚔️";

    rollingIconClass =
      "combat-intent-attack";

    rollingTitle =
      "ROLLING ATTACK";

    rollingText =
      "Resolving DAMAGE, critical chance and retaliation...";
  }

  if (
    requestKind ===
    RequestKind.Storm
  ) {
    rollingIcon =
      "⚡";

    rollingIconClass =
      "combat-intent-storm";

    rollingTitle =
      "UNLEASHING STORM";

    rollingText =
      "This may have been an excellent or terrible idea...";
  }

  if (
    requestKind ===
    RequestKind.Potion
  ) {
    rollingIcon =
      "🧪";

    rollingIconClass =
      "combat-intent-potion";

    rollingTitle =
      "DRINKING SUSPICIOUS LIQUID";

    rollingText =
      "Healing is easy. Retaliation is less convenient.";
  }

  if (
    actionProgressPhase ===
    "preparing"
  ) {
    rollingLabel =
      "ACTION · 1 OF 5";

    rollingTitle =
      "PREPARING MOVE";

    rollingText =
      "Building the restricted session action and estimating its cost...";
  }

  if (
    actionProgressPhase ===
    "sponsoring"
  ) {
    rollingLabel =
      "ACTION · 2 OF 5";

    rollingTitle =
      "SPONSORING MOVE";

    rollingText =
      "Thirdweb is approving sponsored gas for this zero-value action...";
  }

  if (
    actionProgressPhase ===
    "submitting"
  ) {
    rollingLabel =
      "ACTION · 3 OF 5";

    rollingTitle =
      "SENDING ONCHAIN";

    rollingText =
      `The signed move is being sent to ${ACTIVE_ECOSYSTEM_NAME}...`;
  }

  if (
    actionProgressPhase ===
    "inclusion"
  ) {
    rollingLabel =
      "ACTION · 4 OF 5";

    rollingTitle =
      "WAITING FOR INCLUSION";

    rollingText =
      `The bundler accepted the move. Waiting for ${ACTIVE_ECOSYSTEM_NAME} to include it...`;
  }

  if (
    actionProgressPhase ===
    "vrf"
  ) {
    rollingLabel =
      "VRF · 5 OF 5";
  }

  const actionProgressOrder:
    ActionProgressPhase[] =
      hasSomniaSession
        ? [
            "preparing",
            "sponsoring",
            "submitting",
            "inclusion",
            "vrf",
          ]
        : [
            "preparing",
            "submitting",
            "inclusion",
            "vrf",
          ];

  const actionProgressIndex =
    actionProgressOrder.indexOf(
      actionProgressPhase
    );

  if (
    actionProgressIndex >=
    0
  ) {
    rollingLabel =
      `${actionProgressPhase === "vrf" ? "VRF" : "ACTION"} · ${actionProgressIndex + 1} OF ${actionProgressOrder.length}`;
  }

  if (
    canonicalSyncing
  ) {
    rollingIcon =
      "⛓️";

    rollingIconClass =
      "combat-intent-random";

    rollingTitle =
      "FINALIZING ACTION";

    rollingText =
      `Randomness is resolved. Waiting until ${ACTIVE_ECOSYSTEM_NAME} is ready for your next transaction...`;
  }

  if (
    vrfDelayed &&
    !canonicalSyncing
  ) {
    rollingIcon =
      "⏳";

    rollingIconClass =
      "combat-intent-random";

    rollingLabel =
      ACTIVE_NETWORK_LABEL.toUpperCase();

    rollingTitle =
      delayedRandomnessTitle();

    rollingText =
      delayedRandomnessText(
        vrfRetryAvailable
      );
  }

  const combatStatus = walletMessage || (busy
    ? actionProgressPhase === "preparing" || actionProgressPhase === "idle" && !randomnessPending
      ? "Check your wallet. Waiting for authorization; you may decline before sending."
      : actionProgressPhase === "sponsoring" ? "Preparing sponsored gas for your move…"
        : actionProgressPhase === "submitting" || actionProgressPhase === "inclusion" ? "Move sent. Waiting for inclusion onchain; keep this page open."
          : `${rollingTitle}. Waiting for the confirmed result; your last confirmed HP stays visible.`
    : actionFeedback);
  const combatActions = (
<CombatActionDock
            busy={busy}
            hp={player.hp}
            maxHp={player.maxHp}
            enemyHp={player.monsterHp}
            enemyMaxHp={player.monsterMaxHp}
            lastExchange={player.lastPlayerDamage || player.lastMonsterDamage || player.lastCritical ? { dealt: player.lastPlayerDamage, taken: player.lastMonsterDamage, critical: player.lastCritical } : undefined}
            retaliation={`${player.monsterDamageMin}–${player.monsterDamageMax}`}
            stormDamage={`0–${stormMax}`}
            attackDamage={`${player.attackMin}–${player.attackMax}`}
            criticalChance={player.criticalChance}
            potionLabel={`🧪 POTION · ${player.potions}/${MAX_POTIONS}`}
            potionDetail={<>Estimated net healing: {formatNetRange(potionEstimate.min, potionEstimate.max)}</>}
            potionUsage={<>{player.combatPotionUses}/{combatPotionLimit}<span className="block text-[9px] font-normal text-zinc-400">used</span></>}
            potionDisabled={busy || player.potions === 0 || player.hp >= player.maxHp || combatPotionLimitReached}
            potionLimitReached={combatPotionLimitReached}
            potionDisabledReason={player.potions === 0 ? "No potions left · restock with Kevin" : null}
            relicName={equippedRelic.name}
            stormRelicSummary={stormRelicSummary}
            attackRelicSummary={attackRelicSummary}
            onStorm={() => runGameTransaction("stormAttack")}
            onPotion={() => runGameTransaction("usePotion")}
            onAttack={() => runGameTransaction("attack")}
          />
  );

  const recoveryRelics = (
    <>
      {player.equippedRelic !== 0 && (
        <div className={`onchain-equipped-relic rounded-xl border px-4 py-3 ${equippedRelic.borderClass} ${equippedRelic.backgroundClass}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RelicArtwork imageSrc={equippedRelic.imageSrc} name={equippedRelic.name} className="h-14 w-14" />
              <div>
                <p className={`text-[10px] tracking-[0.24em] font-black ${equippedRelic.accentClass}`}>
                  {equippedRelic.rarity.toUpperCase()} RELIC
                </p>
                <p className="font-black mt-1">
                  {equippedRelic.name}
                </p>
              </div>
            </div>
            <div className="text-right text-[11px] text-zinc-400">
              <p>Max HP {player.maxHp}</p>
              <p>Crit {player.criticalChance}%</p>
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-800 bg-black/30 p-3">
              <p className="text-[9px] font-black tracking-[0.18em] text-emerald-400">EFFECT</p>
              <p className="mt-1 text-xs text-zinc-200">{equippedRelic.effect}</p>
            </div>
            <div className="rounded-lg border border-red-900/70 bg-red-950/30 p-3">
              <p className="text-[9px] font-black tracking-[0.18em] text-red-400">COST / TRADEOFF</p>
              <p className="mt-1 text-xs font-bold text-red-200">{equippedRelic.tradeoff}</p>
            </div>
          </div>
        </div>
      )}

      {player.hasStarted &&
        !player.relicOfferAvailable && (
          <RelicCollection
            idPrefix="onchain"
            ownedRelics={player.ownedRelics}
            relicCounts={player.relicCounts}
            equippedRelic={player.equippedRelic}
            canChangeRelic={
              player.supportsRelicCollection &&
              player.active &&
              player.monsterHp === 0 &&
              !busy
            }
            dataAvailable={player.supportsRelicCollection}
            lockedLabel={player.active ? "BETWEEN ROOMS" : "RUN ENDED"}
            onSelectRelic={runEquipRelicTransaction}
            className="mb-4"
          />
        )}
    </>
  );

  const recoveryEnterAction = (
    <button
      type="button"
      data-keyboard-default="true"
      onClick={() => runGameTransaction("enterNextRoom")}
      disabled={busy}
      className="w-full bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black font-black text-lg py-4 rounded-xl transition"
    >
      {isBossRoom ? `ENTER BOSS ROOM ${currentRoom}` : `ENTER ROOM ${currentRoom}`}
    </button>
  );

  const recoveryHealAction = (
    <button
      type="button"
      onClick={() => runGameTransaction("usePotion")}
      disabled={busy || player.potions === 0 || player.hp >= player.maxHp}
      className="mb-3 w-full rounded-xl border border-emerald-200/70 bg-gradient-to-br from-white via-emerald-50 to-emerald-200 p-3 text-center text-emerald-950 transition hover:from-white hover:to-emerald-100 disabled:cursor-not-allowed disabled:border-zinc-800 disabled:bg-none disabled:bg-zinc-950 disabled:text-zinc-600 disabled:opacity-70 lg:mb-0"
    >
      <div className="flex items-center justify-center gap-3">
        <span className="font-black">USE OWN POTION SAFELY · {player.potions}/{MAX_POTIONS}</span>
      </div>
      {(player.potions === 0 || player.hp >= player.maxHp) && <p className="mt-1 text-[10px] font-bold text-red-400">
        {player.potions === 0 ? "No potions available." : "HP is already full."}
      </p>}
    </button>
  );

  const recoveryShop = player.campOpen ? (
    <div data-keyboard-actions className="onchain-shop-actions lg:grid lg:grid-cols-2 lg:gap-3">
      <p className="col-span-full mb-3 text-xs text-zinc-400">
        Arrival recovery: up to +{CAMP_ARRIVAL_HEAL} HP automatically. Boss combat allows {BOSS_COMBAT_POTION_LIMIT} potion uses.
      </p>

      <button
        onClick={() =>
          runCampTransaction(
            "campRest"
          )
        }

        disabled={
          busy ||
          player.campRestUsed ||
          player.hp >= player.maxHp ||
          player.gold <
            campPrices.rest
        }

        className="w-full bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900 disabled:opacity-35 text-white rounded-xl p-4 transition text-left"
      >

        <div className="flex justify-between gap-4">

          <div>

            <p className="font-black">
              ❤️ Rest
            </p>

            <p className="text-xs text-zinc-400 mt-1">
              Recover up to +{CAMP_REST_HEAL} HP
            </p>

            {player.campRestUsed && (
              <p className="text-xs text-zinc-500 mt-2">
                ✓ Already used
              </p>
            )}

          </div>

          <span className="font-black text-amber-400">
            <GoldAmount amount={campPrices.rest} />
          </span>

        </div>

      </button>

      <button
        onClick={() =>
          runCampTransaction(
            "campBuyPotion"
          )
        }

        disabled={
          busy ||
          campPotionsRemaining ===
            0 ||
          potionInventoryFull ||
          player.gold <
            campPrices.potion
        }

        className="w-full mt-3 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-900 disabled:opacity-35 text-white rounded-xl p-4 transition text-left"
      >

        <div className="flex justify-between gap-4">

          <div>

            <p className="font-black">
              🧪 Buy Potion
            </p>

            <p className="text-xs text-zinc-400 mt-1">
              Inventory {player.potions}/{MAX_POTIONS}
            </p>

            {campPotionsRemaining ===
            0 ? (
              <p className="text-xs text-red-400 font-bold mt-2">
                SOLD OUT
              </p>

            ) : potionInventoryFull ? (
              <p className="text-xs text-amber-500 mt-2">
                Inventory full
              </p>

            ) : (
              <p className="text-xs text-zinc-500 mt-2">
                📦 {campPotionsRemaining}/{CAMP_POTION_STOCK} left
              </p>
            )}

          </div>

          <span className="font-black text-amber-400">
            <GoldAmount amount={campPrices.potion} />
          </span>

        </div>

      </button>

      <div className="grid grid-cols-2 gap-3 mt-3">

        <button
          onClick={() =>
            runCampTransaction(
              "campBuyWeapon"
            )
          }

          disabled={
            busy ||
            player.gold <
              campPrices.weapon
          }

          className="bg-orange-950/40 hover:bg-orange-900/50 border border-orange-900 disabled:opacity-35 rounded-xl p-4 transition text-left"
        >

          <p className="font-black">
            ⚔️ Weapon
          </p>

          <p className="text-xs text-zinc-400 mt-2">
            Lv {player.weaponLevel}
            {" → "}
            {player.weaponLevel + 1}
          </p>

          <p className="text-xs text-orange-300 font-bold mt-2">
            +2 DAMAGE
          </p>

          <p className="text-amber-400 font-black mt-3">
            <GoldAmount amount={campPrices.weapon} />
          </p>

        </button>

        <button
          onClick={() =>
            runCampTransaction(
              "campBuyArmor"
            )
          }

          disabled={
            busy ||
            player.gold <
              campPrices.armor
          }

          className="bg-sky-950/40 hover:bg-sky-900/50 border border-sky-900 disabled:opacity-35 rounded-xl p-4 transition text-left"
        >

          <p className="font-black">
            🛡️ Armor
          </p>

          <p className="text-xs text-zinc-400 mt-2">
            Lv {player.armorLevel}
            {" → "}
            {player.armorLevel + 1}
          </p>

          <p className="text-xs text-sky-300 font-bold mt-2">
            +1 DAMAGE absorption
          </p>

          <p className="text-[10px] text-zinc-500 mt-1">
            Max {MAX_ARMOR_REDUCTION_PERCENT}% reduction
          </p>

          <p className="text-amber-400 font-black mt-3">
            <GoldAmount amount={campPrices.armor} />
          </p>

        </button>

      </div>
    </div>
  ) : player.supplyOpen ? (
    <div data-keyboard-actions className="onchain-shop-actions lg:grid lg:grid-cols-2 lg:gap-3">
      <button
        onClick={() =>
          runSupplyTransaction(
            "supplyBuyBandage"
          )
        }

        disabled={
          busy ||
          player.supplyBandageUsed ||
          player.hp >= player.maxHp ||
          player.gold <
            supplyPrices.bandage
        }

        className="w-full bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900 disabled:opacity-35 text-white rounded-xl p-4 transition text-left"
      >

        <div className="flex justify-between">

          <div>

            <p className="font-black">
              ❤️ Bandage
            </p>

            <p className="text-xs text-zinc-400 mt-1">
              Recover up to +{SUPPLY_BANDAGE_HEAL} HP
            </p>

            {player.supplyBandageUsed && (
              <p className="text-xs text-zinc-500 mt-2">
                ✓ Already used
              </p>
            )}

          </div>

          <span className="font-black text-amber-400">
            <GoldAmount amount={supplyPrices.bandage} />
          </span>

        </div>

      </button>

      <button
        onClick={() =>
          runSupplyTransaction(
            "supplyBuyPotion"
          )
        }

        disabled={
          busy ||
          supplyPotionsRemaining ===
            0 ||
          potionInventoryFull ||
          player.gold <
            supplyPrices.potion
        }

        className="w-full mt-3 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-900 disabled:opacity-35 text-white rounded-xl p-4 transition text-left"
      >

        <div className="flex justify-between">

          <div>

            <p className="font-black">
              🧪 Buy Potion
            </p>

            <p className="text-xs text-zinc-400 mt-1">
              Inventory {player.potions}/{MAX_POTIONS}
            </p>

            {supplyPotionsRemaining ===
            0 ? (
              <p className="text-xs text-red-400 font-bold mt-2">
                SOLD OUT
              </p>

            ) : potionInventoryFull ? (
              <p className="text-xs text-amber-500 mt-2">
                Inventory full
              </p>

            ) : (
              <p className="text-xs text-cyan-500 mt-2">
                📦 {supplyPotionsRemaining}/{SUPPLY_POTION_STOCK} left
              </p>
            )}

          </div>

          <span className="font-black text-amber-400">
            <GoldAmount amount={supplyPrices.potion} />
          </span>

        </div>

      </button>
    </div>
  ) : undefined;

  const recoveryLootDetail = player.lastLootType === 3
    ? `Weapon Level ${player.weaponLevel} · +${weaponBonus} DAMAGE`
    : player.lastLootType === 4
      ? `Armor Level ${player.armorLevel} · absorbs up to ${armorAbsorption} DAMAGE · max ${MAX_ARMOR_REDUCTION_PERCENT}% reduction`
      : player.lastLootType === 1
        ? `Potions: ${player.potions}/${MAX_POTIONS}`
        : player.lastLootType === 2 ? `Amount: +${player.lastLootAmount}` : undefined;
  const clearedMonster = getMonsterPersona(player.monsterType, Math.max(1, player.roomsCleared));

  const endedRunData: RunCardData = {
    mode: "onchain",
    networkLabel: ACTIVE_NETWORK_LABEL,
    roomsCleared: player.roomsCleared,
    gold: player.gold,
    weaponLevel: player.weaponLevel,
    armorLevel: player.armorLevel,
    bossesDefeated: Math.floor(player.roomsCleared / 10),
    relicName: equippedRelic.name,
    uniqueRelics: player.ownedRelics.length,
    totalRelicDrops,
  };

  const endedRestartAction = (
    <button
      type="button"
      data-keyboard-default="true"
      onClick={() => runGameTransaction("startGame")}
      disabled={busy}
      className="w-full bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black font-black text-xl py-4 rounded-xl transition"
    >
      BEGIN NEW RUN
    </button>
  );

  const endedCopyAction = (
    <RunResultShare
      label="COPY ONCHAIN RESULT"
      text={`Delveworn · ${ACTIVE_NETWORK_LABEL}\n${player.roomsCleared} rooms cleared · ${Math.floor(player.roomsCleared / 10)} bosses defeated · ${player.gold} gold remaining\nWeapon ${player.weaponLevel} · Armor ${player.armorLevel} · Relic: ${equippedRelic.name}\nThe dungeon has updated my performance review.\nStats copied from the last confirmed game snapshot; this text is not a proof certificate.\nContract: ${DUNGEON_EXPLORER_URL}\nPlay: ${siteUrl("/onchain")}`}
    />
  );

  // Match the rendered battle branch, including a pending room entry before its monster arrives.
  const battleVisible = player.hasStarted && !endedActive && !recoveryActive &&
    !player.campOpen && !player.supplyOpen && !roomCleared;

  const randomnessStatus = randomnessPending ? (
    <div data-keyboard-action-scope="overlay" data-keyboard-actions className="onchain-action-pending rounded-xl border border-violet-700/60 bg-[#1b1426] p-4">

      <div className="w-full">

        <div aria-hidden="true" className={`float-left mr-3 text-3xl ${rollingIconClass}`}>
          {rollingIcon}
        </div>

        <p className="text-[10px] tracking-[0.2em] text-violet-400">
          {rollingLabel}
        </p>

        <h2 className="text-base font-black mt-1">
          {rollingTitle}
        </h2>

        <p className="clear-both pt-2 text-xs text-zinc-400">
          {rollingText}
        </p>

        {!vrfDelayed &&
          !canonicalSyncing &&
          actionProgressIndex >= 0 && (
            <div
              className="mt-3 flex gap-1.5"
              aria-label={`Action progress ${actionProgressIndex + 1} of ${actionProgressOrder.length}`}
            >
              {actionProgressOrder.map(
                (
                  phase,
                  index
                ) => (
                  <span
                    key={phase}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-150 ${
                      index <
                      actionProgressIndex
                        ? "bg-violet-500"
                        : index ===
                            actionProgressIndex
                          ? "bg-violet-300 animate-pulse"
                          : "bg-zinc-700"
                    }`}
                  />
                )
              )}
            </div>
          )}

        {(
          vrfDelayed ||
          canonicalSyncing ||
          actionProgressIndex < 0
        ) && (
          <div className="flex justify-center gap-2 mt-3">
            <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
            <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
            <span className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" />
          </div>
        )}

        {supportsRandomnessRetry() &&
          vrfRetryAvailable &&
          !canonicalSyncing && (
            <>
              <button
                type="button"
                data-keyboard-default="true"
                onClick={
                  retryVrf
                }

                disabled={
                  vrfRetrying
                }

                className="w-full mt-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-black font-black py-3 rounded-xl transition"
              >
                {vrfRetrying
                  ? "RETRYING VRF..."
                  : "↻ RETRY VRF"}
              </button>

              <p className="text-[10px] text-zinc-500 mt-2">
                The previous request has timed out onchain. Retrying invalidates that request and safely creates a fresh one.
              </p>
            </>
          )}

      </div>

    </div>
  ) : null;

  const activeRoomNotices =
    randomnessStatus || walletMessage
      ? (
          <>
            {randomnessStatus}
            {walletMessage && (
              <p role="status" className="mt-3 text-sm text-red-300">
                {walletMessage}
              </p>
            )}
          </>
        )
      : undefined;

  const nameEditor = ACTIVE_ECOSYSTEM_NAME === "Somnia" && isMetaMask && wagmiAddress && connector
    ? <OnchainProfileEditor
        key={`${connectedAddress}:${wagmiAddress}`}
        player={connectedAddress}
        signer={wagmiAddress}
        busy={walletControlsBusy}
        signMessage={async message => {
          const stillSelected = () => {
            const current = getConnection(wagmiConfig);
            return current.address?.toLowerCase() === wagmiAddress.toLowerCase()
              && current.connector?.uid === connector.uid
              && connectedAddressRef.current?.toLowerCase() === connectedAddress.toLowerCase();
          };
          if (!stillSelected()) throw new Error("Your wallet or play mode changed. Reopen the name panel and try again.");
          const provider = asInjectedProvider(await connector.getProvider());
          if (Number(await provider.request({ method: "eth_chainId" })) !== ACTIVE_CHAIN_ID) {
            throw new Error("Switch MetaMask to Somnia Shannon Testnet before saving your name.");
          }
          if (!stillSelected()) throw new Error("Your wallet changed. Reopen the name panel and try again.");
          const wallet = createWalletClient({ account: wagmiAddress, chain: ACTIVE_CHAIN, transport: custom(provider) });
          // Only the owner signs a name change; the restricted gameplay key is never used.
          const signature = await wallet.signMessage({ message });
          if (!stillSelected()) throw new Error("Your wallet or play mode changed. The name was not saved.");
          return signature;
        }}
      />
    : undefined;

  const activeRoomMenu = (
    <div className="mt-4 space-y-3">
      <OnchainWalletControls
        mode={hasSomniaSession ? "somnia-session" : isRiseWallet ? "rise-session" : "standard"}
        supportsSomniaSession={isMetaMask && supportsThirdwebSessionKeys()}
        busy={walletControlsBusy}
        leaderboardHref={`/onchain/leaderboard?player=${encodeURIComponent(connectedAddress)}`}
        profileEditor={nameEditor}
        onEnableSomniaSession={() => void connectWallet("somnia-session")}
        onDisconnect={() => void resetWalletConnection()}
        onRevoke={() => void revokeSession()}
      />
      <p className="text-xs text-zinc-400">
        {ACTIVE_NETWORK_LABEL} · {connectedAddress.slice(0, 6)}…{connectedAddress.slice(-4)}
      </p>
      <a href={DUNGEON_EXPLORER_URL} target="_blank" rel="noreferrer">
        View contract ↗
      </a>
    </div>
  );

  const activeRoomReward =
    player.supportsRelicCollection && player.relicOfferId !== 0
      ? (
          <BossRelicReward
            idPrefix="onchain-room"
            room={player.roomsCleared}
            hp={player.hp}
            maxHp={player.maxHp}
            gold={player.gold}
            ownedRelicCount={player.ownedRelics.length}
            totalRelicDrops={totalRelicDrops}
            awardedRelic={awardedRelic}
            awardedRelicCount={awardedRelicCount}
            currentRelic={player.equippedRelic === 0 ? null : equippedRelic}
            equipPreview={relicEquipPreview}
            busy={busy}
            onKeep={() => runRelicTransaction(awardedRelic.id, false)}
            onEquip={() => runRelicTransaction(awardedRelic.id, true)}
            containerRef={bossRewardRef}
            className="onchain-relic-offer"
          />
        )
      : (
          <div data-keyboard-action-scope>
            <p className="text-[10px] font-black tracking-[0.3em] text-violet-400">
              {relicOfferRarityLabel.toUpperCase()} RELIC OFFER
            </p>
            <h2 className="mt-2 text-2xl font-black">Choose Your Relic</h2>
            <p className="mt-2 text-sm text-zinc-400">Legacy onchain relic offer.</p>
            <div data-keyboard-actions data-keyboard-vertical="edges" className="mt-4 grid gap-3">
              {offeredRelics.map((relic) => (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => runRelicTransaction(relic.id)}
                  disabled={busy}
                  className={`w-full rounded-xl border p-4 text-left transition disabled:opacity-40 ${relic.borderClass} ${relic.backgroundClass}`}
                >
                  <div className="flex items-start gap-3">
                    <RelicArtwork imageSrc={relic.imageSrc} name={relic.name} className="h-16 w-16" />
                    <div className="min-w-0 flex-1">
                      <p className={`text-[10px] font-black tracking-[0.22em] ${relic.accentClass}`}>{relic.rarity.toUpperCase()}</p>
                      <p className="mt-1 text-lg font-black">{relic.name}</p>
                      <p className="mt-2 text-sm text-zinc-200">{relic.effect}</p>
                      <p className="mt-1 text-xs text-zinc-500">{relic.tradeoff}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

  const activeRoomFeedback = roomLootActive
    ? {
        title: player.supportsPendingLoot ? "Loot dropped" : "Reward confirmed onchain",
        detail: player.supportsPendingLoot
          ? `Tap the loot to collect it, or use the door to leave it behind.${player.relicOfferAvailable ? " Your boss relic choice comes next." : ""}`
          : `${getLootMessage(player)} Gold and rolled loot are already credited. Tap the loot, or tap the door to continue.${player.relicOfferAvailable ? " Your boss relic choice follows this presentation." : ""}`,
      }
    : {
        title: randomnessPending
          ? rollingTitle
          : scenePhase === "reward"
            ? "Choose your boss relic"
            : scenePhase === "recovery"
              ? player.campOpen
                ? "Kevin's camp is open"
                : player.supplyOpen
                  ? "Kevin's supply stop is open"
                  : `Room ${player.roomsCleared} secured`
              : sceneMonster.name,
        detail: combatStatus,
      };

  if (player.hasStarted && player.active) {
    return (
      <main>
      <DesktopNavigation />
      <EndlessRoom
        key={onchainPresentationKey(onchainPresentation, presentationScope)}
        mode="onchain"
        allowPendingCombatMovement={ACTIVE_ECOSYSTEM_NAME === "Somnia" && !walletTransitionPending && !somniaSessionCreating}
        onCueStart={playSceneCueAudio}
        view={{
          room: sceneRoom,
          enemy: player.monsterType as MonsterType,
          enemyName: sceneMonster.name,
          enemyHp: player.monsterHp,
          hp: player.hp,
          relic: player.equippedRelic,
          weapon: player.weaponLevel,
          armor: player.armorLevel,
          phase: scenePhase,
          loot: roomLootActive && roomLoot ? roomLoot : undefined,
          pending: busy,
          cue: sceneCueScope === presentationScope ? sceneCue : null,
          cueId: sceneCueId,
          damage: player.lastPlayerDamage,
          incoming: player.lastMonsterDamage,
        }}
        actions={{
          approach: engageSceneMonster,
          enter: enterSceneDoor,
          collect: () => acknowledgeRoomLoot(false),
          skipLoot: () => acknowledgeRoomLoot(true),
          interact: () => audio.playAction("click"),
        }}
        enemyMaxHp={player.monsterMaxHp}
        monsterDescription={sceneMonster.flavor}
        maxHp={player.maxHp}
        gold={player.gold}
        potions={player.potions}
        roomTurns={sceneRoomTurns}
        incoming={`${player.monsterDamageMin}–${player.monsterDamageMax}`}
        combatActions={combatActions}
        combatPotions={{ used: player.combatPotionUses, limit: combatPotionLimit }}
        healAction={recoveryHealAction}
        safePotion={safePotionPhase ? {
          onUse: useSafePotion,
          disabledReason: safePotionDisabledReason,
          healAmount: Math.min(SAFE_POTION_HEAL, player.maxHp - player.hp),
        } : undefined}
        shop={recoveryShop}
        relics={recoveryRelics}
        ownedRelicCount={player.ownedRelics.length}
        reward={activeRoomReward}
        notices={activeRoomNotices}
        menu={activeRoomMenu}
        feedback={activeRoomFeedback}
        lootDetail={player.supportsPendingLoot
          ? "Tap the loot to collect it, or tap the door to leave it behind."
          : undefined}
        log={combatLog}
        sound={{
          enabled: audio.enabled,
          available: audio.available,
          paused: audio.paused,
          toggleSound: audio.toggleSound,
        }}
      />
      </main>
    );
  }

  /*
    ==========================================================
    RENDER
    ==========================================================
  */

  return (
    <main className={`practice-shell delveworn-onchain-mode min-h-screen bg-[#090909] px-4 py-6 text-white lg:px-8 lg:py-8${player.hasStarted ? " practice-in-run" : ""}${player.supportsRelicCollection && player.relicOfferAvailable ? " onchain-boss-focus" : ""}`}>

      <div className="practice-column mx-auto w-full max-w-md lg:max-w-6xl">

        {/* HEADER */}

        <GameHeader
          mode="onchain"
          eyebrow={`LIVE ON ${ACTIVE_NETWORK_LABEL.toUpperCase()}`}
          subtitle={subtitle}
          meta={<>ONCHAIN SESSION · {connectedAddress.slice(0, 6)}…{connectedAddress.slice(-4)}</>}
        >
          <OnchainWalletControls
            mode={hasSomniaSession ? "somnia-session" : isRiseWallet ? "rise-session" : "standard"}
            supportsSomniaSession={isMetaMask && supportsThirdwebSessionKeys()}
            busy={walletControlsBusy}
            leaderboardHref={`/onchain/leaderboard?player=${encodeURIComponent(connectedAddress)}`}
            profileEditor={nameEditor}
            onEnableSomniaSession={() => void connectWallet("somnia-session")}
            onDisconnect={() => void resetWalletConnection()}
            onRevoke={() => void revokeSession()}
          />
        </GameHeader>

        {ACTIVE_ECOSYSTEM_NAME ===
          "Somnia" && (
          <details className="mb-4 rounded-xl border border-cyan-950/70 bg-cyan-950/10 p-4 text-zinc-500">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10px] font-bold tracking-[0.2em] text-cyan-500 transition hover:text-cyan-300">
              <span>{somniaTimingCopy(hasSomniaSession).heading}</span>
              <span className="shrink-0 font-mono tracking-normal text-zinc-600">
                {latencySamples.length > 0
                  ? `${(latencySamples[0].totalMs / 1_000).toFixed(2)}s latest`
                  : "no samples"}
              </span>
            </summary>

            <div className="mt-4 border-t border-cyan-950/70 pt-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs text-zinc-500">
                  {somniaTimingCopy(hasSomniaSession).description}
                </p>

                {latencySamples.length >
                  0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLatencySamples(
                        []
                      )
                    }
                    className="shrink-0 text-[9px] text-zinc-500 underline transition hover:text-zinc-300"
                  >
                    clear
                  </button>
                )}
              </div>

              {latencySamples.length ===
              0 ? (
                <p className="mt-3 text-sm text-zinc-400">
                  Run Attack, Storm, Potion or enter a room to record the first sample.
                </p>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-6">
                  <SmallStat
                    label="PREP + EST"
                    value={latencySamples[0].smartAccount
                      ? `${(latencySamples[0].smartAccount.preparationMs / 1_000).toFixed(2)}s`
                      : "—"}
                  />
                  <SmallStat
                    label="PAYMASTER"
                    value={latencySamples[0].smartAccount
                      ? `${(latencySamples[0].smartAccount.paymasterMs / 1_000).toFixed(2)}s`
                      : "—"}
                  />
                  <SmallStat
                    label="BUNDLER SEND"
                    value={latencySamples[0].smartAccount
                      ? `${(latencySamples[0].smartAccount.bundlerSubmissionMs / 1_000).toFixed(2)}s`
                      : "—"}
                  />
                  <SmallStat
                    label="INCLUSION"
                    value={latencySamples[0].smartAccount
                      ? `${(latencySamples[0].smartAccount.inclusionWaitMs / 1_000).toFixed(2)}s`
                      : "—"}
                  />
                  <SmallStat
                    label={`VRF · ${
                      latencySamples[0].vrfSource ===
                      "websocket"
                        ? "WS"
                        : latencySamples[0].vrfSource ===
                            "shreds"
                          ? "SHREDS"
                          : latencySamples[0].vrfSource ===
                              "http"
                            ? "HTTP"
                            : "POLL"
                    }`}
                    value={`${(
                      latencySamples[0].vrfMs /
                      1_000
                    ).toFixed(2)}s`}
                  />
                  <SmallStat
                    label="TOTAL"
                    value={`${(
                      latencySamples[0].totalMs /
                      1_000
                    ).toFixed(2)}s`}
                  />
                  </div>

                  <details className="mt-3 text-xs text-zinc-500">
                    <summary className="cursor-pointer select-none hover:text-zinc-300">
                      {latencySamples[0].mode} · {latencySamples[0].action} · show history
                    </summary>
                    <div className="mt-2 space-y-1 font-mono text-[10px]">
                      {latencySamples.map(
                        (sample) => {
                          const smart =
                            sample.smartAccount;

                          return (
                          <p key={sample.id}>
                            {sample.mode} · {sample.action}: {smart
                              ? `prep ${(smart.preparationMs / 1_000).toFixed(2)}s (estimate ${(smart.gasEstimationMs / 1_000).toFixed(2)}s) · paymaster ${(smart.paymasterMs / 1_000).toFixed(2)}s · bundler ${(smart.bundlerSubmissionMs / 1_000).toFixed(2)}s · inclusion ${(smart.inclusionWaitMs / 1_000).toFixed(2)}s (${smart.receiptPollCount} polls @ ${smart.receiptPollingIntervalMs}ms) · `
                              : `submit ${(sample.submissionMs / 1_000).toFixed(2)}s · `}VRF {(sample.vrfMs / 1_000).toFixed(2)}s ({sample.vrfSource ?? "unknown"}) · state {(sample.stateSyncMs / 1_000).toFixed(2)}s · total {(sample.totalMs / 1_000).toFixed(2)}s
                          </p>
                          );
                        }
                      )}
                    </div>
                  </details>
                </>
              )}
            </div>
          </details>
        )}

        {/* ===================================================
            COMPACT STICKY HUD
        =================================================== */}

        <GameAutoScroll encounter={player.hasStarted && !(player.supportsRelicCollection && player.relicOfferAvailable)
          ? `${connectedAddress}:${player.roomsCleared}:${!player.active ? "ended" : player.monsterHp > 0 ? "combat" : player.campOpen ? "camp" : player.supplyOpen ? "supply" : "recovery"}`
          : null} />

        {player.hasStarted && (
          <GameHud
            hp={player.hp}
            maxHp={player.maxHp}
            potions={player.potions}
            maxPotions={MAX_POTIONS}
            gold={player.gold}
            weaponLevel={player.weaponLevel}
            weaponBonus={weaponBonus}
            armorLevel={player.armorLevel}
            armorAbsorption={armorAbsorption}
            armorReductionPercent={MAX_ARMOR_REDUCTION_PERCENT}
            room={player.monsterHp === 0 ? Math.max(1, player.roomsCleared) : currentRoom}
            combatPotions={inCombat ? { used: player.combatPotionUses, limit: combatPotionLimit } : undefined}
          />
        )}

        {!inCombat && !recoveryActive && !endedActive && <div role="status" aria-live="polite" aria-atomic="true" className="onchain-action-feedback mb-3 min-h-[64px] rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-xs leading-relaxed text-zinc-300">
          {combatStatus}
        </div>}

        {/* ===================================================
            MAIN CARD
        =================================================== */}

        <section
          className={
            `practice-main-card relative mb-4 overflow-hidden rounded-2xl border ` +
            (
              isBoss
                ? "bg-gradient-to-b from-purple-950/50 to-zinc-950 border-purple-700"

                : player.campOpen
                  ? "bg-gradient-to-b from-amber-950/30 to-zinc-950 border-amber-800"

                  : player.supplyOpen
                    ? "bg-gradient-to-b from-cyan-950/30 to-zinc-950 border-cyan-900"

                    : "bg-zinc-900 border-zinc-800"
            )
          }
        >

        {player.hasStarted && (
          <RoomProgressLine
            room={player.monsterHp === 0 ? Math.max(1, player.roomsCleared) : currentRoom}
            roomsCleared={player.roomsCleared}
            isBoss={isBoss}
            phase={!player.active ? "Run ended" : player.relicOfferAvailable ? "Boss defeated · choose your relic" : player.campOpen ? "Kevin's camp · prepare for management" : player.supplyOpen ? "Kevin's supply stop" : roomCleared ? "Loot collected · recover before moving on" : isBoss ? "Boss encounter" : "Combat"}
          />
        )}

          {/* -------------------------------------------------
              START
          ------------------------------------------------- */}

          {!player.hasStarted ? (
            <DungeonEntry
              mode="onchain"
              eyebrow={ACTIVE_ECOSYSTEM_NAME === "Somnia" ? "SOMNIA VERIFIED RUN" : "FULLY ONCHAIN EXPEDITION"}
              description={ACTIVE_ECOSYSTEM_NAME === "Somnia"
                ? "Your wallet is connected. Start a contract-backed proof run with native verifiable randomness. One resolved encounter is enough to verify the complete flow; continue for as long as you want."
                : "Your wallet is connected. Start a verifiable run backed by the live Delveworn testnet contract."}
              proofFooter={
                <a href={DUNGEON_EXPLORER_URL} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2 transition hover:text-white">
                  VIEW CONTRACT · {DUNGEON_ADDRESS.slice(0, 6)}…{DUNGEON_ADDRESS.slice(-4)} ↗
                </a>
              }
            >
              <div className="mt-6 grid w-full grid-cols-2 gap-3">
                <SmallStat label="STARTING POTIONS" value={`🧪 ${STARTING_POTIONS}`} />
                <SmallStat label="CRITICAL CHANCE" value={`💥 ${player.criticalChance}%`} />
                <SmallStat label="MERCHANT" value="🧰 Every 5 rooms" />
                <SmallStat label="BOSS + RELIC" value="👑 Every 10 rooms" />
              </div>
              <button
                type="button"
                data-keyboard-actions
                data-keyboard-default="true"
                onClick={() => runGameTransaction("startGame")}
                disabled={busy}
                className="delveworn-primary-cta mt-7 w-full rounded-xl py-4 text-lg font-black transition disabled:opacity-50"
              >
                {ACTIVE_ECOSYSTEM_NAME === "Somnia"
                  ? "⛓️ START VERIFIED RUN"
                  : "⚔️ START ONCHAIN RUN"}
              </button>
              <p className="mt-4 text-[10px] text-zinc-600">Gameplay actions use your selected wallet mode.</p>
              {!hasSomniaSession && <OnchainFaucet address={connectedAddress} busy={busy} />}
            </DungeonEntry>

          ) : endedActive ? (
            <DungeonRunEnd
              data={endedRunData}
              restartAction={endedRestartAction}
              copyAction={endedCopyAction}
              log={combatLog}
              feedback={combatStatus}
            />

          ) : recoveryActive ? (
            <DungeonRecovery
              room={player.roomsCleared}
              lootType={player.lastLootType}
              lootAmount={player.lastLootAmount}
              lootDetail={recoveryLootDetail}
              fallbackArt={{ imageSrc: clearedMonster.image, name: clearedMonster.name }}
              flavor={player.campOpen
                ? "Management upstairs is furious. Can I interest you in armor?"
                : player.supplyOpen
                  ? "You look terrible. Fortunately, I accept gold."
                  : "Against all available evidence, you remain alive."}
              hp={player.hp}
              maxHp={player.maxHp}
              potions={player.potions}
              maxPotions={MAX_POTIONS}
              merchant={player.campOpen || player.supplyOpen ? {
                name: MERCHANT_NAME,
                imageSrc: MERCHANT_IMAGE,
                kind: player.campOpen ? "camp" : "supply",
              } : undefined}
              enterAction={recoveryEnterAction}
              healAction={recoveryHealAction}
              shop={recoveryShop}
              relics={recoveryRelics}
              activeRelic={equippedRelic.name}
              ownedRelicCount={player.ownedRelics.length}
              relicsAvailable={player.supportsRelicCollection}
              log={combatLog}
              feedback={combatStatus}
            />

          ) : player.campOpen ? (
            /*
              -------------------------------------------------
              BOSS CAMP + QUARTERMASTER KEVIN
              -------------------------------------------------
            */

            <div className="practice-merchant-card min-h-[560px] lg:grid lg:min-h-[480px] lg:grid-cols-[3fr_2fr]">

              <div className="practice-merchant-stage relative h-[300px] overflow-hidden bg-gradient-to-b from-amber-950/10 to-black lg:h-full lg:min-h-[480px] lg:border-r lg:border-zinc-800">

                <img
                  src={
                    MERCHANT_IMAGE
                  }

                  alt={
                    MERCHANT_NAME
                  }

                  className="w-full h-full object-contain drop-shadow-2xl"
                />

                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-zinc-950 to-transparent" />

              </div>

              <div className="practice-merchant-info p-6 pt-1 text-center lg:flex lg:flex-col lg:justify-center lg:p-8">

                <p className="practice-merchant-kicker text-xs tracking-[0.25em] text-amber-400">
                  ⛺ BOSS CAMP
                </p>

                <h2 className="practice-merchant-title mt-2 text-3xl font-black">
                  {MERCHANT_NAME}
                </h2>

                <p className="practice-merchant-role mt-1 text-xs text-zinc-500">
                  Traveling Merchant · Questionable Procurement
                </p>

                <p className="practice-merchant-flavor mt-3 italic text-zinc-300">
                  “Management upstairs is furious. Can I interest you in armor?”
                </p>

                <div className="bg-emerald-950/30 border border-emerald-900 rounded-xl p-3 mt-5">

                  <p className="text-emerald-400 font-bold">
                    ❤️ Arrival Recovery
                  </p>

                  <p className="text-xs text-zinc-500 mt-1">
                    Up to +{CAMP_ARRIVAL_HEAL} HP automatically
                  </p>

                </div>

                <div className="bg-purple-950/30 border border-purple-900 rounded-xl p-4 mt-4">

                  <p className="text-xs tracking-[0.2em] text-purple-400">
                    NEXT MANAGEMENT LEVEL
                  </p>

                  <p className="font-black text-lg mt-2">
                    👑{" "}
                    {getMonsterPersona(
                      3,
                      currentRoom
                    ).name}
                  </p>

                  <p className="text-xs text-purple-300 mt-1">
                    {getMonsterPersona(
                      3,
                      currentRoom
                    ).rank}
                  </p>

                  <p className="text-sm text-zinc-500 mt-2">
                    Room {currentRoom}
                  </p>

                </div>

              </div>

            </div>

          ) : player.supplyOpen ? (
            /*
              -------------------------------------------------
              SUPPLY + QUARTERMASTER KEVIN
              -------------------------------------------------
            */

            <div className="practice-merchant-card min-h-[540px] lg:grid lg:min-h-[480px] lg:grid-cols-[3fr_2fr]">

              <div className="practice-merchant-stage relative h-[300px] overflow-hidden bg-gradient-to-b from-amber-950/10 to-black lg:h-full lg:min-h-[480px] lg:border-r lg:border-zinc-800">

                <img
                  src={
                    MERCHANT_IMAGE
                  }

                  alt={
                    MERCHANT_NAME
                  }

                  className="w-full h-full object-contain drop-shadow-2xl"
                />

                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-zinc-950 to-transparent" />

              </div>

              <div className="practice-merchant-info p-6 pt-1 text-center lg:flex lg:flex-col lg:justify-center lg:p-8">

                <p className="practice-merchant-kicker text-xs tracking-[0.25em] text-cyan-400">
                  🧰 SUPPLY STOP
                </p>

                <h2 className="practice-merchant-title mt-2 text-3xl font-black">
                  {MERCHANT_NAME}
                </h2>

                <p className="practice-merchant-role mt-1 text-xs text-zinc-500">
                  Traveling Merchant
                </p>

                <p className="practice-merchant-flavor mt-3 italic text-zinc-300">
                  “You look terrible. Fortunately, I accept gold.”
                </p>

                <div className="practice-merchant-stats mt-6 grid grid-cols-2 gap-3">

                  <SmallStat
                    label="HEALTH"
                    value={`❤️ ${player.hp}/${player.maxHp}`}
                  />

                  <SmallStat
                    label="GOLD"
                    value={<GoldAmount amount={player.gold} />}
                  />

                  <SmallStat
                    label="POTIONS"
                    value={`🧪 ${player.potions}/${MAX_POTIONS}`}
                  />

                  <SmallStat
                    label="POTION STOCK"
                    value={`📦 ${supplyPotionsRemaining}/${SUPPLY_POTION_STOCK}`}
                  />

                </div>

              </div>

            </div>

          ) : roomCleared ? (
            /*
              -------------------------------------------------
              ROOM CLEARED
              -------------------------------------------------
            */

            <div className="min-h-[390px] p-7 flex flex-col items-center justify-center text-center">

              <div className="text-7xl">
                {player.roomsCleared %
                  10 ===
                0
                  ? "👑"
                  : "🏆"}
              </div>

              <p className="text-xs tracking-[0.25em] text-orange-400 mt-4">
                ROOM {player.roomsCleared}
              </p>

              <h2 className="text-3xl font-black mt-2">
                {player.roomsCleared %
                  10 ===
                0
                  ? "MANAGEMENT DEFEATED"
                  : "ROOM CLEARED"}
              </h2>

              <p className="text-zinc-400 mt-3">
                Against all available evidence, you remain alive.
              </p>

              <div className="bg-black/40 border border-zinc-800 rounded-xl p-4 mt-6 w-full">

                <p className="text-[10px] text-zinc-500">
                  NEXT
                </p>

                <p className="font-bold mt-1">
                  🎲 Room {currentRoom}
                </p>

              </div>

            </div>

          ) : (
            /*
              -------------------------------------------------
              MONSTER COMBAT
              -------------------------------------------------
            */

            <DungeonBattle
              enemy={{ name: monster.name, image: monster.image, hp: player.monsterHp, maxHp: player.monsterMaxHp, incoming: `${player.monsterDamageMin}–${player.monsterDamageMax}`, flavor: monster.flavor, isBoss }}
              dialogue={isBoss ? getBossDialogue(currentRoom) : undefined}
              log={combatLog}
              logPreview={combatStatus}
              actions={<>{randomnessStatus}{combatActions}</>}
            />
          )}

          {!battleVisible && randomnessStatus}

        </section>

        {!recoveryActive && !endedActive && recoveryRelics}

        {/* ===================================================
            ACTIONS
        =================================================== */}

        {!player.hasStarted || endedActive ? (
          null

        ) : player.relicOfferAvailable ? (
          /*
            ==================================================
            RELIC OFFER
            ==================================================
          */

          player.supportsRelicCollection && player.relicOfferId !== 0 ? (
            <BossRelicReward
              idPrefix="onchain"
              room={player.roomsCleared}
              hp={player.hp}
              maxHp={player.maxHp}
              gold={player.gold}
              ownedRelicCount={player.ownedRelics.length}
              totalRelicDrops={totalRelicDrops}
              awardedRelic={awardedRelic}
              awardedRelicCount={awardedRelicCount}
              currentRelic={player.equippedRelic === 0 ? null : equippedRelic}
              equipPreview={relicEquipPreview}
              busy={busy}
              onKeep={() => runRelicTransaction(awardedRelic.id, false)}
              onEquip={() => runRelicTransaction(awardedRelic.id, true)}
              containerRef={bossRewardRef}
              className="onchain-relic-offer rounded-2xl border border-purple-700"
            />
          ) : (
            <div data-keyboard-action-scope>
              <div className="mb-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-center">
                <p className="text-[10px] font-black tracking-[0.3em] text-violet-400">
                  {relicOfferRarityLabel.toUpperCase()} RELIC OFFER
                </p>
                <h2 className="mt-2 text-2xl font-black">Choose Your Relic</h2>
                <p className="mt-2 text-sm text-zinc-400">Legacy onchain relic offer.</p>
              </div>
              <div data-keyboard-actions data-keyboard-vertical="edges" className="grid gap-3">
                {offeredRelics.map((relic) => (
                  <button
                    key={relic.id}
                    onClick={() => runRelicTransaction(relic.id)}
                    disabled={busy}
                    className={`w-full rounded-xl border p-4 text-left transition disabled:opacity-40 ${relic.borderClass} ${relic.backgroundClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <RelicArtwork imageSrc={relic.imageSrc} name={relic.name} className="h-16 w-16" />
                      <div className="min-w-0 flex-1">
                        <p className={`text-[10px] font-black tracking-[0.22em] ${relic.accentClass}`}>{relic.rarity.toUpperCase()}</p>
                        <p className="mt-1 text-lg font-black">{relic.name}</p>
                        <p className="mt-2 text-sm text-zinc-200">{relic.effect}</p>
                        <p className="mt-1 text-xs text-zinc-500">{relic.tradeoff}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )

        ) : !recoveryActive && (player.campOpen || player.supplyOpen) ? (
          <div data-keyboard-actions className="onchain-pending-recovery-actions">
            {recoveryShop}
            {recoveryHealAction}
            {recoveryEnterAction}
          </div>
        ) : null}

        {/* ===================================================
            LAST COMBAT
        =================================================== */}

        {player.hasStarted &&
          !inCombat &&
          !recoveryActive &&
          !endedActive &&
          !randomnessPending &&
          (
            player.lastPlayerDamage >
              0 ||
            player.lastMonsterDamage >
              0
          ) && (
            <div
              className={
                player.lastCritical
                  ? "bg-orange-950/40 border border-orange-500/50 rounded-2xl p-4 mt-4"

                  : "bg-zinc-900 border border-zinc-800 rounded-2xl p-4 mt-4"
              }
            >

              <p className="text-[10px] text-zinc-500 tracking-wider">
                LAST COMBAT ROLL
              </p>

              <div className="grid grid-cols-2 gap-3 mt-3">

                <div>

                  <p className="text-[10px] text-zinc-500">
                    YOUR DAMAGE
                  </p>

                  <p className="text-xl font-black mt-1">
                    {player.lastCritical
                      ? "💥"
                      : "⚔️"}
                    {" "}
                    {player.lastPlayerDamage}
                  </p>

                </div>

                <div>

                  <p className="text-[10px] text-zinc-500">
                    DAMAGE TAKEN
                  </p>

                  <p className="text-xl font-black mt-1">
                    💔{" "}
                    {player.lastMonsterDamage}
                  </p>

                </div>

              </div>

              {player.lastCritical && (
                <p className="text-orange-400 font-black mt-3">
                  💥 CRITICAL HIT
                </p>
              )}

            </div>
          )}

        {/* ===================================================
            LAST LOOT
        =================================================== */}

        {player.hasStarted &&
          !recoveryActive &&
          !endedActive &&
          player.lastLootType !==
            0 &&
          !randomnessPending && (
            <div
              className={
                `rounded-2xl p-5 mt-4 border transition-all duration-300 ` +
                (
                  lootFlash
                    ? "bg-amber-900/40 border-amber-400 scale-[1.02]"

                    : "bg-amber-950/20 border-amber-800/40"
                )
              }
            >

              <div className="flex justify-between gap-3">

                <div>

                  <p className="text-[10px] text-amber-500 tracking-wider">
                    LAST VRF LOOT
                  </p>

                  <p className="text-xs text-zinc-600 mt-1">
                    The dungeon has made another financial decision.
                  </p>

                </div>

                <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-900 px-2 py-1 rounded-full h-fit">
                  ✓ RESOLVED
                </span>

              </div>

              <div className="flex items-center gap-4 mt-4">

                <div className="text-5xl">
                  {currentLoot.icon}
                </div>

                <div>

                  <p className="font-black text-lg">
                    {currentLoot.name}
                  </p>

                  <p className="text-sm text-zinc-300 mt-1">

                    {player.lastLootType ===
                    3
                      ? `Weapon Level ${player.weaponLevel} · +${weaponBonus} DAMAGE`

                      : player.lastLootType ===
                          4
                        ? `Armor Level ${player.armorLevel} · absorbs up to ${armorAbsorption} DAMAGE · max ${MAX_ARMOR_REDUCTION_PERCENT}% reduction`

                        : player.lastLootType ===
                            1
                          ? `Potions: ${player.potions}/${MAX_POTIONS}`

                          : `Amount: +${player.lastLootAmount}`}

                  </p>

                  <p className="text-[10px] text-zinc-600 mt-1">
                    {currentLoot.chance}
                    {" drop chance"}
                  </p>

                </div>

              </div>

            </div>
          )}

        {/* ===================================================
            COMBAT LOG
        =================================================== */}

        {player.hasStarted && !inCombat && !recoveryActive && !endedActive && (
          <DungeonLog
            entries={combatLog}
            mobileOpen={mobileLogOpen}
            onToggle={() => setMobileLogOpen((open) => !open)}
          />
        )}

        {/* ===================================================
            RUN STATS
        =================================================== */}

        {!recoveryActive && !endedActive && <div className="practice-run-summary mt-4 grid grid-cols-2 gap-3 text-center">

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">

            <p className="text-zinc-500 text-[10px]">
              ROOMS
            </p>

            <p className="text-xl font-black">
              {player.roomsCleared}
            </p>

          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">

            <p className="text-zinc-500 text-[10px]">
              GOLD
            </p>

            <p className="text-xl font-black">
              <GoldAmount amount={player.gold} />
            </p>

          </div>

        </div>}

        {/* ===================================================
            FOOTER
        =================================================== */}

        <footer className="practice-footer mt-6 pb-24 text-center">

          <p className="text-[10px] text-zinc-700">
            V8.6.9b · {runtimeFooterLabel()} · {supportsInstantPlay()
              ? activeInstantPlayProvider() === "rise-wallet"
                ? "RISE Instant Play · "
                : "Somnia Popup-free Play · "
              : ""}MetaMask Standard Play
          </p>

          <p className="text-[10px] text-zinc-800 mt-1">
            Actions stay locked until VRF resolves · timed-out requests can be safely retried
          </p>

          <p className="text-[10px] text-zinc-800 mt-1">
            Armor absorbs 1 DAMAGE per level · maximum {MAX_ARMOR_REDUCTION_PERCENT}% reduction
          </p>

        </footer>

      </div>

    </main>
  );
}
