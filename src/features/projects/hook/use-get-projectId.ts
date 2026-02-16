import { useParams } from "next/navigation";

const useGetProjectId = () => {
  const param = useParams();
  return param.projectId as string;
};
export default useGetProjectId;
