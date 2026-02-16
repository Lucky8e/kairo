import { createSessionClient } from "@/lib/appwrite";
import { getMember } from "../members/utils";
import { DATABASE_ID, PROJECTS_ID } from "@/config";
import { Project } from "./types";

interface GetProjectProps {
  projectId: string;
}
export const getProject = async ({ projectId }: GetProjectProps) => {
  const { account, tables } = await createSessionClient();

  const user = await account.get();
  const userId = user.$id;

  const project = await tables.getRow<Project>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_ID,
    rowId: projectId
  });

  const workspaceId = project.workspaceId;
  /* check if user can access the workspace */
  const member = await getMember({ workspaceId, userId, tables });
  if (!member) {
    throw new Error("Unauthorized Access");
  }
  /* check if user can access the workspace */

  return project;
};
