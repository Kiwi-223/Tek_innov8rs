import { prismaClient } from "./db";
import { TaskStatus } from "@prisma/client";
import { removeUndefinedProperties } from "./utils";


export type Project = {
  id: string;
  title: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  statusId: string
  createdAt: Date;
  updatedAt: Date;
  projectId: string;
};

export type ProjectWithTasks = Project & {
  tasks: Task[];
};

export type ProjectWithTaskCount = Project & {
  _count: {
    tasks: number;
  };
}

export type TaskWithStatus = Task & {
  status: TaskStatus;
}

export async function searchProjects(
  userId: string,
  searchQuery: string
): Promise<Project[]> {
  return await prismaClient.project.findMany({
    where: {
      userId,
      title: {
        contains: searchQuery,
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

// Task Status operations
export async function getAllTaskStatuses(): Promise<TaskStatus[]> {
  return await prismaClient.taskStatus.findMany({
    orderBy: { sortOrder: "asc" }
  });
}

// Project operations
export async function getAllProjects(userId: string): Promise<ProjectWithTaskCount[]> {
  const projects = await prismaClient.project.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      userId: true,
      _count: {
        select: { tasks: true }
      }
    }
  })
  
  return projects;
}

export async function getProjectById(projectId: string, userId: string) {
  return await prismaClient.project.findFirst({
    where: {
      id: projectId,
      userId, // user must own this project
    },
    include: {
      tasks: {
        include: { status: true },
        orderBy: [
          { status: { sortOrder: "asc" } },
          { createdAt: "desc" },
        ],
      },
    },
  });
}

export async function createProject(data: {
  title: string;
  description?: string;
  userId: string;
}): Promise<Project> {
  return await prismaClient.project.create({ data });
}

export async function updateProject(
  projectId: string,
  userId: string,
  data: { title?: string; description?: string }
): Promise<Project | null> {
  const projectDataToUpdate = removeUndefinedProperties(data);
  
  //Verify it's the user owns te project they are trying to update
  const project = await prismaClient.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!project) return null;

return await prismaClient.project.update({
    where: { id: projectId },
    data: {
      ...projectDataToUpdate,
      updatedAt: new Date(),
    },
  });
}

export async function deleteProject(projectId: string, userId: string): Promise<boolean> {
  //Only let the project owner delte the project
  const project = await prismaClient.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!project) return false;

  await prismaClient.project.delete({
    where: { id: projectId }
  });

  return true;
}

export async function createTask(userId: string, data: {
  title: string;
  description?: string;
  statusId: string;
  projectId: string;
}): Promise<TaskWithStatus | null> {
  //Verify the user owns the project they are trying to add a task to
  const project = await prismaClient.project.findFirst({
    where: { id: data.projectId, userId },
  });
  if (!project) return null;

  return await prismaClient.task.create({
    data,
    include: { status: true },
  });
}

export async function updateTask(
  taskId: string,
  userId: string,
  data: { title?: string; description?: string; statusId?: string }
): Promise<TaskWithStatus | null> {
  // remove undefined values
  const taskDataToUpdate = removeUndefinedProperties(data);

  //Verify the user owns the project that this task belongs to
  const task = await prismaClient.task.findFirst({
    where: { id: taskId,
      project: { userId},
     },
  });
  if (!task) return null;

 return await prismaClient.task.update({
  where: { id: taskId },
  data: {
    ...taskDataToUpdate,
    updatedAt: new Date(),
  },
  include: { status: true }
 })
}

export async function deleteTask(taskId: string, userId: string): Promise<boolean> {
  //Verify the user owns the project that this task belongs to
  const task = await prismaClient.task.findFirst({
    where: { id: taskId,
      project: { userId},
     },
  });
  if (!task) return false;


  await prismaClient.task.delete({
    where: { id: taskId }
  });

  return true;
}
