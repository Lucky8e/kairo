import { UseGetMembers } from "@/features/members/api/use-get-members";
import { UseGetProjects } from "@/features/projects/api/use-get-projects";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspaceId";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectSeparator,
  SelectValue
} from "@/components/ui/select";
import { FolderIcon, ListChecks, UserIcon } from "lucide-react";
import { TaskStatus } from "../types";
import { useTaskFilters } from "../hooks/use-task-filters";
import DatePicker from "@/components/date-picker";
import { Project } from "@/features/projects/types";
import { PopulatedMembers } from "@/features/members/types";

interface DataFilterProps {
  hideProjectsFilter?: boolean;
}

const DataFilters = ({ hideProjectsFilter }: DataFilterProps) => {
  const workspaceId = useWorkspaceId();
  const { data: projects, isLoading: isLoadingProjects } = UseGetProjects({
    workspaceId
  });
  const { data: members, isLoading: isLoadingMembers } = UseGetMembers({
    workspaceId
  });

  const [{ status, assigneeId, projectId, dueDate }, setFilters] =
    useTaskFilters();

  const isLoading = isLoadingProjects || isLoadingMembers;

  const projectOptions = projects?.rows.map((project: Project) => ({
    value: project.$id,
    label: project.name
  }));
  const membersOptions = members?.rows
    .filter((member: PopulatedMembers) => member.name)
    .map((member: PopulatedMembers) => ({
      value: member.$id,
      label: member.name
    }));

  const onStatusChange = (value: string) => {
    setFilters({ status: value === "all" ? null : (value as TaskStatus) });
  };
  const onAssigneeChange = (value: string) => {
    setFilters({ assigneeId: value === "all" ? null : (value as string) });
  };
  const onProjectChange = (value: string) => {
    setFilters({ projectId: value === "all" ? null : (value as string) });
  };

  if (isLoading) return null;

  return (
    <div className="flex flex-col lg:flex-row gap-2">
      {/* ------------------------------------Status Filtering------------------------------------ */}
      <Select
        defaultValue={status ?? undefined}
        onValueChange={(value) => {
          onStatusChange(value);
        }}
      >
        <SelectTrigger className="w-full lg:w-auto h-8">
          <div className="flex items-center pr-2">
            <ListChecks className="size-4 mr-2" />
            <SelectValue placeholder="All statuses" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Statuses</SelectItem>
          <SelectSeparator />
          <SelectItem value={TaskStatus.BACKLOG}>Backlog</SelectItem>
          <SelectItem value={TaskStatus.IN_PROGRESS}>In Progress</SelectItem>
          <SelectItem value={TaskStatus.IN_REVIEW}>In Review</SelectItem>
          <SelectItem value={TaskStatus.TODO}>Todo</SelectItem>
          <SelectItem value={TaskStatus.DONE}>Done</SelectItem>
        </SelectContent>
      </Select>
      {/* ------------------------------------AssigneeId Filtering------------------------------------ */}
      <Select
        defaultValue={assigneeId ?? undefined}
        onValueChange={(value) => {
          onAssigneeChange(value);
        }}
      >
        <SelectTrigger className="w-full lg:w-auto h-8">
          <div className="flex items-center pr-2">
            <UserIcon className="size-4 mr-2" />
            <SelectValue placeholder="All assignees" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Assignees</SelectItem>
          <SelectSeparator />
          {membersOptions?.map((member) => (
            <SelectItem key={member.value} value={member.value}>
              {member.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {/* ------------------------------------ProjectId Filtering------------------------------------ */}
      {!hideProjectsFilter && (
        <Select
          defaultValue={projectId ?? undefined}
          onValueChange={(value) => {
            onProjectChange(value);
          }}
        >
          <SelectTrigger className="w-full lg:w-auto h-8">
            <div className="flex items-center pr-2">
              <FolderIcon className="size-4 mr-2" />
              <SelectValue placeholder="All projects" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Project</SelectItem>
            <SelectSeparator />
            {projectOptions?.map(
              (project: { value: string; label: string }) => (
                <SelectItem key={project.value} value={project.value}>
                  {project.label}
                </SelectItem>
              )
            )}
          </SelectContent>
        </Select>
      )}
      {/* ------------------------------------Due Date Filtering------------------------------------ */}
      <DatePicker
        placeholder="Due Date"
        classname="h-8 w-full lg:w-auto"
        value={dueDate ? new Date(dueDate) : undefined}
        onChange={(date) =>
          setFilters({ dueDate: date ? date.toISOString() : null })
        }
      />
    </div>
  );
};
export default DataFilters;
