import { beforeEach, describe, expect, it } from "vitest";
import { ROLES } from "../config/constants";
import { resetVerificationGuard, verifyMessage } from "./verification-service";
import { createMockMember, createMockMessage } from "../test/factories";

const VALID_CONTENT = [
  "Hi I'm a woman looking to join",
  "I found this place through google",
  "My instagram is @testuser",
  "Looking forward to chatting",
].join("\n");

const INVALID_CONTENT = "hello i like pizza";

const BOT_MEMBER = (() => {
  const member = {
    permissions: { has: () => true },
  };
  return {
    ...member,
    guild: { members: { me: member } },
  };
})() as unknown as Parameters<typeof verifyMessage>[1];

describe("verifyMessage", () => {
  beforeEach(() => {
    resetVerificationGuard();
  });

  it("passes a valid message and assigns the verified role", async () => {
    const member = createMockMember({
      id: "u1",
      roleIds: [ROLES.UNVERIFIED],
    });
    const { message } = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u1",
      username: "alice",
      guild: { members: { fetch: async () => member.member } },
    });

    const outcome = await verifyMessage(message, BOT_MEMBER);

    expect(outcome.status).toBe("passed");
    expect(member.add).toHaveBeenCalledWith(ROLES.VERIFIED);
    expect(member.remove).toHaveBeenCalledWith(ROLES.UNVERIFIED);
    expect(outcome.deleted).toBe(true);
  });

  it("fails a message that does not meet the requirements and deletes it", async () => {
    const { message, delete: del } = createMockMessage({
      content: INVALID_CONTENT,
      username: "bob",
    });

    const outcome = await verifyMessage(message, BOT_MEMBER);

    expect(outcome.status).toBe("failed");
    expect(outcome.user).toHaveProperty("reason");
    expect((outcome.user as { reason: string }).reason).toContain(
      "missing source",
    );
    expect(del).toHaveBeenCalledOnce();
    expect(outcome.deleted).toBe(true);
  });

  it("skips a user who is already verified without assigning roles again", async () => {
    const already = createMockMember({
      id: "u2",
      roleIds: [ROLES.VERIFIED, ROLES.UNVERIFIED],
    });
    const { message } = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u2",
      username: "carol",
      guild: {
        members: { fetch: async () => already.member },
      },
    });

    const outcome = await verifyMessage(message, BOT_MEMBER);

    expect(outcome.status).toBe("skipped");
    expect(already.add).not.toHaveBeenCalled();
    expect(already.remove).not.toHaveBeenCalled();
    expect(outcome.deleted).toBe(true);
  });

  it("never announces a verified user twice when run concurrently (race guard)", async () => {
    const member = createMockMember({
      id: "u3",
      roleIds: [ROLES.UNVERIFIED],
    });
    const guild = { members: { fetch: async () => member.member } };

    const first = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u3",
      username: "dana",
      guild,
    }).message;
    const second = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u3",
      username: "dana",
      guild,
    }).message;

    const results = await Promise.all([
      verifyMessage(first, BOT_MEMBER),
      verifyMessage(second, BOT_MEMBER),
    ]);

    const passed = results.filter((r) => r.status === "passed");
    const skipped = results.filter((r) => r.status === "skipped");

    expect(passed).toHaveLength(1);
    expect(skipped).toHaveLength(1);
    expect(member.add).toHaveBeenCalledTimes(1);
    expect(member.remove).toHaveBeenCalledTimes(1);
  });

  it("does not verify twice when the role cache lags behind the assignment", async () => {
    // discord.js updates the member role cache asynchronously.
    const member = createMockMember({
      id: "u7",
      roleIds: [ROLES.UNVERIFIED],
      updateRoleCache: false,
    });
    const guild = { members: { fetch: async () => member.member } };

    const first = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u7",
      username: "holly",
      guild,
    }).message;
    const second = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u7",
      username: "holly",
      guild,
    }).message;

    const firstOutcome = await verifyMessage(first, BOT_MEMBER);
    const secondOutcome = await verifyMessage(second, BOT_MEMBER);

    expect(firstOutcome.status).toBe("passed");
    expect(secondOutcome.status).toBe("skipped");
    expect(member.add).toHaveBeenCalledTimes(1);
    expect(member.remove).toHaveBeenCalledTimes(1);
  });

  it("fails when the role assignment throws", async () => {
    const member = createMockMember({
      id: "u4",
      roleIds: [ROLES.UNVERIFIED],
      addRejectsWith: new Error("missing permissions"),
    });
    const { message } = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u4",
      username: "erin",
      guild: { members: { fetch: async () => member.member } },
    });

    const outcome = await verifyMessage(message, BOT_MEMBER);

    expect(outcome.status).toBe("failed");
    expect((outcome.user as { reason: string }).reason).toBe(
      "failed to assign roles",
    );
  });

  it("fails when the member cannot be fetched", async () => {
    const { message } = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u5",
      username: "frank",
      guild: { members: { fetch: async () => null } },
    });

    const outcome = await verifyMessage(message, BOT_MEMBER);

    expect(outcome.status).toBe("failed");
    expect((outcome.user as { reason: string }).reason).toBe(
      "could not fetch member",
    );
  });

  it("does not abort when deleting a message fails", async () => {
    const member = createMockMember({
      id: "u6",
      roleIds: [ROLES.UNVERIFIED],
    });
    const mock = createMockMessage({
      content: VALID_CONTENT,
      authorId: "u6",
      username: "gina",
      guild: { members: { fetch: async () => member.member } },
    });
    mock.rejectsDeleteWith(new Error("unknown message"));

    const outcome = await verifyMessage(mock.message, BOT_MEMBER);

    expect(outcome.status).toBe("passed");
    expect(outcome.deleted).toBe(false);
  });
});
