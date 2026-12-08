/*
    ActivityFeed.tsx

    Purpose:
    Displays a list of activity history entries.

    Responsibilities:
    - Show who did what, to which item, and when.
    - Optionally show which project each entry belongs to.
    - Show a message when there is no activity yet.

    Properties:
    - activities: The entries to display, newest first.
    - projects: Optional. When given, each entry also shows its project's name.
*/

// imports the timestamp formatting helper
import { formatDateTime } from "../utils/dates";

// imports the Activity and Project types
import type { Activity, Project } from "../data/projects";

// defines the information this component receives
interface ActivityFeedProps {
    activities: Activity[];
    projects?: Project[];
}

// defines the ActivityFeed component
function ActivityFeed({ activities, projects }: ActivityFeedProps) {
    // displays a message when there is nothing to show
    if (activities.length === 0) {
        return (
            <div className="rounded-2xl border border-white/10 bg-[#191A25] px-6 py-10 text-center text-sm text-slate-500">
                No activity yet. Changes you make will appear here.
            </div>
        );
    }

    return (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
            {activities.map((activity) => {
                // finds the entry's project name, only when a project list was given
                const projectName = projects?.find(
                    (project) => project.id === activity.projectId,
                )?.name;

                return (
                    <li key={activity.id} className="flex items-start gap-3 px-6 py-4">
                        {/* Author's Initial */}
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-xs font-semibold text-violet-300">
                            {activity.author.charAt(0).toUpperCase()}
                        </span>

                        <div className="min-w-0 flex-1">
                            {/* What Happened (e.g. "You moved Rig the main character to In Progress") */}
                            <p className="text-sm text-slate-400">
                                <span className="font-medium text-slate-200">{activity.author}</span>{" "}
                                {activity.action}{" "}
                                <span className="font-medium text-violet-300">
                                    {activity.targetName}
                                </span>
                                {activity.detail && ` ${activity.detail}`}
                            </p>

                            {/* When It Happened, and in Which Project */}
                            <p className="mt-1 text-xs text-slate-500">
                                {formatDateTime(activity.createdAt)}
                                {projectName && ` · ${projectName}`}
                            </p>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

// makes the ActivityFeed component available to other files
export default ActivityFeed;