// Read-only quest runtime: quest-node prototypes and the ScenarioManager's running quests.
// Static analysis 2026-11-19 (2b1aeebf-b954000 build), from XStartQuestNodeBySID's native thunk 0x1466b804a:
// - impl 0x146b4b530 checks the node SID in the global quest-node prototype map (exe+0xad80830), then calls
//   ScenarioManager::StartNode (0x146bed16e) on the ScenarioManager singleton (exe+0xa2c8610).
// - prototype lookup 0x14222d756: TSet at exe+0xad80830, 0x18-byte elements {int32 SID, pad, Prototype*, hashNext,
//   hashIndex}; prototype+0x18 = owning quest SID index (read by 0x1425a7118).
// - ScenarioManager+0x340: running quests, TSet with 0x118-byte elements keyed by the quest SID index (lookup
//   0x14050256a: data @+0, num @+0x10, numFree @+0x3c, hash inline @+0x40 / heap @+0x48, hash size @+0x50,
//   element hashNext @+0x110).
// - quest element +0x10: TMap<node SID, NodeRuntime*> (0x18 stride). StartNode relaunches a node found here and
//   queues one that is not (ScenarioManager+0x580); XExcludeQuestNode (0x1405026d2) calls the runtime's vfunc
//   +0x30, removes it from this map and adds the SID to the set at element +0x60 (0xc stride). So +0x10 = nodes
//   with a live runtime (active), +0x60 = excluded nodes.
// All hash keys are SID indices and the bucket is key & (hashSize-1). No launch counter was found.
import type { Bridge } from "@nodebridge/runtime";
import { getBuildId, getExeBase, getObjectName, parseHex } from "@nodebridge/runtime";
import type { Zone } from "./zone.mts";

interface QuestLayout {
  scenarioManager: number; // RVA of the ScenarioManager* slot in the game singleton table
  nodePrototypes: number; // RVA of the global quest-node prototype TSet
}

const LAYOUTS: Record<string, QuestLayout> = {
  "2b1aeebf-b954000": { scenarioManager: 0xa2c8610, nodePrototypes: 0xad80830 },
};

/** TSet field offsets relative to the set's base. */
interface SetShape {
  data: number;
  num: number;
  flagsInline: number;
  flagsHeap: number;
  numFree: number;
  hashInline: number;
  hashHeap: number;
  hashSize: number;
  stride: number;
  next: number; // element hashNextId
}
// Plain UE TSet (TSparseArray + TInlineAllocator<1> hash).
const STD = { data: 0, num: 8, flagsInline: 0x10, flagsHeap: 0x20, numFree: 0x34, hashInline: 0x38, hashHeap: 0x40, hashSize: 0x48 };
const PROTO_SET: SetShape = { ...STD, stride: 0x18, next: 0x10 };
const NODE_MAP: SetShape = { ...STD, stride: 0x18, next: 0x10 };
const EXCLUDED_SET: SetShape = { ...STD, stride: 0xc, next: 0x4 };
// The running-quest set has 8 more bytes after the data pointer (seen live: +8 pointed into the manager itself).
const QUEST_SET: SetShape = {
  data: 0, num: 0x10, flagsInline: 0x18, flagsHeap: 0x28, numFree: 0x3c, hashInline: 0x40, hashHeap: 0x48, hashSize: 0x50,
  stride: 0x118, next: 0x110,
};
const RUNNING_QUESTS = 0x340; // ScenarioManager
const Q = { nodes: 0x10, excluded: 0x60 }; // quest element
const P = { sid: 0xc, quest: 0x18 }; // quest-node prototype (+0xc is the prototype SID on unit prototypes; checked, not trusted)

const isHeapPtr = (p: number) => p > 0x10000 && p < 0x7fffffffffff;

export class Quests {
  private bridge: Bridge;
  private zone: Zone;
  constructor(bridge: Bridge, zone: Zone) {
    this.bridge = bridge;
    this.zone = zone;
  }

  private async read(a: number, n: number): Promise<Uint8Array | null> {
    const r = await this.bridge.game.readMemory(a, n);
    return r && "hex" in r ? parseHex(r.hex) : null;
  }
  private dv = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  private async i32(a: number) {
    const b = await this.read(a, 4);
    return b ? this.dv(b).getInt32(0, true) : null;
  }
  private async u64(a: number) {
    const b = await this.read(a, 8);
    return b ? Number(this.dv(b).getBigUint64(0, true)) : 0;
  }

  private async layout() {
    const build = await getBuildId(this.bridge);
    const L = LAYOUTS[build];
    if (!L) throw new Error(`no quest layout for game build ${build}`);
    return { L, base: await getExeBase(this.bridge) };
  }

  private async scenarioManager() {
    const { L, base } = await this.layout();
    const mgr = await this.u64(base + L.scenarioManager);
    if (!isHeapPtr(mgr)) throw new Error("ScenarioManager not created yet (load a save)");
    const name = await getObjectName(this.bridge, mgr);
    if (!name.startsWith("ScenarioManager_")) throw new Error(`singleton slot holds ${name}, not ScenarioManager`);
    return mgr;
  }

  /** Element address for key in a TSet, or 0. */
  private async lookup(set: number, S: SetShape, key: number): Promise<number> {
    const h = await this.read(set, S.hashSize + 4);
    if (!h) return 0;
    const v = this.dv(h);
    if (v.getInt32(S.num, true) === v.getInt32(S.numFree, true)) return 0;
    const data = Number(v.getBigUint64(S.data, true));
    const heap = Number(v.getBigUint64(S.hashHeap, true));
    const size = v.getInt32(S.hashSize, true);
    if (!isHeapPtr(data) || !(size > 0 && size <= 1 << 24 && (size & (size - 1)) === 0)) return 0;
    const buckets = heap ? heap : set + S.hashInline;
    let idx = await this.i32(buckets + (key & (size - 1)) * 4);
    for (let d = 0; idx != null && idx !== -1 && d < 4096; d++) {
      const e = data + idx * S.stride;
      const b = await this.read(e, S.stride);
      if (!b) return 0;
      const ev = this.dv(b);
      if (ev.getInt32(0, true) === key) return e;
      idx = ev.getInt32(S.next, true);
    }
    return 0;
  }

  /** Every live element (address and bytes) of a TSet. */
  private async elements(set: number, S: SetShape, max = 100000): Promise<Array<{ addr: number; b: Uint8Array }>> {
    const h = await this.read(set, S.hashSize + 4);
    if (!h) return [];
    const v = this.dv(h);
    const data = Number(v.getBigUint64(S.data, true));
    const num = v.getInt32(S.num, true);
    if (!isHeapPtr(data) || !(num > 0 && num <= max)) return [];
    const heapFlags = Number(v.getBigUint64(S.flagsHeap, true));
    const flags = isHeapPtr(heapFlags) ? await this.read(heapFlags, Math.ceil(num / 32) * 4) : h.subarray(S.flagsInline, S.flagsInline + 16);
    if (!flags) return [];
    const out: Array<{ addr: number; b: Uint8Array }> = [];
    const per = Math.max(1, Math.floor(4096 / S.stride));
    for (let i = 0; i < num; i += per) {
      const n = Math.min(per, num - i);
      const chunk = await this.read(data + i * S.stride, n * S.stride);
      if (!chunk) continue;
      for (let k = 0; k < n; k++) {
        const idx = i + k;
        if (!((flags[idx >> 3] >> (idx & 7)) & 1)) continue;
        out.push({ addr: data + idx * S.stride, b: chunk.subarray(k * S.stride, (k + 1) * S.stride) });
      }
    }
    return out;
  }

  private async sidIndex(name: string) {
    if (/^-?\d+$/.test(name)) return Number(name);
    return this.zone.findSid(name);
  }

  private async runningQuest(mgr: number, questSid: number) {
    return this.lookup(mgr + RUNNING_QUESTS, QUEST_SET, questSid);
  }

  private async nodeLists(elem: number) {
    const sidOf = async (i: number) => (await this.zone.sid(i)) ?? `#${i}`;
    const active = [];
    for (const { b } of await this.elements(elem + Q.nodes, NODE_MAP, 20000)) {
      const v = this.dv(b);
      active.push({ sid: await sidOf(v.getInt32(0, true)), runtime: "0x" + Number(v.getBigUint64(8, true)).toString(16) });
    }
    const excluded = [];
    for (const { b } of await this.elements(elem + Q.excluded, EXCLUDED_SET, 20000)) excluded.push(await sidOf(this.dv(b).getInt32(0, true)));
    return { active, excluded };
  }

  /** GET /quest/node?sid= */
  async node(name: string) {
    const { L, base } = await this.layout();
    const t0 = Date.now();
    const idx = await this.sidIndex(name);
    if (idx == null) return { sid: name, exists: false, reason: "SID not in the SID table (no loaded cfg declares it)", ms: Date.now() - t0 };
    const pe = await this.lookup(base + L.nodePrototypes, PROTO_SET, idx);
    if (!pe) return { sid: name, sidIndex: idx, exists: false, reason: "SID is interned but is not a quest-node prototype", ms: Date.now() - t0 };
    const proto = await this.u64(pe + 8);
    const pb = isHeapPtr(proto) ? await this.read(proto, 0x20) : null;
    const questIdx = pb ? this.dv(pb).getInt32(P.quest, true) : null;
    const protoSid = pb ? this.dv(pb).getInt32(P.sid, true) : null;
    const quest = questIdx != null ? await this.zone.sid(questIdx) : null;
    const out: Record<string, unknown> = {
      sid: name,
      sidIndex: idx,
      exists: true,
      prototype: "0x" + proto.toString(16),
      prototypeSidMatches: protoSid === idx,
      quest,
      questSidIndex: questIdx,
    };
    if (questIdx == null) return { ...out, ms: Date.now() - t0 };
    const mgr = await this.scenarioManager();
    const qe = await this.runningQuest(mgr, questIdx);
    out.questRunning = !!qe;
    if (qe) {
      const ne = await this.lookup(qe + Q.nodes, NODE_MAP, idx);
      out.active = !!ne;
      if (ne) {
        const rt = await this.u64(ne + 8);
        const vt = isHeapPtr(rt) ? await this.u64(rt) : 0;
        out.runtime = "0x" + rt.toString(16);
        out.runtimeVtableRva = vt ? "0x" + (vt - base).toString(16) : null;
      }
      out.excluded = !!(await this.lookup(qe + Q.excluded, EXCLUDED_SET, idx));
    }
    out.launchCount = null; // no counter located in the runtime structures yet
    return { ...out, ms: Date.now() - t0 };
  }

  /** GET /quest?sid= : running state and active/excluded node SIDs. */
  async quest(name: string) {
    const t0 = Date.now();
    const idx = await this.sidIndex(name);
    if (idx == null) return { sid: name, running: false, reason: "SID not in the SID table; try /quests?q=", ms: Date.now() - t0 };
    const mgr = await this.scenarioManager();
    const qe = await this.runningQuest(mgr, idx);
    if (!qe) return { sid: name, sidIndex: idx, running: false, ms: Date.now() - t0 };
    const { active, excluded } = await this.nodeLists(qe);
    return { sid: name, sidIndex: idx, running: true, record: "0x" + qe.toString(16), active, excluded, ms: Date.now() - t0 };
  }

  /** GET /quests?q= : running quest SIDs, optionally filtered by substring. */
  async running(q?: string, limit = 1000) {
    const t0 = Date.now();
    const mgr = await this.scenarioManager();
    const needle = q?.toLowerCase();
    const all = await this.elements(mgr + RUNNING_QUESTS, QUEST_SET, 20000);
    const items: string[] = [];
    for (const { b } of all) {
      const sid = (await this.zone.sid(this.dv(b).getInt32(0, true))) ?? `#${this.dv(b).getInt32(0, true)}`;
      if (needle && !sid.toLowerCase().includes(needle)) continue;
      items.push(sid);
      if (items.length >= limit) break;
    }
    return { total: all.length, matched: items.length, items: items.sort(), ms: Date.now() - t0 };
  }
}
