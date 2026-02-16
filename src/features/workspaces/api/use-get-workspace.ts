import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/rpc";
interface UseGetSingleWorkspaceProps {
  workspaceId: string;
}
export const UseGetSingleWorkspace = ({
  workspaceId
}: UseGetSingleWorkspaceProps) => {
  const query = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const response = await client.api.workspace[":workspaceId"].$get({
        param: { workspaceId }
      });
      if (!response.ok) {
        throw new Error("Failed to fetch workspace");
      }
      const { data } = await response.json();
      return data;
    }
  });
  return query;
};
