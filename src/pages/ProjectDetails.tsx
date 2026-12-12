/*
    ProjectDetails.tsx

    Purpose:
    Displays the page for an individual project: its heading, its tabs, and the open tab.

    Responsibilities:
    - Find the project whose ID is in the address and display its heading.
    - Display the Overview, Pipeline, Board, Assets, Analytics, and Members tabs.
    - Show the signed-in user's role on the project.
    - Share the project, its members, stages, tasks, assets, comments, and activity,
      and the user's role, with the open tab.
    - Provide navigation back to the projects page.

    How It Works:
    - This page is a layout: '<Outlet />' marks where the open tab's page appears.
    - The tab pages read the shared information with 'useOutletContext'.
*/

// imports the router tools for links, tabs, nested pages, and reading the address
import { Link, NavLink, Outlet, useParams } from "react-router";

import {
    ArrowLeft,
    ChartColumn,
    FolderOpen,
    LayoutDashboard,
    SquareKanban,
    Users,
    Workflow,
    type LucideIcon,
} from "lucide-react";

// imports the message shown when the project cannot be found
import NotFound from "../components/NotFound";

// imports the shared status badge
import { StatusBadge } from "../components/Badges";

// imports the helper that finds a project's stages in pipeline order
import { getProjectStages } from "../utils/stages";

// imports the data types
import {
    ROLE_LABELS,
    type Activity,
    type Asset,
    type Comment,
    type Project,
    type ProjectMember,
    type ProjectRole,
    type Stage,
    type Task,
} from "../data/projects";

// imports the hook that reads the signed-in user, and the helper that finds their role
import { useCurrentUser } from "../data/user";
import { findProjectRole } from "../utils/roles";

// describes the information this page shares with its tabs through the <Outlet />
// exported so the tab pages can use it with 'useOutletContext'
export interface ProjectOutletContext {
    project: Project;

    // only this project's members
    members: ProjectMember[];

    // the signed-in user's role on this project
    role: ProjectRole;

    // only this project's stages, in pipeline order
    stages: Stage[];

    // only this project's tasks
    tasks: Task[];

    // only this project's assets
    assets: Asset[];

    // only the comments on this project's tasks and assets
    comments: Comment[];

    // only this project's activity history, newest first
    activities: Activity[];
}

// defines the information this component receives from App.tsx
interface ProjectDetailsProps {
    projects: Project[];
    members: ProjectMember[];
    stages: Stage[];
    tasks: Task[];
    assets: Asset[];
    comments: Comment[];
    activities: Activity[];
}

// defines the information a project tab needs
interface ProjectTabProps {
    to: string;
    label: string;
    icon: LucideIcon;
    end?: boolean;
}

// defines a single project tab, which is underlined while its page is open
function ProjectTab({ to, label, icon: Icon, end }: ProjectTabProps) {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
                `-mb-px flex items-center gap-2 border-b-2 px-1 pb-3 text-sm transition ${
                    isActive
                        ? "border-violet-500 font-medium text-violet-300"
                        : "border-transparent text-slate-400 hover:text-white"
                }`
            }
        >
            <Icon size={16} />
            {label}
        </NavLink>
    );
}

// defines the ProjectDetails component
function ProjectDetails({
    projects,
    members: allMembers,
    stages: allStages,
    tasks: allTasks,
    assets: allAssets,
    comments: allComments,
    activities: allActivities,
}: ProjectDetailsProps) {
    // reads the project's ID from the address (e.g. /projects/3f2b8c1e-...)
    const { projectId } = useParams();

    // reads the signed-in user, to find their role on this project
    const currentUser = useCurrentUser();

    // finds the project and the tasks and assets that belong to it
    const project = projects.find((item) => item.id === projectId);
    const tasks = allTasks.filter((task) => task.projectId === projectId);
    const assets = allAssets.filter((asset) => asset.projectId === projectId);
    const comments = allComments.filter((comment) => comment.projectId === projectId);
    const activities = allActivities.filter((activity) => activity.projectId === projectId);
    const members = allMembers.filter((member) => member.projectId === projectId);

    // the user's role here ("viewer" is only a fallback: the server only sends projects they belong to)
    const role = findProjectRole(allMembers, projectId, currentUser?.id) ?? "viewer";

    // displays a message when no project has this ID
    if (!project) {
        return (
            <NotFound
                title="Project not found"
                message="This project may have been deleted, or the link may be incorrect."
            />
        );
    }

    // find the project's stages, in pipeline order
    const stages = getProjectStages(allStages, project.id);

    return (
        // main container for the project details page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER: Navigation and Project Information */}
            <section>
                {/* Return to Dashboard Link */}
                <Link
                    to="/projects"
                    className="mb-6 flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Projects
                </Link>

                {/* Project Heading */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="mb-2 text-sm text-violet-400">{project.category}</p>

                        <h2 className="text-3xl font-bold tracking-tight">{project.name}</h2>

                        <p className="mt-2 text-sm text-slate-400">{project.description}</p>
                    </div>

                    {/* Project Status and the User's Role */}
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                        <StatusBadge status={project.status} />
                        <p className="text-xs text-slate-500">Your role: {ROLE_LABELS[role]}</p>
                    </div>
                </div>

                {/* Viewer Notice: explains why changes are turned away */}
                {role === "viewer" && (
                    <p className="mt-5 rounded-xl border border-sky-500/20 bg-sky-500/10 px-4 py-3 text-sm text-sky-300">
                        You're a Viewer on this project, so you can look around and comment, but not
                        make changes.
                    </p>
                )}

                {/* Project Tabs: scroll sideways on narrow screens (min-w-max stops squashing) */}
                <div className="mt-8 overflow-x-auto">
                    <nav className="flex min-w-max gap-6 border-b border-white/10">
                        <ProjectTab
                            to={`/projects/${project.id}`}
                            label="Overview"
                            icon={LayoutDashboard}
                            end
                        />

                        <ProjectTab
                            to={`/projects/${project.id}/pipeline`}
                            label="Pipeline"
                            icon={Workflow}
                        />

                        <ProjectTab
                            to={`/projects/${project.id}/board`}
                            label="Board"
                            icon={SquareKanban}
                        />

                        <ProjectTab
                            to={`/projects/${project.id}/assets`}
                            label="Assets"
                            icon={FolderOpen}
                        />

                        <ProjectTab
                            to={`/projects/${project.id}/analytics`}
                            label="Analytics"
                            icon={ChartColumn}
                        />

                        <ProjectTab
                            to={`/projects/${project.id}/members`}
                            label="Members"
                            icon={Users}
                        />
                    </nav>
                </div>
            </section>

            {/* TAB CONTENT: Displays the open tab's page */}
            <Outlet
                context={
                    {
                        project,
                        members,
                        role,
                        stages,
                        tasks,
                        assets,
                        comments,
                        activities,
                    } satisfies ProjectOutletContext
                }
            />
        </div>
    );
}

// makes the ProjectDetails component available to other files
export default ProjectDetails;