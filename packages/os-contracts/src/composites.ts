import { Type, type Static, type TSchema } from "@sinclair/typebox";

// UUID validation via pattern (avoids FormatRegistry instance mismatch across node_modules)
const UUID_PATTERN = "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$";

// ---------------------------------------------------------------- pure-JS sync SHA-256 (works in Node and browser)
// Based on the standard SHA-256 algorithm. Backend may override via setHashFn
// for native performance (node:crypto).
function sha256Pure(input: string): string {
  // Encode input as UTF-8 bytes
  const encoder = new TextEncoder();
  const data = encoder.encode(input);

  // SHA-256 constants
  const K: number[] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  // Initial hash values
  let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
  let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;

  // Pre-processing: pad message
  const bitLen = data.length * 8;
  const padded = new Uint8Array(Math.ceil((data.length + 9) / 64) * 64);
  padded.set(data);
  padded[data.length]! = 0x80;
  // Append length as 64-bit big-endian
  const view = new DataView(padded.buffer);
  // length high 32 bits (0 for messages < 2^32 bits)
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);

  // Process each 64-byte chunk
  for (let offset = 0; offset < padded.length; offset += 64) {
    const W: number[] = new Array(64);
    for (let i = 0; i < 16; i++) {
      W[i]! = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const w15 = W[i - 15]!;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const w2 = W[i - 2]!;
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      W[i]! = (W[i - 16]! + s0 + W[i - 7]! + s1) >>> 0;
    }

    let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i]! + W[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H0 = (H0 + a) >>> 0; H1 = (H1 + b) >>> 0; H2 = (H2 + c) >>> 0; H3 = (H3 + d) >>> 0;
    H4 = (H4 + e) >>> 0; H5 = (H5 + f) >>> 0; H6 = (H6 + g) >>> 0; H7 = (H7 + h) >>> 0;
  }

  return [H0, H1, H2, H3, H4, H5, H6, H7]
    .map((v) => v.toString(16).padStart(8, "0"))
    .join("");
}

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

// ---------------------------------------------------------------- crypto abstraction
let syncSha256: (input: string) => string = sha256Pure;

export function setHashFn(fn: (input: string) => string): void {
  syncSha256 = fn;
}

export function computeHash(input: string): string {
  return syncSha256(input);
}

// ---------------------------------------------------------------- branded types (zero runtime cost)
export type EntityUUID = string & { readonly __brand: "EntityUUID" };
export type Sha256Hash = string & { readonly __brand: "Sha256Hash" };
export type HLC = string & { readonly __brand: "HLC" };

export function asEntityUUID(v: string): EntityUUID {
  return v as EntityUUID;
}
export function asSha256Hash(v: string): Sha256Hash {
  return v as Sha256Hash;
}
export function asHLC(v: string): HLC {
  return v as HLC;
}

// ---------------------------------------------------------------- SyncMeta (version control + soft delete + origin)
export const SyncMetaSchema = Type.Object({
  uuid: Type.String({ pattern: UUID_PATTERN }),
  version: Type.Integer({ minimum: 1, default: 1 }),
  updatedAt: Type.Integer({ description: "Unix timestamp ms (LWW)" }),
  deletedAt: Type.Union([Type.Integer(), Type.Null()], { default: null }),
  origin: Type.Union([Type.Literal("client"), Type.Literal("server")]),
});
export type SyncMeta = Static<typeof SyncMetaSchema>;

// ---------------------------------------------------------------- HLC (Hybrid Logical Clock)
export const HLCSchema = Type.String({
  pattern: "^\\d{13}:\\d{4}:[a-zA-Z0-9_-]+$",
  description: "HLC format: <physicalMs>:<logicalCounter>:<nodeId>",
});
export type HLCT = Static<typeof HLCSchema>;

// ---------------------------------------------------------------- 5T proof envelope
export const FiveTProofSchema = Type.Object({
  uuid: Type.String({ pattern: UUID_PATTERN }),
  source_origin: Type.String({ minLength: 1 }),
  lineage_path: Type.Array(Type.String()),
  formula_ref: Type.Optional(Type.String()),
  payload_hash: Type.String({ pattern: "^[a-f0-9]{64}$" }),
});
export type FiveTProof = Static<typeof FiveTProofSchema>;

// ---------------------------------------------------------------- trustworthy schema factory
export function createTrustworthySchema<T extends TSchema>(
  entityName: string,
  payloadSchema: T,
) {
  const RawEnvelope = Type.Object({
    proof: FiveTProofSchema,
    payload: payloadSchema,
  });

  return Type.Transform(RawEnvelope)
    .Decode((envelope: any) => {
      const computedHash = computeHash(JSON.stringify(envelope.payload));
      if (computedHash !== envelope.proof.payload_hash) {
        throw new Error(
          `[5T-Integrity-Violation] ${entityName} (${envelope.proof.uuid}) hash mismatch: ` +
            `expected ${envelope.proof.payload_hash}, got ${computedHash}`,
        );
      }
      return Object.freeze({
        ...envelope,
        payload: Object.freeze(envelope.payload),
      });
    })
    .Encode((verified: any) => verified);
}

export type TrustworthyEnvelope<T> = {
  proof: FiveTProof;
  payload: T;
};

// ---------------------------------------------------------------- field-level CRDT delta factory
export function createFieldCrdtDelta<T extends TSchema>(baseSchema: T) {
  return Type.Object({
    uuid: Type.String({ pattern: UUID_PATTERN }),
    changes: Type.Partial(baseSchema),
    clocks: Type.Record(Type.String(), HLCSchema),
  });
}
export type FieldCrdtDelta<T> = {
  uuid: string;
  changes: Partial<T>;
  clocks: Record<string, string>;
};

// ---------------------------------------------------------------- soft-delete helper
export function markDeleted<T extends { deletedAt: number | null }>(
  entity: T,
  now: number = Date.now(),
): T {
  return { ...entity, deletedAt: now };
}

export function isDeleted<T extends { deletedAt: number | null }>(entity: T): boolean {
  return entity.deletedAt !== null;
}

// ---------------------------------------------------------------- Merkle root (sync, sorted leaf hashes)
export function computeMerkleRoot(hashes: string[]): string {
  if (hashes.length === 0) return computeHash("");
  let level = [...hashes].sort();
  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i]!;
      const right = i + 1 < level.length ? level[i + 1]! : level[i]!;
      next.push(computeHash(left + right));
    }
    level = next;
  }
  return level[0]!;
}

// ---------------------------------------------------------------- Standard Schema interface (v1)
export interface StandardSchemaV1<TInput = unknown, TOutput = TInput> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => { value: TOutput } | { issues: { message: string }[] };
  };
}

// ---------------------------------------------------------------- Result type (neverthrow-style, zero deps)
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}
export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

// ---------------------------------------------------------------- exhaustive match helper
export function assertNever(x: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(x)}`);
}

// ---------------------------------------------------------------- HLC utilities
export function createHLC(nodeId: string, physicalMs: number = Date.now(), logical: number = 0): HLC {
  const counter = String(logical).padStart(4, "0");
  return `${physicalMs}:${counter}:${nodeId}` as HLC;
}

export function parseHLC(hlc: string): { physicalMs: number; logical: number; nodeId: string } {
  const parts = hlc.split(":");
  return {
    physicalMs: Number(parts[0]),
    logical: Number(parts[1]),
    nodeId: parts[2]!,
  };
}

export function compareHLC(a: string, b: string): number {
  const pa = parseHLC(a);
  const pb = parseHLC(b);
  if (pa.physicalMs !== pb.physicalMs) return pa.physicalMs - pb.physicalMs;
  if (pa.logical !== pb.logical) return pa.logical - pb.logical;
  return pa.nodeId < pb.nodeId ? -1 : pa.nodeId > pb.nodeId ? 1 : 0;
}
