"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Loader, PlusIcon } from "lucide-react";
import { DottedSeparator } from "@/components/dotted-separator";
import useCreateTaskModal from "../hooks/use-create-task-modal";
import { UseGetTasks } from "../api/use-get-tasks";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspaceId";
import { useQueryState } from "nuqs";
import DataFilters from "./data-filters";
import { useTaskFilters } from "../hooks/use-task-filters";
import { DataTable } from "./date-table";
import { columns } from "./columns";
import { DataKanban } from "@/components/data-kanban";
import { useCallback } from "react";
import { TaskStatus } from "../types";
import { useBulkUpdateTask } from "../api/use-bulk-update-task";
import DataCalendar from "./data-calendar";
import useGetProjectId from "@/features/projects/hook/use-get-projectId";

interface TaskViewSwitcherProps {
  hideProjectFilter?: boolean;
}

export const TaskViewSwitcher = ({
  hideProjectFilter
}: TaskViewSwitcherProps) => {
  const [{ status, assigneeId, dueDate }] = useTaskFilters();
  const paramProjectId = useGetProjectId();

  const [view, setView] = useQueryState("task-view", {
    defaultValue: "table"
  });

  const { mutate: bulkUpdates } = useBulkUpdateTask();

  const { open } = useCreateTaskModal();
  const workspaceId = useWorkspaceId();
  const { data: tasks } = UseGetTasks({
    workspaceId,
    projectId: paramProjectId,
    assigneeId,
    status,
    dueDate
  });

  const onKanbanChange = useCallback(
    (tasks: { $id: string; status: TaskStatus; position: number }[]) => {
      bulkUpdates({ json: { tasks } });
    },
    [bulkUpdates]
  );

  const isLoading = !tasks;
  const isEmpty = !isLoading && tasks.rows.length === 0;
  return (
    <Tabs
      defaultValue={view}
      onValueChange={setView}
      className="flex-1 w-full border rounded-lg"
    >
      <div className="h-full flex flex-col overflow-auto p-4">
        <div className="flex flex-col gap-y-2 lg:flex-row justify-between items-center">
          <TabsList className="w-full lg:w-auto">
            <TabsTrigger className="h-8 w-full lg:w-auto" value="table">
              Table
            </TabsTrigger>
            <TabsTrigger className="h-8 w-full lg-w-auto" value="kanban">
              Kanban
            </TabsTrigger>
            <TabsTrigger className="h-8 w-full lg-w-auto" value="calendar">
              Calendar
            </TabsTrigger>
          </TabsList>
          <Button size={"sm"} className="w-full lg:w-auto" onClick={open}>
            <PlusIcon className="size-4 mr-2" /> New Task
          </Button>
        </div>
        <DottedSeparator className="my-4" />
        {/* {Add Filters} */}
        <DataFilters hideProjectsFilter={hideProjectFilter} />
        <DottedSeparator className="my-4" />
        <>
          {isLoading ? (
            <div className="flex items-center justify-center">
              <Loader className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : isEmpty ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <p className="text-md font-medium text-muted-foreground">
                No tasks available
              </p>

              <Button
                variant="primary"
                size="sm"
                className="mt-3"
                onClick={open}
              >
                <PlusIcon className="size-4 mr-2" />
                Create task
              </Button>
            </div>
          ) : (
            <>
              <TabsContent value="table" className="mt-0">
                <DataTable columns={columns} data={tasks.rows} />
              </TabsContent>

              <TabsContent value="kanban" className="mt-0 h-full pb-4">
                <DataKanban data={tasks.rows ?? []} onChange={onKanbanChange} />
              </TabsContent>

              <TabsContent value="calendar" className="mt-0">
                <DataCalendar data={tasks?.rows ?? []} />
              </TabsContent>
            </>
          )}
        </>
      </div>
    </Tabs>
  );
};
