import type { Abi, Address, Hex } from 'viem';
export interface WalletProvider {
  request(args: { method: string; params?: unknown[] }): Promise<any>;
  on?(event: string, listener: (...args: any[]) => void): void;
  removeListener?(event: string, listener: (...args: any[]) => void): void;
}
export interface Manifest {
  chainId: number;
  contracts: Record<string, Address>;
  runtimeHashes: Record<string, Hex>;
  verifierAbi: Abi;
  roomStart?: Record<string, number>;
  seed?: number;
  runId?: number;
  [key: string]: unknown;
}
export interface RoomState {
  initialized: boolean; settled: boolean; runId: bigint; roomId: number; nonce: bigint;
  seed: number; startHash: Hex; start: { hp: number; maxHp: number; monsterHp: number;
    monsterDamage: number; potions: number; weapon: number; armor: number };
  result: { hp: number; monsterHp: number; potions: number; potionsUsed: number;
    rng: number; turns: number; outcome: number; gold: number };
  unlockedRoom: number;
}
export interface PendingOperation {
  kind: string; hash: Hex; account: Address; nonce: string; callDataHash: Hex;
  initCodeHash: Hex; reserve: string; status: 'sending' | 'accepted' | 'unresolved';
  submittedAt: string;
  cancelsHash?: Hex;
}
export interface OperationResolution extends Omit<PendingOperation, 'status'> {
  status: 'nonce-consumed'; observedNonce: string; observedBlock: string;
  recoveryTransactionHash?: Hex;
}
export interface OperationReceipt extends Omit<PendingOperation, 'status'> {
  status: 'confirmed' | 'execution-failed'; transactionHash: Hex; explorerUrl: string;
  blockNumber: number; gasCost: string; gasUsed: string; playerNativeBalance: string;
  playerEntryPointDeposit: string;
}
export interface PlayerSnapshot {
  chainId: number; owner: Address | null; account: Address | null; room: RoomState | null;
  busy: boolean; detached: boolean;
  session: { permissionId: Hex; signer: Address; validUntil: string; enabled: boolean;
    signerAvailable: boolean; expired: boolean } | null;
  pending: PendingOperation | null; recoveryPending: PendingOperation | null;
  resolvedOperations: OperationResolution[]; receipts: OperationReceipt[];
}
export type PlayerEvent = { type: 'state'; state: PlayerSnapshot }
  | { type: 'wallet-signature'; kind: string; account: Address; hash: Hex }
  | { type: 'receipt'; receipt: OperationReceipt };
export interface PlayerFlow {
  connect(): Promise<PlayerSnapshot>;
  status(): Promise<PlayerSnapshot>;
  getSnapshot(): PlayerSnapshot;
  enableSession(): Promise<OperationReceipt>;
  submitRoom(actions: number[]): Promise<OperationReceipt>;
  revokeSession(): Promise<OperationReceipt | { alreadyRevoked: true }>;
  cancelPending(): Promise<OperationReceipt | OperationResolution>;
  reconcilePending(): Promise<OperationReceipt | OperationResolution>;
  abandonLocalSession(): void;
  destroy(): void;
}
export declare const T4: Readonly<{ chainId: number; rpc: string; bundler: string;
  entryPoint: Address; paymaster: Address; explorer: string }>;
export declare const SESSION_SECONDS: number;
export declare const JOURNAL_VERSION: number;
export declare const SPONSORED_DATA: Hex;
export declare class FlowError extends Error { code: string; details?: unknown }
export declare function createPlayerFlow(options: {
  request(method: string, params: unknown[], bundler: boolean): Promise<any>;
  provider: WalletProvider; manifest: Manifest;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  onEvent?: (event: PlayerEvent) => void; receiptTimeoutMs?: number; pollIntervalMs?: number;
}): PlayerFlow;
export declare function accountInitialization(owner: Address, contracts: Record<string, Address>): {
  initData: Hex; salt: Hex; initCode: Hex;
};
export declare function executeCall(target: Address, data: Hex): Hex;
export declare function executeBatch(calls: { target: Address; data: Hex }[]): Hex;
export declare function buildSession(options: { account: Address; signer: Address;
  contracts: Record<string, Address>; verifierAbi: Abi; now: number | bigint; validUntil: number | bigint }): any;
export declare function validateManifest(manifest: Manifest): Manifest;
export declare function packRequest(op: any): any;
export declare function validateOperationReceipt(row: any, receipt: any, transaction: any): any;
