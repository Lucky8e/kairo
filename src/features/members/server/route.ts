import { createAdminClient } from "@/lib/appwrite";
import { sessionMiddleware } from "@/lib/session-middleware";
import { tablesMiddleware } from "@/lib/tableMiddleware";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import z from "zod";
import { getMember } from "../utils";
import { DATABASE_ID, MEMBERS_ID } from "@/config";
import { Query } from "node-appwrite";
import { Member, MemberRole } from "../types";

const app = new Hono()
  .get(
    "/",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("query", z.object({ workspaceId: z.string() })),
    async (c) => {
      const { users } = await createAdminClient();
      const tables = c.get("tables");
      const user = c.get("user");
      const userId = user.$id;
      const { workspaceId } = c.req.valid("query");

      const member = await getMember({ tables, userId, workspaceId });
      if (!member) {
        return c.json({ error: "Unauthorized Access" }, 401);
      }

      const members = await tables.listRows<Member>({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        queries: [Query.equal("workspaceId", workspaceId)]
      });
      const populatedMembers = await Promise.all(
        members.rows.map(async (member) => {
          const user = await users.get(member.userId);
          return {
            ...member,
            name: user.name || user.email,
            email: user.email
          };
        })
      );

      return c.json({
        data: {
          ...members,
          rows: populatedMembers
        }
      });
    }
  )
  .delete("/:memberId", sessionMiddleware, tablesMiddleware, async (c) => {
    const { memberId } = c.req.param();
    const tables = c.get("tables");
    const user = c.get("user");
    const userId = user.$id;

    const memberToDelete = await tables.getRow({
      databaseId: DATABASE_ID,
      tableId: MEMBERS_ID,
      rowId: memberId
    });

    const allMembersInWorkspace = await tables.listRows({
      databaseId: DATABASE_ID,
      tableId: MEMBERS_ID,
      queries: [Query.equal("workspaceId", memberToDelete.workspaceId)]
    });

    const member = await getMember({
      tables,
      userId,
      workspaceId: memberToDelete.workspaceId
    });
    console.log(member?.userId);
    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (member.id !== memberToDelete.$id && member.role !== MemberRole.ADMIN) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    if (allMembersInWorkspace.total === 1) {
      return c.json({ error: "Cannot delete the only member" }, 400);
    }
    await tables.deleteRow({
      databaseId: DATABASE_ID,
      tableId: MEMBERS_ID,
      rowId: member.$id
    });

    return c.json({ data: { $id: memberToDelete.$id } });
  })
  .patch(
    "/:memberId",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("json", z.object({ role: z.enum(MemberRole) })),
    async (c) => {
      const { memberId } = c.req.param();
      const tables = c.get("tables");
      const user = c.get("user");
      const userId = user.$id;
      const role = c.req.valid("json");

      const memberToUpdate = await tables.getRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        rowId: memberId
      });

      const allMembersInWorkspace = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        queries: [Query.equal("workspaceId", memberToUpdate.workspaceId)]
      });

      const member = await getMember({
        tables,
        userId,
        workspaceId: memberToUpdate.workspaceId
      });
      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      if (member.role !== MemberRole.ADMIN) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      if (allMembersInWorkspace.total === 1) {
        return c.json({ error: "Cannot downgrade the only member" }, 400);
      }
      await tables.updateRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        rowId: member.$id,
        data: {
          role: role
        }
      });

      return c.json({ data: { $id: memberToUpdate.$id } });
    }
  );
export default app;
