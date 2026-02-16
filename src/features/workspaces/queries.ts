"use server";
import { Query } from "node-appwrite";
import { DATABASE_ID, MEMBERS_ID, WORKSPACE_ID } from "@/config";
import { createSessionClient } from "@/lib/appwrite";

export const getWorkspaces = async () => {
  const { account, tables } = await createSessionClient();

  const user = await account.get();

  const members = await tables.listRows({
    databaseId: DATABASE_ID,
    tableId: MEMBERS_ID,
    queries: [Query.equal("userId", user.$id)]
  });

  if (members.rows.length === 0) {
    return {
      rows: [],
      total: 0
    };
  }

  const workspaceIds = members.rows.map((member) => member.workspaceId);

  const workspaces = await tables.listRows({
    databaseId: DATABASE_ID,
    tableId: WORKSPACE_ID,
    queries: [Query.orderDesc("$createdAt"), Query.equal("$id", workspaceIds)]
  });
  return workspaces;
};
