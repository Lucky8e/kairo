"use client";

import Analytics from "@/components/analytics";
import PageError from "@/components/page-error";
import PageLoader from "@/components/page-loader";
import { Button } from "@/components/ui/button";
import { UseGetProject } from "@/features/projects/api/use-get-project";
import { UseGetProjectAnalytics } from "@/features/projects/api/use-get-projects-analytics";
import ProjectAvatar from "@/features/projects/components/project-avatar";
import useGetProjectId from "@/features/projects/hook/use-get-projectId";
import { TaskViewSwitcher } from "@/features/tasks/components/task-view-switcher";
import { PencilIcon } from "lucide-react";
import Link from "next/link";

const ProjectIdClient = () => {
  const projectId = useGetProjectId();
  const { data: project, isLoading: isLoadingProject } = UseGetProject({
    projectId
  });
  const { data: analytics, isLoading: isLoadingAnalytics } =
    UseGetProjectAnalytics({ projectId });

  const isLoading = isLoadingAnalytics || isLoadingProject;

  if (isLoading) {
    return <PageLoader />;
  }
  if (!project) {
    return <PageError message="No Project found" />;
  }
  return (
    <div className="flex flex-col gap-y-4 ">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-x-4 ">
          <ProjectAvatar
            name={project?.name}
            image={project.imageUrl}
            className="size-8"
          />
          <p className="text-lg font-semibold">{project.name}</p>
        </div>
        <div>
          <Button variant={"secondary"} size={"sm"} asChild>
            <Link
              href={`/workspaces/${project.workspaceId}/projects/${project.$id}/settings`}
            >
              <PencilIcon className="size-4 mr-2" />
              Edit Project
            </Link>
          </Button>
        </div>
      </div>
      {analytics && <Analytics data={analytics} />}
      <TaskViewSwitcher hideProjectFilter />
    </div>
  );
};
export default ProjectIdClient;
