import { Project } from "@/features/projects/types";
import { TaskStatus } from "../types";
import { cn } from "@/lib/utils";
import MemberAvatar from "@/features/members/components/member-avatar";
import ProjectAvatar from "@/features/projects/components/project-avatar";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspaceId";
import { useRouter } from "next/navigation";
import React from "react";
import { PopulatedMembers } from "@/features/members/types";

interface EventCardProps {
  id: string;
  title: string;
  assignee?: PopulatedMembers;
  project: Project | undefined;
  status: TaskStatus;
}
const statusColorMap: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: "border-b-red-600 border-l-red-600 hover:bg-red-600/60",
  [TaskStatus.IN_PROGRESS]:
    "border-b-yellow-500 border-l-yellow-500 hover:bg-yellow-500/50",
  [TaskStatus.IN_REVIEW]:
    "border-b-blue-600 border-l-blue-600 hover:bg-blue-600/50",
  [TaskStatus.DONE]:
    "border-b-emerald-600 border-l-emerald-600 hover:bg-emerald-600/50",
  [TaskStatus.BACKLOG]:
    "border-b-cyan-400 border-l-cyan-400 hover:bg-cyan-400/50"
};
const EventCard = ({
  id,
  title,
  assignee,
  project,
  status
}: EventCardProps) => {
  const workspaceId = useWorkspaceId();
  const router = useRouter();

  const onClick = (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    router.push(`/workspaces/${workspaceId}/tasks/${id}`);
  };
  return (
    <div className="px-2">
      <div
        onClick={onClick}
        className={cn(
          "p-1.5 text-xs bg-white text-primary rounded-md border-b border-l-4  flex flex-col gap-y-1.5 cursor-pointer hover:opacity-75 transition",
          statusColorMap[status]
        )}
      >
        <p>{title} </p>
        <div className="flex items-center gap-x-1">
          {assignee && <MemberAvatar name={assignee.name} />}
          <div className="size-1 rounded-full bg-neutral-300" />
          <ProjectAvatar name={project?.name} image={project?.imageUrl} />
        </div>
      </div>
    </div>
  );
};
export default EventCard;
