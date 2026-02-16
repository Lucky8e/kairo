"use client";

import ResponsiveModal from "@/components/responsive-modal";
import useCreateWorkspaceModal from "../hook/use-create-project-modal";
import CreateProjectForm from "./create-project-form";

const CreateProjectModal = () => {
  const { isOpen, setIsOpen, close } = useCreateWorkspaceModal();
  return (
    <ResponsiveModal open={isOpen} onOpenChange={setIsOpen}>
      <CreateProjectForm onCancel={close} />
    </ResponsiveModal>
  );
};
export default CreateProjectModal;
