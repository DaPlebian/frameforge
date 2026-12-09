/*
    ProjectCard.tsx

    Purpose:
    Displays an individual project and its completion progress.

    Properties:
    - project: The project being displayed.
    - tasks: The tasks that belong to this project.
    - role: The signed-in user's role on this project.
    - onEdit: Opens the project modal to edit this project (shown to administrators and the owner).
    - onDelete: Opens the delete confirmation dialog for this project (shown to the owner).
*/

// imports icons from the Lucide React library
import { CalendarDays, Pencil, Trash2 } from "lucide-react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports the Project and Task types
import { hasRole, ROLE_LABELS, type Project, type ProjectRole, type Task } from "../data/projects";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the completion percentage helper
import { getCompletionPercentage } from "../utils/tasks";

// imports the shared status badge
import { StatusBadge } from "./Badges";

// defines the information this component receives
interface ProjectCardProps {
    project: Project;
    tasks: Task[];
    role: ProjectRole;
    onEdit: () => void;
    onDelete: () => void;
}

// defines the ProjectCard component
function ProjectCard({ project, tasks, role, onEdit, onDelete }: ProjectCardProps) {
    // calculates the percentage of this project's tasks that are completed
    const progress = getCompletionPercentage(tasks);

    return (
        <div className="rounded-2xl border border-white/10 bg-[#191A25] p-6 transition hover:border-violet-500/40">
            {/* Project Category and Status */}
            <div className="mb-5 flex items-center justify-between">
                <span className="inline-flex shrink-0 whitespace-nowrap rounded-lg bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
                    {project.category}
                </span>

                <StatusBadge status={project.status} className="shrink-0" />
            </div>

            {/* Project Name and Description: links to the project's details page */}
            <Link to={`/projects/${project.id}`} className="block">
                <h4 className="text-lg font-semibold transition hover:text-violet-300">
                    {project.name}
                </h4>

                <p className="mt-2 text-sm text-slate-500">{project.description}</p>
            </Link>

            {/* Project Progress Information */}
            <div className="mt-7">
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Project Progress</span>

                    <span className="text-sm font-semibold text-violet-300">{progress}%</span>
                </div>

                {/* Progress Bar: its width matches the project's progress */}
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            {/* Project Deadline and Actions */}
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                {/* Project Deadline */}
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays size={15} />
                    Deadline: {formatDate(project.deadline)}
                </div>

                {/* Project Actions */}
                <div className="flex items-center gap-2">
                    {/* The User's Role on This Project */}
                    <span className="px-2 text-xs text-slate-500">{ROLE_LABELS[role]}</span>

                    {/* Edit Project Button (administrators and the owner) */}
                    {hasRole(role, "admin") && (
                        <button
                            onClick={onEdit}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10 hover:text-violet-300"
                        >
                            <Pencil size={14} />
                            Edit
                        </button>
                    )}

                    {/* Delete Project Button (the owner only) */}
                    {role === "owner" && (
                        <button
                            onClick={onDelete}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                        >
                            <Trash2 size={14} />
                            Delete
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

// makes the ProjectCard component available to other files
export default ProjectCard;