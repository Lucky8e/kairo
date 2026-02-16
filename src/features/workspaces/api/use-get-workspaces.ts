import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/rpc";
import { Workspace } from "../types";

export const UseGetWorkspace = () => {
  const query = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const response = await client.api.workspace.$get();
      if (!response.ok) {
        throw new Error("Failed to fetch workspaces");
      }
      const { data } = await response.json();
      return data as { rows: Workspace[]; total: number };
    }
  });
  return query;
};
