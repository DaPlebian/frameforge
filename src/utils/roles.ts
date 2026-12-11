/*
    roles.ts

    Purpose:
    Provides helper functions and text for project roles.

    Responsibilities:
    - Find the signed-in user's role on a project.
    - Check whether a user's role on a project allows an action.
    - Describe what each role allows, for the Members tab.
*/

// imports the role comparison helper and the data types
import { hasRole, type ProjectMember, type ProjectRole } from "../data/projects";

// what each role lets a member do (matches the checks in server/src/permissions.ts)
export const ROLE_DESCRIPTIONS: Record<ProjectRole, string> = {
    viewer: "Can see the project and comment.",
    contributor: "Can also add, change, and delete tasks and assets.",
    admin: "Can also change the project, its stages, approvals, and members.",
    owner: "Can also delete the project. Each project has one owner.",
};

// returns a user's role on a project, or null if they aren't a member
export function findProjectRole(
    members: ProjectMember[],
    projectId: string | undefined,
    userId: string | undefined,
): ProjectRole | null {
    const member = members.find((item) => item.projectId === projectId && item.userId === userId);

    return member?.role ?? null;
}

// returns true if a user's role on a project is at least the given role (false if they aren't a member)
export function hasProjectRole(
    members: ProjectMember[],
    projectId: string | undefined,
    userId: string | undefined,
    minimum: ProjectRole,
): boolean {
    const role = findProjectRole(members, projectId, userId);
    return role !== null && hasRole(role, minimum);
}