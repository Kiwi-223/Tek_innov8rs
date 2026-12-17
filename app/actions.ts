"use server";

import {
  getAllProjects,
  createProject,
  deleteProject,
  createTask,
  updateTask,
  deleteTask,
  updateProject,
  getAllTaskStatuses,
  searchProjects,
} from "@/lib/services";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

// Server actions are public POST endpoints: always take the user from the session, never from the client
async function requireUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Unauthorized");
  return session.user.id;
}

export async function getProjectsAction() {
  return await getAllProjects(await requireUserId());
}

export async function getTaskStatusesAction() {
  await requireUserId();
  return await getAllTaskStatuses();
}

export async function createProjectAction(formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const userId = await requireUserId();

  if (!title) {
    throw new Error("Title is required");
  }

  const project = await createProject({
    title,
    description: description || undefined,
    userId,
  });

  revalidatePath("/");
  return project;
}

export async function updateProjectAction(projectId: string, formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;

  const project = await updateProject(projectId, await requireUserId(), {
    title: title || undefined,
    description: description || undefined,
  });

  revalidatePath("/");
  revalidatePath(`/projects/${projectId}`);
  return project;
}

export async function deleteProjectAction(projectId: string) {
  await deleteProject(projectId, await requireUserId());
  revalidatePath("/");
}

export async function createTaskAction(formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const statusId = formData.get("status") as string;
  const projectId = formData.get("projectId") as string;

  if (!title || !projectId || !statusId) {
    throw new Error("Title, projectId, and statusId are required");
  }

  const task = await createTask(await requireUserId(), {
    title,
    description: description || undefined,
    statusId,
    projectId,
  });

  revalidatePath(`/projects/${projectId}`);
  return task;
}

export async function updateTaskAction(taskId: string, formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const statusId = formData.get("status") as string;

  const task = await updateTask(taskId, await requireUserId(), {
    title: title || undefined,
    description: description || undefined,
    statusId: statusId || undefined,
  });

  revalidatePath(`/projects/${task.projectId}`);
  return task;
}

export async function deleteTaskAction(taskId: string, projectId: string) {
  await deleteTask(taskId, await requireUserId());
  revalidatePath(`/projects/${projectId}`);
}

export async function searchProjectsAction(searchQuery: string) {
  return await searchProjects(await requireUserId(), searchQuery);
}
