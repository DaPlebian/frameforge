/*
    ProjectAnalytics.tsx

    Purpose:
    Displays the Analytics tab of a project's page: charts that summarize its progress.

    Responsibilities:
    - Display the number of overdue tasks, blocked tasks, and approved assets.
    - Chart the project's tasks by status and its assets by status.
    - Chart how complete each production stage is.
    - Chart how many unfinished tasks each member has.
*/

// imports the router tool for reading the information shared by the project page
import { useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { CheckCircle2, Lock, TriangleAlert } from "lucide-react";

// imports React's type for anything that can be displayed
import type { ReactNode } from "react";

// imports the shared statistic card and the bar chart
import StatCard from "../components/StatCard";
import HorizontalBarChart from "../components/HorizontalBarChart";

// imports the helpers that prepare each chart's rows
import {
    getAssetStatusRows,
    getStageProgressRows,
    getTaskStatusRows,
    getWorkloadRows,
} from "../utils/analytics";

// imports the helpers that find today's date and check whether a task is blocked
import { getTodayISO } from "../utils/dates";
import { isTaskBlocked } from "../utils/dependencies";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the information a chart card receives
interface ChartCardProps {
    title: string;
    description: string;

    // the message shown instead of the chart when there is nothing to chart, or null to show the chart
    emptyMessage: string | null;

    children: ReactNode;
}

// defines a card that holds one chart, with its title and description
function ChartCard({ title, description, emptyMessage, children }: ChartCardProps) {
    return (
        <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mb-5 mt-1 text-sm text-slate-500">{description}</p>

            {emptyMessage ? (
                <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
                    {emptyMessage}
                </p>
            ) : (
                children
            )}
        </section>
    );
}

// defines the ProjectAnalytics component
function ProjectAnalytics() {
    // reads the project's members, stages, tasks, and assets from the project page
    const { members, stages, tasks, assets } = useOutletContext<ProjectOutletContext>();

    // counts the unfinished tasks that are past their due date
    const today = getTodayISO();
    const overdueCount = tasks.filter(
        (task) => task.dueDate < today && task.status !== "Completed",
    ).length;

    // counts the tasks waiting on unfinished tasks
    const blockedCount = tasks.filter((task) => isTaskBlocked(task, tasks)).length;

    // counts the approved assets
    const approvedCount = assets.filter((asset) => asset.status === "Approved").length;

    // prepares the rows for each chart
    const taskStatusRows = getTaskStatusRows(tasks);
    const stageProgressRows = getStageProgressRows(stages, tasks);
    const assetStatusRows = getAssetStatusRows(assets);
    const workloadRows = getWorkloadRows(members, tasks);

    return (
        // container for the analytics tab
        <div className="space-y-6">
            {/* SUMMARY: The Numbers That Need Attention */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <StatCard
                    title="Overdue Tasks"
                    value={overdueCount}
                    description="Unfinished and past their due date"
                    icon={<TriangleAlert size={20} />}
                    color="red"
                />

                <StatCard
                    title="Blocked Tasks"
                    value={blockedCount}
                    description="Waiting on unfinished tasks"
                    icon={<Lock size={20} />}
                    color="orange"
                />

                <StatCard
                    title="Approved Assets"
                    value={approvedCount}
                    description={`Out of ${assets.length} in this project`}
                    icon={<CheckCircle2 size={20} />}
                    color="green"
                />
            </section>

            {/* STATUS CHARTS: Tasks and Assets, Side by Side */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ChartCard
                    title="Tasks by Status"
                    description="How many tasks are at each step of the workflow."
                    emptyMessage={tasks.length === 0 ? "No tasks to chart yet." : null}
                >
                    <HorizontalBarChart rows={taskStatusRows} />
                </ChartCard>

                <ChartCard
                    title="Assets by Status"
                    description="Where each asset is in production and review."
                    emptyMessage={assets.length === 0 ? "No assets to chart yet." : null}
                >
                    <HorizontalBarChart rows={assetStatusRows} />
                </ChartCard>
            </div>

            {/* PROGRESS AND WORKLOAD: How Complete Each Stage Is, and Who Has the Most Work */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ChartCard
                    title="Progress by Stage"
                    description="The percentage of each stage's tasks that are completed, in pipeline order."
                    emptyMessage={
                        stageProgressRows.length === 0 ? "No stages or tasks to chart yet." : null
                    }
                >
                    <HorizontalBarChart rows={stageProgressRows} unit="%" maxValue={100} />
                </ChartCard>

                <ChartCard
                    title="Workload by Member"
                    description="How many unfinished tasks each member is assigned."
                    emptyMessage={tasks.length === 0 ? "No tasks to chart yet." : null}
                >
                    <HorizontalBarChart rows={workloadRows} />
                </ChartCard>
            </div>
        </div>
    );
}

// makes the ProjectAnalytics component available to other files
export default ProjectAnalytics;