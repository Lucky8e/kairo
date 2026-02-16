import { Card, CardContent } from "@/components/ui/card";
import { UseGetMembers } from "@/features/members/api/use-get-members";
import { UseGetProjects } from "@/features/projects/api/use-get-projects";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspaceId";
import { Loader } from "lucide-react";
import { UseGetTask } from "../api/use-get-task";
import EditTaskForm from "./edit-task-form";

interface EditTaskFormWrapperProps {
  onCancel: () => void;
  id: string;
}

const EditTaskFormWrapper = ({ onCancel, id }: EditTaskFormWrapperProps) => {
  const workspaceId = useWorkspaceId();
  const { data: projects, isLoading: isLoadingProjects } = UseGetProjects({
    workspaceId
  });

  const { data: initialValues, isLoading: isLoadingTask } = UseGetTask({
    taskId: id
  });

  const { data: members, isLoading: isLoadingMembers } = UseGetMembers({
    workspaceId
  });

  const projectOptions = projects?.rows.map((project) => ({
    id: project.$id,
    name: project.name,
    imageUrl: project.imageUrl
  }));
  const membersOptions = members?.rows.map((member) => ({
    id: member.$id,
    name: member.name
  }));

  const isLoading = isLoadingMembers || isLoadingProjects || isLoadingTask;

  if (isLoading) {
    return (
      <Card className="w-full h-[714px] border-none shadow-none">
        <CardContent className="flex items-center justify-center h-full">
          <Loader className="size-5 animate-spin text-muted-foreground " />
        </CardContent>
      </Card>
    );
  }

  if (!initialValues) {
    return null;
  }

  return (
    <div>
      <EditTaskForm
        onCancel={onCancel}
        membersOptions={membersOptions ?? []}
        projectOptions={projectOptions ?? []}
        initialValues={initialValues}
      />
    </div>
  );
};
export default EditTaskFormWrapper;
