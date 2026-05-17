import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  getAllProjects,
  createProject,
  searchProjects,
} from "@/lib/services";

async function getAuthenticatedUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
}

// Delegate auth routes to better-auth
const { GET: authGET, POST: authPOST } = toNextJsHandler(auth);

export async function GET(request: NextRequest) {
  // Check if this is a projects API request (has search or is a GET to the base auth endpoint)
  const { pathname } = request.nextUrl;
  
  // If pathname includes /projects, handle as projects API
  if (pathname.includes("/projects")) {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchQuery = request.nextUrl.searchParams.get("search");

    if (searchQuery) {
      const projects = await searchProjects(user.id, searchQuery);
      return NextResponse.json(projects);
    }

    const projects = await getAllProjects(user.id);
    return NextResponse.json(projects);
  }
  
  // Otherwise, delegate to better-auth
  return authGET(request);
}

export async function POST(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Check if this is a project creation request (has title field)
  // First, we need to check the body, but we can also check the pathname
  if (pathname.includes("/projects")) {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const project = await createProject({ userId: user.id, title: body.title, description: body.description });
    return NextResponse.json(project, { status: 201 });
  }
  
  // Otherwise, delegate to better-auth (for sign-in, sign-up, etc.)
  return authPOST(request);
}
// export const { GET, POST } = toNextJsHandler(auth); //Original
