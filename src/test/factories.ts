import type { GuildMember, Message } from "discord.js";
import { vi } from "vitest";

/**
 * Minimal structural mocks for the discord.js objects the services touch.
 * Each factory accepts only the fields a given test actually needs.
 */

interface MockMessageOptions {
  id?: string;
  content: string;
  authorId?: string;
  username?: string;
  bot?: boolean;
  guild?: unknown;
}

export interface MockMessage {
  message: Message;
  delete: ReturnType<typeof vi.fn>;
  rejectsDeleteWith: (error: Error) => void;
}

export function createMockMessage(options: MockMessageOptions): MockMessage {
  const deleteFn = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const message = {
    id: options.id ?? "message-id",
    content: options.content,
    channelId: "monitor-channel",
    author: {
      id: options.authorId ?? "user-id",
      username: options.username ?? "testuser",
      bot: options.bot ?? false,
      createdAt: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
    },
    guild:
      options.guild === undefined
        ? { members: { fetch: vi.fn() } }
        : options.guild,
    delete: deleteFn,
  } as unknown as Message;

  return {
    message,
    delete: deleteFn,
    rejectsDeleteWith: (error: Error) => {
      deleteFn.mockRejectedValue(error);
    },
  };
}

interface MockMemberOptions {
  id?: string;
  roleIds?: string[];
  addRejectsWith?: Error;
  removeRejectsWith?: Error;
}

export interface MockMember {
  member: GuildMember;
  add: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  hasRole: (roleId: string) => boolean;
}

export function createMockMember(options: MockMemberOptions = {}): MockMember {
  const id = options.id ?? "user-id";
  const roles = new Set(options.roleIds ?? []);

  const add = vi.fn(async (roleId: string) => {
    if (options.addRejectsWith) throw options.addRejectsWith;
    roles.add(roleId);
  });
  const remove = vi.fn(async (roleId: string) => {
    if (options.removeRejectsWith) throw options.removeRejectsWith;
    roles.delete(roleId);
  });

  const roleCache = {
    has: (roleId: string) => roles.has(roleId),
  };

  const member = {
    id,
    roles: { add, remove, cache: roleCache },
  } as unknown as GuildMember;

  return {
    member,
    add,
    remove,
    hasRole: (roleId: string) => roles.has(roleId),
  };
}
