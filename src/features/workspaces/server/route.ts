import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { createWorkSpaceSchema, updateWorkspaceSchema } from "../schema";
import { sessionMiddleware } from "@/lib/session-middleware";
import {
  DATABASE_ID,
  IMAGES_BUCKET_ID,
  MEMBERS_ID,
  TASKS_ID,
  WORKSPACE_ID
} from "@/config";
import { ID, Query } from "node-appwrite";
import { tablesMiddleware } from "@/lib/tableMiddleware";
import { MemberRole } from "@/features/members/types";
import { generateInviteCode } from "@/lib/utils";
import { getMember } from "@/features/members/utils";
import z from "zod";
import { Workspace } from "../types";
import { endOfMonth, startOfMonth, subMonths } from "date-fns";
import { TaskStatus } from "@/features/tasks/types";

const app = new Hono()
  .get("/", sessionMiddleware, tablesMiddleware, async (c) => {
    const user = c.get("user");
    const tables = c.get("tables");

    const members = await tables.listRows({
      databaseId: DATABASE_ID,
      tableId: MEMBERS_ID,
      queries: [Query.equal("userId", user.$id)]
    });

    if (members.rows.length === 0) {
      return c.json({
        data: {
          rows: []
        }
      });
    }

    const workspaceIds = members.rows.map((member) => member.workspaceId);

    const workspaces = await tables.listRows({
      databaseId: DATABASE_ID,
      tableId: WORKSPACE_ID,
      queries: [
        Query.orderDesc("$createdAt"),
        Query.contains("$id", workspaceIds)
      ]
    });
    return c.json({ data: workspaces });
  })
  .post(
    "/",
    zValidator("form", createWorkSpaceSchema),
    sessionMiddleware,
    tablesMiddleware,
    async (c) => {
      const tables = c.get("tables");
      const storage = c.get("storage");

      const user = c.get("user");
      const { name, image } = c.req.valid("form");

      let uploadedImageUrl: string | undefined;

      if (image && typeof image !== "string") {
        const file = await storage.createFile({
          bucketId: IMAGES_BUCKET_ID,
          fileId: ID.unique(),
          file: image
        });
        // const arrayBuffer = await storage.getFilePreview({
        //   bucketId: IMAGES_BUCKET_ID,
        //   fileId: file.$id
        // });
        // uploadedImageUrl = `data:image/png;base64,${Buffer.from(
        //   arrayBuffer
        // ).toString("base64")}`;
        // uploadedImageUrl = file.$id;
        // 2. Construct the URL manually as a string
        uploadedImageUrl = `${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/storage/buckets/${process.env.NEXT_PUBLIC_APPWRITE_IMAGES_BUCKET}/files/${file.$id}/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT}`;
        console.log(uploadedImageUrl);
      }
      const inviteCode = generateInviteCode(8);
      const workspace = await tables.createRows({
        databaseId: DATABASE_ID,
        tableId: WORKSPACE_ID,
        rows: [
          {
            name: name,
            userId: user.$id,
            imageUrl: uploadedImageUrl,
            inviteCode: inviteCode
          }
        ]
      });

      const workspaceRow = workspace.rows[0];
      const workspaceId = workspaceRow.$id;
      await tables.createRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        rows: [
          {
            userId: user.$id,
            workspaceId: workspaceId,
            role: MemberRole.ADMIN
          }
        ]
      });

      return c.json({ data: workspace });
    }
  )
  .patch(
    "/:workspaceId",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("form", updateWorkspaceSchema),
    async (c) => {
      const storage = c.get("storage");
      const tables = c.get("tables");
      const user = c.get("user");
      const userId = user.$id;

      const { workspaceId } = c.req.param();
      const { name, image } = c.req.valid("form");

      const member = await getMember({ tables, userId, workspaceId });
      if (!member || member.role !== MemberRole.ADMIN) {
        return c.json({ error: "unauthorized" }, 401);
      }

      const data: Record<string, unknown> = { name };

      if (image && typeof image !== "string") {
        const file = await storage.createFile({
          bucketId: IMAGES_BUCKET_ID,
          fileId: ID.unique(),
          file: image
        });

        data.imageUrl = `${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/storage/buckets/${process.env.NEXT_PUBLIC_APPWRITE_IMAGES_BUCKET}/files/${file.$id}/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT}`;
      } else if (typeof image === "string") {
        data.imageUrl = image;
      }

      const workspace = await tables.updateRow({
        databaseId: DATABASE_ID,
        tableId: WORKSPACE_ID,
        rowId: workspaceId,
        data: data
      });
      return c.json({ data: workspace });
    }
  )
  .delete("/:workspaceId", sessionMiddleware, tablesMiddleware, async (c) => {
    const tables = c.get("tables");
    const user = c.get("user");
    const userId = user.$id;

    const { workspaceId } = c.req.param();

    const member = await getMember({
      tables,
      userId,
      workspaceId
    });

    if (!member || member.role !== MemberRole.ADMIN) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    /* to delete projects members tasks */
    await tables.deleteRow({
      databaseId: DATABASE_ID,
      tableId: WORKSPACE_ID,
      rowId: workspaceId
    });
    return c.json({ data: { $id: workspaceId } });
  })
  .post(
    "/:workspaceId/reset-invite-code",
    sessionMiddleware,
    tablesMiddleware,
    async (c) => {
      const tables = c.get("tables");
      const user = c.get("user");
      const userId = user.$id;

      const { workspaceId } = c.req.param();

      const member = await getMember({
        tables,
        userId,
        workspaceId
      });

      if (!member || member.role !== MemberRole.ADMIN) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const inviteCode = generateInviteCode(8);
      const workspace = await tables.updateRow({
        databaseId: DATABASE_ID,
        tableId: WORKSPACE_ID,
        rowId: workspaceId,
        data: {
          inviteCode: inviteCode
        }
      });
      return c.json({ data: workspace });
    }
  )
  .post(
    "/:workspaceId/join",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("json", z.object({ code: z.string() })),
    async (c) => {
      const { workspaceId } = c.req.param();
      const { code } = c.req.valid("json");

      const tables = c.get("tables");

      const user = c.get("user");
      const userId = user.$id;

      const member = await getMember({
        tables,
        userId,
        workspaceId
      });
      /* Check if the user is already a member of the workspace */
      if (member) {
        return c.json({ error: "Already a member" }, 400);
      }
      const workspace = await tables.getRow<Workspace>({
        databaseId: DATABASE_ID,
        tableId: WORKSPACE_ID,
        rowId: workspaceId
      });

      if (workspace.inviteCode !== code) {
        return c.json({ error: "Invalid Invite Code" }, 400);
      }
      await tables.createRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_ID,
        rowId: ID.unique(),
        data: {
          userId: user.$id,
          workspaceId: workspaceId,
          role: MemberRole.MEMBER
        }
      });
      return c.json({ data: workspace });
    }
  )
  .get("/:workspaceId", sessionMiddleware, tablesMiddleware, async (c) => {
    const user = c.get("user");
    const tables = c.get("tables");
    const { workspaceId } = c.req.param();

    const member = await getMember({ tables, workspaceId, userId: user.$id });

    if (!member) {
      return c.json({ error: "Unauthorized Access" }, 401);
    }

    const workspace = await tables.getRow<Workspace>({
      databaseId: DATABASE_ID,
      tableId: WORKSPACE_ID,
      rowId: workspaceId
    });
    return c.json({ data: workspace });
  })
  .get("/:workspaceId/info", sessionMiddleware, tablesMiddleware, async (c) => {
    const tables = c.get("tables");
    const { workspaceId } = c.req.param();

    const workspace = await tables.getRow<Workspace>({
      databaseId: DATABASE_ID,
      tableId: WORKSPACE_ID,
      rowId: workspaceId
    });
    return c.json({
      data: {
        $id: workspace.$id,
        name: workspace.name,
        imageUrl: workspace.imageUrl
      }
    });
  })
  .get(
    "/:workspaceId/analytics",
    sessionMiddleware,
    tablesMiddleware,
    async (c) => {
      const user = c.get("user");
      const tables = c.get("tables");
      const { workspaceId } = c.req.param();

      const workspace = await tables.getRow<Workspace>({
        databaseId: DATABASE_ID,
        tableId: WORKSPACE_ID,
        rowId: workspaceId
      });

      if (!workspace) {
        return c.json({ error: "Workspace not found" }, 404);
      }
      const member = await getMember({
        userId: user.$id,
        workspaceId: workspaceId,
        tables
      });
      if (!member) {
        return c.json({ error: "Unauthorized Access" }, 401);
      }
      const now = new Date();
      const thisMonthStart = startOfMonth(now);
      const thisMonthEnd = endOfMonth(now);
      const lastMonthStart = startOfMonth(subMonths(now, 1));
      const lastMonthEnd = endOfMonth(subMonths(now, 1));

      //-----------------------------Fetching Current months Tasks------------------------------//
      const thisMonthTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });
      //----------------------------Fetching last months Tasks----------------------------------//
      const lastMonthTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.greaterThanEqual("$createdAt", lastMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", lastMonthEnd.toISOString())
        ]
      });
      const taskCount = thisMonthTasks.total;
      const taskDifference = taskCount - lastMonthTasks.total;

      //-----------------------------Fetching Current month assigned Tasks------------------------------//
      const thisMonthAssignedTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.equal("assigneeId", member.$id),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });

      //-----------------------------Fetching last month assigned Tasks------------------------------//

      const lastMonthAssignedTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.equal("assigneeId", member.$id),
          Query.greaterThanEqual("$createdAt", lastMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", lastMonthEnd.toISOString())
        ]
      });

      const assignedTaskCount = thisMonthAssignedTasks.total;
      const assignedTaskDifference =
        assignedTaskCount - lastMonthAssignedTasks.total;

      //-----------------------------Fetching Current month incomplete Tasks------------------------------//
      const thisMonthIncompleteTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.notEqual("status", TaskStatus.DONE),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });

      //-----------------------------Fetching last month incomplete Tasks------------------------------//

      const lastMonthIncompleteTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.notEqual("status", TaskStatus.DONE),
          Query.greaterThanEqual("$createdAt", lastMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", lastMonthEnd.toISOString())
        ]
      });
      const incompleteTaskCount = thisMonthIncompleteTasks.total;
      const incompleteTaskDifference =
        incompleteTaskCount - lastMonthIncompleteTasks.total;

      //-----------------------------Fetching Current month complete Tasks------------------------------//
      const thisMonthCompletedTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.equal("status", TaskStatus.DONE),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });

      //-----------------------------Fetching last month complete Tasks------------------------------//

      const lastMonthCompletedTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.equal("status", TaskStatus.DONE),
          Query.greaterThanEqual("$createdAt", lastMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", lastMonthEnd.toISOString())
        ]
      });
      const completedTaskCount = thisMonthCompletedTasks.total;
      const completedTaskDifference =
        completedTaskCount - lastMonthCompletedTasks.total;

      //-----------------------------Fetching Current month overdue Tasks------------------------------//
      const thisMonthOverdueTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.notEqual("status", TaskStatus.DONE),
          Query.lessThan("dueDate", now.toISOString()),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });

      //-----------------------------Fetching last month overdue Tasks------------------------------//

      const lastMonthOverdueTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.notEqual("status", TaskStatus.DONE),
          Query.lessThan("dueDate", now.toISOString()),
          Query.greaterThanEqual("$createdAt", lastMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", lastMonthEnd.toISOString())
        ]
      });
      const overdueTaskCount = thisMonthOverdueTasks.total;
      const overdueTaskDifference =
        overdueTaskCount - lastMonthOverdueTasks.total;

      return c.json({
        data: {
          taskCount,
          taskDifference,
          assignedTaskCount,
          assignedTaskDifference,
          completedTaskCount,
          completedTaskDifference,
          incompleteTaskCount,
          incompleteTaskDifference,
          overdueTaskCount,
          overdueTaskDifference
        }
      });
    }
  );

export default app;
