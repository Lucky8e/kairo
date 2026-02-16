import { Query, type TablesDB } from "node-appwrite";
import { DATABASE_ID, MEMBERS_ID } from "@/config";

interface GetMembersProps {
  workspaceId: string;
  userId: string;
  tables: TablesDB;
}

export const getMember = async ({
  workspaceId,
  userId,
  tables
}: GetMembersProps) => {
  const members = await tables.listRows({
    databaseId: DATABASE_ID,
    tableId: MEMBERS_ID,
    queries: [
      Query.equal("workspaceId", workspaceId),
      Query.equal("userId", userId)
    ]
  });
  return members.rows.length > 0 ? members.rows[0] : null;
};
