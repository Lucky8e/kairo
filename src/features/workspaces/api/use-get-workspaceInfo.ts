import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/rpc";
interface UseGetWorkspaceInfoProps {
  workspaceId: string;
}
export const UseGetWorkspaceInfo = ({
  workspaceId
}: UseGetWorkspaceInfoProps) => {
  const query = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const response = await client.api.workspace[":workspaceId"]["info"].$get({
        param: { workspaceId }
      });
      if (!response.ok) {
        throw new Error("Failed to fetch workspace info");
      }
      const { data } = await response.json();
      return data;
    }
  });
  return query;
};
