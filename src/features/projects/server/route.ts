import { DATABASE_ID, IMAGES_BUCKET_ID, PROJECTS_ID, TASKS_ID } from "@/config";
import {
  createProjectSchema,
  updateProjectSchema
} from "@/features/projects/schema";
import { getMember } from "@/features/members/utils";
import { sessionMiddleware } from "@/lib/session-middleware";
import { tablesMiddleware } from "@/lib/tableMiddleware";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { ID, Query } from "node-appwrite";
import z from "zod";
import { Project } from "../types";
import { endOfMonth, startOfMonth, subMonths } from "date-fns";
import { TaskStatus } from "@/features/tasks/types";

const app = new Hono()
  .get(
    "/",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("query", z.object({ workspaceId: z.string() })),
    async (c) => {
      const user = c.get("user");
      const userId = user.$id;
      const tables = c.get("tables");

      const { workspaceId } = c.req.valid("query");

      const member = await getMember({ tables, userId, workspaceId });
      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const projects = await tables.listRows<Project>({
        databaseId: DATABASE_ID,
        tableId: PROJECTS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.orderDesc("$createdAt")
        ]
      });

      return c.json({ data: projects });
    }
  )
  .post(
    "/",
    zValidator("form", createProjectSchema),
    sessionMiddleware,
    tablesMiddleware,

    async (c) => {
      console.log("POST HIT");

      const tables = c.get("tables");
      const storage = c.get("storage");

      const user = c.get("user");
      const userId = user.$id;
      const { name, image, workspaceId } = c.req.valid("form");

      const member = await getMember({ tables, workspaceId, userId });

      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      let uploadedImageUrl: string | undefined;

      if (image && typeof image !== "string") {
        const file = await storage.createFile({
          bucketId: IMAGES_BUCKET_ID,
          fileId: ID.unique(),
          file: image
        });
        uploadedImageUrl = `${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/storage/buckets/${process.env.NEXT_PUBLIC_APPWRITE_IMAGES_BUCKET}/files/${file.$id}/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT}`;
        console.log(uploadedImageUrl);
      }

      const project = await tables.createRows({
        databaseId: DATABASE_ID,
        tableId: PROJECTS_ID,

        rows: [
          {
            name: name,
            imageUrl: uploadedImageUrl,
            workspaceId: workspaceId
          }
        ]
      });
      return c.json({ data: project });
    }
  )
  .patch(
    "/:projectId",
    sessionMiddleware,
    tablesMiddleware,
    zValidator("form", updateProjectSchema),
    async (c) => {
      const storage = c.get("storage");
      const tables = c.get("tables");
      const user = c.get("user");
      const userId = user.$id;

      const { projectId } = c.req.param();
      const { name, image } = c.req.valid("form");

      const existingProject = await tables.getRow<Project>({
        databaseId: DATABASE_ID,
        tableId: PROJECTS_ID,
        rowId: projectId
      });

      const member = await getMember({
        tables,
        userId,
        workspaceId: existingProject.workspaceId
      });
      if (!member) {
        return c.json({ error: "unauthorized" }, 401);
      }

      const data: Partial<Project> = { name };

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

      const project = await tables.updateRow({
        databaseId: DATABASE_ID,
        tableId: PROJECTS_ID,
        rowId: projectId,
        data: data
      });
      return c.json({ data: project });
    }
  )
  .delete("/:projectId", sessionMiddleware, tablesMiddleware, async (c) => {
    const tables = c.get("tables");
    const user = c.get("user");
    const userId = user.$id;

    const { projectId } = c.req.param();

    const existingProject = await tables.getRow<Project>({
      databaseId: DATABASE_ID,
      tableId: PROJECTS_ID,
      rowId: projectId
    });

    const member = await getMember({
      tables,
      userId,
      workspaceId: existingProject.workspaceId
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    /* to delete projects tasks */
    await tables.deleteRow({
      databaseId: DATABASE_ID,
      tableId: PROJECTS_ID,
      rowId: projectId
    });
    return c.json({ data: { $id: existingProject.$id } });
  })
  .get("/:projectId", sessionMiddleware, tablesMiddleware, async (c) => {
    const user = c.get("user");
    const { projectId } = c.req.param();
    const tables = c.get("tables");

    const project = await tables.getRow<Project>({
      databaseId: DATABASE_ID,
      tableId: PROJECTS_ID,
      rowId: projectId
    });
    const member = await getMember({
      tables,
      workspaceId: project.workspaceId,
      userId: user.$id
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    return c.json({ data: project });
  })
  .get(
    "/:projectId/analytics",
    sessionMiddleware,
    tablesMiddleware,
    async (c) => {
      const user = c.get("user");
      const tables = c.get("tables");
      const { projectId } = c.req.param();

      const project = await tables.getRow<Project>({
        databaseId: DATABASE_ID,
        tableId: PROJECTS_ID,
        rowId: projectId
      });
      const member = await getMember({
        userId: user.$id,
        workspaceId: project.workspaceId,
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
          Query.equal("projectId", projectId),
          Query.greaterThanEqual("$createdAt", thisMonthStart.toISOString()),
          Query.lessThanEqual("$createdAt", thisMonthEnd.toISOString())
        ]
      });
      //----------------------------Fetching last months Tasks----------------------------------//
      const lastMonthTasks = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
          Query.equal("projectId", projectId),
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
