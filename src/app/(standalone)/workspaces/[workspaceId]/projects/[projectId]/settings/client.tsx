"use client";

import PageError from "@/components/page-error";
import PageLoader from "@/components/page-loader";
import { UseGetProject } from "@/features/projects/api/use-get-project";
import EditProjectForm from "@/features/projects/components/edit-project-form";
import useGetProjectId from "@/features/projects/hook/use-get-projectId";

const ProjectIdSettingsClient = () => {
  const projectId = useGetProjectId();
  const { data: initialValues, isLoading } = UseGetProject({ projectId });
  if (isLoading) {
    return <PageLoader />;
  }
  if (!initialValues) {
    return <PageError message="Project not found" />;
  }
  return (
    <div className="w-full lg:max-w-xl">
      <EditProjectForm initialValues={initialValues} />
    </div>
  );
};
export default ProjectIdSettingsClient;
