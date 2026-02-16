import { Models } from "node-appwrite";
import { Project } from "@/features/projects/types";
import { Member } from "../members/types";

export enum TaskStatus {
  BACKLOG = "BACKLOG",
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  IN_REVIEW = "IN_REVIEW",
  DONE = "DONE"
}

export type Task = Models.Row & {
  name: string;
  status: TaskStatus;
  assigneeId: string;
  projectId: string;
  position: number;
  dueDate: string;
  workspaceId: string;
  description: string;
};

export type PopulatedTask = Task & {
  project?: Project;
  assignee?: Member & {
    name: string;
    email: string;
  };
};
