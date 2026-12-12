/*
    Projects.tsx

    Purpose:
    Displays every project in the workspace, organized by status.

    Responsibilities:
    - Display a tab for each project status, with the number of projects in it.
    - Display the projects in the selected tab, nearest deadline first.
    - Keep archived projects out of the "All" tab.
    - Allow projects to be created, and edited or deleted by members whose role allows it.
*/

// imports React's useState hook for storing the selected tab
import { useState } from "react";

// imports the icon from the Lucide React library
import { Plus } from "lucide-react";

// imports the Project and Task types and the list of project statuses
import { PROJECT_STATUSES, type Project, type ProjectMember, type Task } from "../data/projects";

// imports the project card
import ProjectCard from "../components/ProjectCard";

// imports the hook that reads the signed-in user, and the helper that finds their role
import { useCurrentUser } from "../data/user";
import { findProjectRole } from "../utils/roles";

// lists every tab: "All" followed by each project status
const PROJECT_TABS = ["All", ...PROJECT_STATUSES] as const;

// defines the possible tabs using the list above
type ProjectTab = (typeof PROJECT_TABS)[number];

// checks whether a project belongs in the given tab
// archived projects only appear in their own tab
function matchesTab(project: Project, tab: ProjectTab) {
    if (tab === "All") return project.status !== "Archived";
    return project.status === tab;
}

// defines the information this component receives from App.tsx
interface ProjectsProps {
    projects: Project[];
    members: ProjectMember[];
    tasks: Task[];
    onNewProject: () => void;
    onEditProject: (project: Project) => void;
    onDeleteProject: (project: Project) => void;
}

// defines the Projects component
function Projects({
    projects,
    members,
    tasks,
    onNewProject,
    onEditProject,
    onDeleteProject,
}: ProjectsProps) {
    // reads the signed-in user, to find their role on each project
    const currentUser = useCurrentUser();

    // stores the currently selected tab
    const [selectedTab, setSelectedTab] = useState<ProjectTab>("All");

    // finds the projects in the selected tab and sorts them so the nearest deadline comes first
    const shownProjects = projects
        .filter((project) => matchesTab(project, selectedTab))
        .sort((projectA, projectB) => projectA.deadline.localeCompare(projectB.deadline));

    return (
        // main container for the projects page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER: Title and New Project Button */}
            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">My Projects</h2>

                    <p className="mt-2 text-sm text-slate-400">
                        Every project in your workspace, organized by status.
                    </p>
                </div>

                {/* New Project Button */}
                <button
                    onClick={onNewProject}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                >
                    <Plus size={18} />
                    New Project
                </button>
            </section>

            {/* PROJECT TABS: Filters the Projects by Status */}
            <section className="flex flex-wrap gap-2">
                {/* generates a tab for "All" and for each project status */}
                {PROJECT_TABS.map((tab) => {
                    // counts the projects in this tab and checks whether it is selected
                    const count = projects.filter((project) => matchesTab(project, tab)).length;
                    const isSelected = tab === selectedTab;

                    return (
                        <button
                            key={tab}
                            onClick={() => setSelectedTab(tab)}
                            aria-pressed={isSelected}
                            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm transition ${
                                isSelected
                                    ? "bg-violet-600/15 font-medium text-violet-300"
                                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                            }`}
                        >
                            {tab}
                            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-xs">
                                {count}
                            </span>
                        </button>
                    );
                })}
            </section>

            {/* PROJECT GRID: Displays the Projects in the Selected Tab */}
            <section>
                {/* generates one project card for every project in the selected tab */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {shownProjects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            tasks={tasks.filter((task) => task.projectId === project.id)}
                            role={findProjectRole(members, project.id, currentUser?.id) ?? "viewer"}
                            onEdit={() => onEditProject(project)}
                            onDelete={() => onDeleteProject(project)}
                        />
                    ))}
                </div>

                {/* displays a message when the selected tab has no projects */}
                {shownProjects.length === 0 && (
                    <div className="rounded-2xl border border-white/10 bg-[#191A25] px-6 py-10 text-center text-sm text-slate-500">
                        No projects to show in this tab.
                    </div>
                )}
            </section>
        </div>
    );
}

// makes the Projects component available to other files
export default Projects;