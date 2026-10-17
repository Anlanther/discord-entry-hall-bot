import { Guild } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { pruneUnverifiedMembers } from "./prune-service";

const ROLE_ID = "unverified-role";

interface MemberSpec {
  tag: string;
  hasRole: boolean;
  joinedDaysAgo: number | null;
  kickRejectsWith?: Error;
}

function createGuild(specs: MemberSpec[]): {
  guild: Guild;
  kicks: ReturnType<typeof vi.fn>[];
} {
  const kicks: ReturnType<typeof vi.fn>[] = [];
  const members = specs.map((spec) => {
    const kick = vi.fn(async () => {
      if (spec.kickRejectsWith) throw spec.kickRejectsWith;
    });
    kicks.push(kick);
    return {
      user: { tag: spec.tag },
      roles: { cache: { has: (id: string) => spec.hasRole && id === ROLE_ID } },
      joinedTimestamp:
        spec.joinedDaysAgo === null
          ? null
          : Date.now() - spec.joinedDaysAgo * 24 * 60 * 60 * 1000,
      kick,
    };
  });

  const guild = {
    members: {
      fetch: vi.fn(async () => undefined),
      cache: new Map(members.map((m, i) => [String(i), m])),
    },
  } as unknown as Guild;

  return { guild, kicks };
}

describe("pruneUnverifiedMembers", () => {
  it("kicks only unverified members who joined before the cutoff", async () => {
    const { guild, kicks } = createGuild([
      { tag: "old#1", hasRole: true, joinedDaysAgo: 3 },
      { tag: "new#2", hasRole: true, joinedDaysAgo: 0 },
      { tag: "verified#3", hasRole: false, joinedDaysAgo: 5 },
      { tag: "null#4", hasRole: true, joinedDaysAgo: null },
    ]);

    const summary = await pruneUnverifiedMembers(guild, ROLE_ID, "admin#1");

    expect(summary).toEqual({ total: 1, kicked: 1, failed: 0 });
    expect(kicks[0]).toHaveBeenCalledOnce();
    expect(kicks[1]).not.toHaveBeenCalled();
    expect(kicks[2]).not.toHaveBeenCalled();
    expect(kicks[3]).not.toHaveBeenCalled();
  });

  it("returns a zero summary when nobody matches", async () => {
    const { guild } = createGuild([
      { tag: "new#1", hasRole: true, joinedDaysAgo: 0 },
    ]);

    const summary = await pruneUnverifiedMembers(guild, ROLE_ID, "admin#1");

    expect(summary).toEqual({ total: 0, kicked: 0, failed: 0 });
  });

  it("counts failures without aborting the remaining kicks", async () => {
    const { guild, kicks } = createGuild([
      {
        tag: "fail#1",
        hasRole: true,
        joinedDaysAgo: 4,
        kickRejectsWith: new Error("hierarchy"),
      },
      { tag: "ok#2", hasRole: true, joinedDaysAgo: 4 },
    ]);

    const summary = await pruneUnverifiedMembers(guild, ROLE_ID, "admin#1");

    expect(summary).toEqual({ total: 2, kicked: 1, failed: 1 });
    expect(kicks[0]).toHaveBeenCalledOnce();
    expect(kicks[1]).toHaveBeenCalledOnce();
  });
});
