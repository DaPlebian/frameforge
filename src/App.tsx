/*
    App.tsx

    Purpose:
    Contains the main FrameForge application and its dashboard interface.

    Responsibilities:
    - Store projects and tasks in React state and save them to localStorage.
    - Create, edit, and delete projects and tasks.
    - Search and filter tasks.
    - Calculate dashboard statistics and upcoming deadlines.
    - Display the sidebar, the dashboard, and the project details pages.
*/

// imports icons from the Lucide Reach library
import {
    ArrowUpRight,
    Bell,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    Circle,
    Clock3,
    FolderKanban,
    LayoutDashboard,
    ListTodo,
    Pencil,
    Plus,
    Search,
    Settings,
    Sparkles,
    Trash2,
} from "lucide-react";

// imports project and tasks from data file
import { projects, tasks, type Project, type Task } from "./data/projects";

// imports React's hooks for managing changing data, and the ReactNode type for icon properties
import { useEffect, useState, type ReactNode } from "react";

// imports the reusable project creation modal
import ProjectModal from "./components/ProjectModal";

// imports the reusable task creation modal
import TaskModal from "./components/TaskModal";

// imports the project details page
import ProjectDetails from "./components/ProjectDetails";

// main application component
function App() {
    
    /*
        Loads previously saved projects using a lazy state initializer.

        Instead of giving 'useState' a value directly, it is given a function
        that runs only once, when the component first loads:
            1. FrameForge checks 'localStorage' for previously saved projects.
            2. If projects exist, it loads them.
            3. If none exist, it uses the sample projects.
    */

    const [projectList, setProjectList] = useState<Project[]>(() => {
        // retrieves the saved project data
        const savedProjects = localStorage.getItem("frameforge-projects");

        // checks whether saved project data exists
        if (savedProjects) {
            // converts the saved JSON string back into an array
            return JSON.parse(savedProjects) as Project[];
        }

        // uses the sample projects if no save data exists
        return projects;
    });

    // stores the ID of the project currently being viewed
    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

    // retrieves the currently selected project using its ID
    // storing project's ID instead of entire project object so details automatically update visually
    const selectedProject = projectList.find((project) => project.id === selectedProjectId) ?? null;

    // tracks whether the project modal is currently visible
    const [showProjectModal, setShowProjectModal] = useState(false);

    // tracks whether the task creation modal is currently visible
    const [showTaskModal, setShowTaskModal] = useState(false);

    // stores the task currently being edited
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // stores the task selected for deletion
    const [deletingTask, setDeletingTask] = useState<Task | null>(null);

    // tracks which project is currently being edited
    const [editingProject, setEditingProject] = useState<Project | null>(null);

    // tracks which project is currently being deleted
    const [deletingProject, setDeletingProject] = useState<Project | null>(null);

    // stores and manages the current list of tasks
    const [taskList, setTaskList] = useState<Task[]>(() => {
        // retrieves the saved task data
        const savedTasks = localStorage.getItem("frameforge-tasks");

        // checks whether saved task data exists
        if (savedTasks) {
            // converts the saved JSON string back into an array
            return JSON.parse(savedTasks) as Task[];
        }

        // uses the sample tasks if no saved data exists
        return tasks;
    });

    //  stores the text currently entered into the task search bar
    const [taskSearch, setTaskSearch] = useState("");

    // stores the currently selected task status filter
    const [statusFilter, setStatusFilter] = useState("All");

    // stores the currently selected task priority filter
    const [priorityFilter, setPriorityFilter] = useState("All");

    // stores the currently selected project filter
    const [projectFilter, setProjectFilter] = useState("All");

    // automatically saves projects whenever the project list changes
    useEffect(() => {
        // converts the project array into a JSON string and saves it
        localStorage.setItem("frameforge-projects", JSON.stringify(projectList));
    }, [projectList]);

    // automatically saves tasks whenever the task list changes
    useEffect(() => {
        // converts the task array into a JSON string and saves it
        localStorage.setItem("frameforge-tasks", JSON.stringify(taskList));
    }, [taskList]);

    // calculates the number of active projects
    const activeProjects = projectList.filter((project) => project.status === "In Progress").length;

    // calculates the number of completed tasks
    const completedTasks = taskList.filter((task) => task.status === "Completed").length;

    // calculates the number of tasks currently in progress
    const inProgressTasks = taskList.filter((task) => task.status === "In Progress").length;

    // calculates the total number of tasks
    const totalTasks = taskList.length;

    // identifies tasks that are overdue and not yet completed
    const overdueTasks = taskList.filter((task) => {
        // retrieves the current year
        const currentYear = new Date().getFullYear();

        // converts the task's due date into a JavaScript Date
        const dueDate = new Date(`${task.dueDate} ${currentYear}`);

        // retrieves today's date
        const today = new Date();

        // removes the time from today's date for an accurate comparison
        today.setHours(0, 0, 0, 0);

        // checks whether the task is past its due date
        return dueDate < today && task.status !== "Completed";
    });

    // calculates the total number of overdue tasks
    const overdueTaskCount = overdueTasks.length;

    // identifies tasks due within the next 7 days
    const upcomingTasks = taskList.filter((task) => {
        // retrieves the current year
        const currentYear = new Date().getFullYear();

        // converts the task's due date into a JavaScript Date
        const dueDate = new Date(`${task.dueDate} ${currentYear}`);

        // retrieves today's date
        const today = new Date();

        // removes the time from today's date
        today.setHours(0, 0, 0, 0);

        // calculates the date 7 days from today
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);

        // checks whether the task is due within the next 7 days
        return dueDate >= today && dueDate <= nextWeek && task.status !== "Completed";
    });

    // calculates the total number of upcoming tasks
    const upcomingTaskCount = upcomingTasks.length;

    // sorts upcoming tasks by their due dates
    const sortedUpcomingTasks = [...upcomingTasks].sort((taskA, taskB) => {
        // retrieves the current year
        const currentYear = new Date().getFullYear();

        // converts both task deadlines into JavaScript Dates
        const dateA = new Date(`${taskA.dueDate} ${currentYear}`);
        const dateB = new Date(`${taskB.dueDate} ${currentYear}`);

        // places the earliest deadline first
        return dateA.getTime() - dateB.getTime();
    });

    // filters tasks based on the text entered into the search bar
    const filteredTasks = taskList.filter((task) => {
        // checks whether the task title matches the search text
        const matchesSearch = task.title.toLowerCase().includes(taskSearch.toLowerCase());

        // checks whether the task matches the selected status
        const matchesStatus = statusFilter === "All" || task.status === statusFilter;

        // checks whether the task matches the selected priority
        const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;

        // checks whether the task belongs to the selected project
        const matchesProject = projectFilter === "All" || String(task.projectId) === projectFilter;

        // only displays tasks that match every active filter
        return matchesSearch && matchesStatus && matchesPriority && matchesProject;
    });

    // saves a newly created project or updates an existing project
    function handleSaveProject(projectData: Omit<Project, "id">) {
        // checks whether the user is editing an existing project
        if (editingProject) {
            // updates the matching project without changing its ID
            setProjectList((currentProjects) =>
                currentProjects.map((project) =>
                    project.id === editingProject.id ? { ...project, ...projectData } : project,
                ),
            );
        } else {
            // creates a new project with a unique ID
            const newProject: Project = {
                ...projectData,
                id: Date.now(),
            };

            // adds the new project to the existing list
            setProjectList((currentProjects) => [...currentProjects, newProject]);
        }

        // closes the modal and clears the editing selection
        setShowProjectModal(false);
        setEditingProject(null);
    }

    // saves a newly created task or updates an existing task
    function handleSaveTask(taskData: Omit<Task, "id">) {
        // checks whether an existing task is being edited
        if (editingTask) {
            // updates the selected task while preserving its ID
            setTaskList((currentTasks) =>
                currentTasks.map((task) =>
                    task.id === editingTask.id ? { ...task, ...taskData } : task,
                ),
            );
        } else {
            // creates a new task with a unique ID
            const newTask: Task = {
                ...taskData,
                id: Date.now(),
            };

            // adds the new task to the existing task list
            setTaskList((currentTasks) => [...currentTasks, newTask]);
        }

        // closes the task modal and clears the editing selection
        setShowTaskModal(false);
        setEditingTask(null);
    }

    // deletes the project selected for deletion
    function handleDeleteProject() {
        // makes sure a project has actually been selected
        if (!deletingProject) return;

        // returns to the dashboard if the currently viewed project is deleted
        if (selectedProjectId === deletingProject.id) {
            setSelectedProjectId(null);
        }

        // removes the selected project from the project list
        setProjectList((currentProjects) =>
            currentProjects.filter((project) => project.id !== deletingProject.id),
        );

        // removes all tasks associated with the deleted project
        setTaskList((currentTasks) =>
            currentTasks.filter((task) => task.projectId !== deletingProject.id),
        );

        // closes the confirmation dialog
        setDeletingProject(null);
    }

    // deletes the selected task from the task list
    function handleDeleteTask() {
        // checks whether a task has been selected
        if (!deletingTask) return;

        // removes the selected task using its ID
        setTaskList((currentTasks) => currentTasks.filter((task) => task.id !== deletingTask.id));

        // closes the deletion confirmation dialog
        setDeletingTask(null);
    }

    return (
        // main container for the entire application
        <div className="min-h-screen bg-[#11121A] text-slate-100">
            {/* SIDEBAR: Logo and Main Navigation */}
            <aside className="fixed left-0 top-0 z-20 flex h-screen w-64 flex-col border-r border-white/10 bg-[#171822] px-5 py-6">
                {/* Application Logo and Name */}
                <div className="mb-10 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
                        <Sparkles size={22} className="text-white" />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold tracking-tight">FrameForge</h1>
                        <p className="text-xs text-slate-500">Creative Workspace</p>
                    </div>
                </div>

                {/* Main Navigation Links */}
                <div className="flex-1">
                    <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Workspace
                    </p>

                    <nav className="space-y-2">
                        {/* Dashboard Navigation Item */}
                        <div className="flex items-center gap-3 rounded-xl bg-violet-600/15 px-3 py-3 text-sm font-medium text-violet-300">
                            <LayoutDashboard size={19} />
                            Dashboard
                        </div>

                        {/* Projects Navigation Item */}
                        <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                            <FolderKanban size={19} />
                            My Projects
                        </div>

                        {/* Tasks Navigation Item */}
                        <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                            <ListTodo size={19} />
                            My Tasks
                        </div>

                        {/* Calendar Navigation Item */}
                        <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                            <CalendarDays size={19} />
                            Calendar
                        </div>
                    </nav>
                </div>

                {/* Settings Navigation Item (at the bottom of the sidebar) */}
                <div className="border-t border-white/10 pt-5">
                    <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                        <Settings size={19} />
                        Settings
                    </div>

                    {/* User Profile Placeholder */}
                    <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/5 p-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500 text-sm font-bold">
                            U
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">User Account</p>
                            <p className="text-xs text-slate-500">Free Workspace</p>
                        </div>

                        <ChevronDown size={16} className="text-slate-500" />
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT: Everything displayed to the right of the sidebar */}
            <main className="ml-64 min-h-screen">
                {/* TOP BAR: Search, Notifications, and Profile Controls */}
                <header className="flex h-20 items-center justify-between border-b border-white/10 px-10">
                    {/* Search Bar */}
                    <div className="flex w-80 items-center gap-3 rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5">
                        {/* Search Icon */}
                        <Search size={18} className="text-slate-500" />

                        {/* Search Input */}
                        <input
                            type="text"
                            value={taskSearch}
                            onChange={(event) => setTaskSearch(event.target.value)}
                            placeholder="Search stats..."
                            className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
                        />
                    </div>

                    {/* Header Controls */}
                    <div className="flex items-center gap-5">
                        <Bell size={19} className="text-slate-400" />

                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold">
                                U
                            </div>
                            <span className="text-sm text-slate-300">User</span>
                        </div>
                    </div>
                </header>

                {/* MAIN PAGE CONTENT: Displays either the Dashboard or Project Details */}
                {selectedProject ? (
                    // displays the selected project's details page
                    <ProjectDetails
                        project={selectedProject}
                        tasks={taskList.filter((task) => task.projectId === selectedProject.id)}
                        onBack={() => setSelectedProjectId(null)}
                    />
                ) : (
                    // displays the main dashboard when no project is selected
                    <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
                        {/* Welcome Message and Page Introduction */}
                        <section className="flex items-center justify-between">
                            <div>
                                <p className="mb-2 text-sm text-violet-400">
                                    TUESDAY, DECEMBER 1, 2026
                                </p>

                                <h2 className="text-3xl font-bold tracking-tight">Welcome back!</h2>

                                <p className="mt-2 text-sm text-slate-400">
                                    Here's what's happening with your creative projects.
                                </p>
                            </div>

                            {/* New Project Button */}
                            <button
                                onClick={() => {
                                    setEditingProject(null);
                                    setShowProjectModal(true);
                                }}
                                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                            >
                                <Plus size={18} />
                                New Project
                            </button>
                        </section>

                        {/* OVERVIEW CARDS: Displays Important Workspace Statistics */}
                        <section className="grid grid-cols-6 gap-5">
                            {/* Active Projects Statistic */}
                            <StatCard
                                title="Active Projects"
                                value={activeProjects}
                                description="Currently in production"
                                icon={<FolderKanban size={20} />}
                                color="violet"
                            />

                            {/* Total Tasks Statistic */}
                            <StatCard
                                title="Total Tasks"
                                value={totalTasks}
                                description="Across all projects"
                                icon={<ListTodo size={20} />}
                                color="blue"
                            />

                            {/* Completed Tasks Statistic */}
                            <StatCard
                                title="Completed Tasks"
                                value={completedTasks}
                                description="Successfully finished"
                                icon={<CheckCircle2 size={20} />}
                                color="green"
                            />

                            {/* In-Progress Tasks Statistic */}
                            <StatCard
                                title="In Progress"
                                value={inProgressTasks}
                                description="Currently being worked on"
                                icon={<Clock3 size={20} />}
                                color="orange"
                            />

                            {/* Overdue Tasks Statistic */}
                            <StatCard
                                title="Overdue Tasks"
                                value={overdueTaskCount}
                                description="Past their due date"
                                icon={<Clock3 size={20} />}
                                color="orange"
                            />

                            {/* Upcoming Deadlines Statistic */}
                            <StatCard
                                title="Upcoming Deadlines"
                                value={upcomingTaskCount}
                                description="Due within 7 days"
                                icon={<CalendarDays size={20} />}
                                color="blue"
                            />
                        </section>

                        {/* PROJECTS SECTION: Displays User's Current Projects */}
                        <section>
                            {/* Section Heading and Project Navigation Placeholder */}
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-semibold">Recent Projects</h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Keep track of your creative work.
                                    </p>
                                </div>

                                <span className="flex items-center gap-1 text-sm text-violet-400">
                                    View all projects
                                    <ArrowUpRight size={16} />
                                </span>
                            </div>

                            {/* generates one project card for every saved project */}
                            <div className="grid grid-cols-2 gap-5">
                                {projectList.map((project) => (
                                    <ProjectCard
                                        key={project.id}
                                        project={project}
                                        tasks={taskList.filter(
                                            (task) => task.projectId === project.id,
                                        )}
                                        onOpen={() => setSelectedProjectId(project.id)}
                                        onEdit={(selectedProject) => {
                                            setEditingProject(selectedProject);
                                            setShowProjectModal(true);
                                        }}
                                        onDelete={() => {
                                            setDeletingProject(project);
                                        }}
                                    />
                                ))}
                            </div>
                        </section>

                        {/* UPCOMING DEADLINES: Displays Tasks Approaching Their Due Dates */}
                        <section>
                            {/* Section Heading */}
                            <div className="mb-5">
                                <h3 className="text-xl font-semibold">Upcoming Deadlines</h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Keep an eye on the tasks that need your attention.
                                </p>
                            </div>

                            {/* Upcoming Deadlines Container */}
                            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                                {/* generates a row for each upcoming task, showing the 5 nearest deadlines */}
                                {sortedUpcomingTasks.slice(0, 5).map((task) => (
                                    <div
                                        key={task.id}
                                        className="flex items-center justify-between gap-5 border-b border-white/5 px-6 py-5 last:border-0"
                                    >
                                        {/* Task Information */}
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-200">
                                                {task.title}
                                            </p>

                                            <p className="mt-1 truncate text-xs text-slate-500">
                                                {projectList.find(
                                                    (project) => project.id === task.projectId,
                                                )?.name ?? "Unknown Project"}
                                            </p>
                                        </div>

                                        {/* Task Priority */}
                                        <div className="shrink-0">
                                            <PriorityBadge priority={task.priority} />
                                        </div>

                                        {/* Task Due Date */}
                                        <div className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                                            <CalendarDays size={15} />
                                            Due {task.dueDate}
                                        </div>
                                    </div>
                                ))}

                                {/* displays a message when there are no upcoming deadlines */}
                                {sortedUpcomingTasks.length === 0 && (
                                    <div className="px-6 py-10 text-center text-sm text-slate-500">
                                        No upcoming deadline. You're all caught up!
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* TASK SECTION: Displays Simplified Task Overview */}
                        <section>
                            {/* Task Section Heading and Actions */}
                            <div className="mb-5 flex items-center justify-between">
                                {/* Task Section Introduction */}
                                <div>
                                    <h3 className="text-xl font-semibold">Task Overview</h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        A look at your recent tasks and priorities.
                                    </p>
                                </div>

                                {/* New Task Button */}
                                <button
                                    onClick={() => {
                                        setEditingTask(null);
                                        setShowTaskModal(true);
                                    }}
                                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
                                >
                                    <Plus size={18} />
                                    New Task
                                </button>
                            </div>

                            {/* TASK FILTERS: Allows users to narrow down the displayed tasks */}
                            <div className="mb-4 flex flex-wrap gap-3">
                                {/* Status Filter */}
                                <select
                                    value={statusFilter}
                                    onChange={(event) => setStatusFilter(event.target.value)}
                                    className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                                >
                                    <option value="All">All Statuses</option>
                                    <option value="To Do">To Do</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Completed">Completed</option>
                                </select>

                                {/* Priority Filter */}
                                <select
                                    value={priorityFilter}
                                    onChange={(event) => setPriorityFilter(event.target.value)}
                                    className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                                >
                                    <option value="All">All Priorities</option>
                                    <option value="Low">Low Priority</option>
                                    <option value="Medium">Medium Priority</option>
                                    <option value="High">High Priority</option>
                                </select>

                                {/* Project Filter */}
                                <select
                                    value={projectFilter}
                                    onChange={(event) => setProjectFilter(event.target.value)}
                                    className="rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500"
                                >
                                    <option value="All">All Projects</option>

                                    {projectList.map((project) => (
                                        <option key={project.id} value={String(project.id)}>
                                            {project.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Task List Container */}
                            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                                {/* Task Heading */}
                                <div className="grid grid-cols-[2fr_1.5fr_1fr_280px] border-b border-white/10 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    <span className="p1-[30px] text-left">Task</span>
                                    <span>Project</span>
                                    <span>Priority</span>
                                    <span>Status</span>

                                    <span></span>
                                </div>

                                {/* generates one row for every task that matches the current filters */}
                                {filteredTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        className="grid grid-cols-[2fr_1.5fr_1fr_280px] items-center border-b border-white/5 px-6 py-5 last:border-0"
                                    >
                                        {/* Task Name and Due Date */}
                                        <div className="flex items-center gap-3">
                                            {task.status === "Completed" ? (
                                                <CheckCircle2
                                                    size={18}
                                                    className="text-green-400"
                                                />
                                            ) : (
                                                <Circle size={18} className="text-slate-500" />
                                            )}

                                            <div>
                                                <p className="text-sm font-medium">{task.title}</p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Due {task.dueDate}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Associated Project */}
                                        <span className="text-sm text-slate-400">
                                            {projectList.find(
                                                (project) => project.id === task.projectId,
                                            )?.name ?? "Unknown Project"}
                                        </span>

                                        {/* Task Priority Badge */}
                                        <PriorityBadge priority={task.priority} />

                                        {/* Task Status and Actions */}
                                        <div className="grid grid-cols-[140px_auto_auto] items-center gap-4">
                                            {/* Task Status Badge */}
                                            <StatusBadge status={task.status} className="w-full" />

                                            {/* Edit Task Button */}
                                            <button
                                                onClick={() => {
                                                    // stores the selected task for editing
                                                    setEditingTask(task);

                                                    // opens the task modal
                                                    setShowTaskModal(true);
                                                }}
                                                className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-500/50 hover:bg-violet-500/10 hover:text-violet-300"
                                            >
                                                Edit
                                            </button>

                                            {/* Delete Task Button */}
                                            <button
                                                onClick={() => setDeletingTask(task)}
                                                className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:border-red-500/50 hover:bg-red-500/10"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {/* displays a message when no tasks match the current filters */}
                                {filteredTasks.length === 0 && (
                                    <div className="px-6 py-10 text-center text-sm text-slate-500">
                                        No tasks found. Try changing your search or filters.
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Footer */}
                        <footer className="border-t border-white/10 pt-6 text-center text-xs text-slate-600">
                            FrameForge © 2026. Your creative workspace.
                        </footer>
                    </div>
                )}
            </main>

            {/* displays the project modal when creating or editing a project */}
            {showProjectModal && (
                <ProjectModal
                    onClose={() => {
                        setShowProjectModal(false);
                        setEditingProject(null);
                    }}
                    onSave={handleSaveProject}
                    editingProject={editingProject}
                />
            )}

            {/* displays the task modal when creating or editing a task */}
            {showTaskModal && (
                <TaskModal
                    onClose={() => {
                        setShowTaskModal(false);
                        setEditingTask(null);
                    }}
                    onSave={handleSaveTask}
                    projects={projectList}
                    initialTask={editingTask ?? undefined}
                />
            )}

            {/* Delete Project Confirmation Dialog */}
            {deletingProject && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
                    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191A25] p-6 shadow-2xl">
                        {/* Dialog Heading */}
                        <h3 className="text-xl font-semibold text-white">Delete Project?</h3>

                        {/* Confirmation Message */}
                        <p className="mt-3 text-sm leading-relaxed text-slate-400">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-white">{deletingProject.name}</span>
                            ? This action cannot be undone.
                        </p>

                        {/* Dialog Actions */}
                        <div className="mt-6 flex justify-end gap-3">
                            {/* Cancel Button */}
                            <button
                                onClick={() => setDeletingProject(null)}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
                            >
                                Cancel
                            </button>

                            {/* Confirm Delete Button */}
                            <button
                                onClick={handleDeleteProject}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
                            >
                                Delete Project
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Task Confirmation Dialog */}
            {deletingTask && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
                    {/* Confirmation Dialog */}
                    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191A25] p-6 shadow-2xl">
                        {/* Dialog Title */}
                        <h3 className="text-xl font-semibold text-white">Delete Task?</h3>

                        {/* Confirmation Message */}
                        <p className="mt-3 text-sm leading-relaxed text-slate-400">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-white">{deletingTask.title}</span>?
                            This action cannot be undone.
                        </p>

                        {/* Dialog Actions */}
                        <div className="mt-6 flex justify-end gap-3">
                            {/* Cancel Button */}
                            <button
                                onClick={() => setDeletingTask(null)}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
                            >
                                Cancel
                            </button>

                            {/* Confirm Delete Button */}
                            <button
                                onClick={handleDeleteTask}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
                            >
                                Delete Task
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/*
    StatCard Component

    Purpose:
    Displays one statistic on the dashboard.

    Properties:
    - title: Name of the statistic.
    - value: Number being displayed.
    - description: Short explanation of the statistic.
    - icon: Icon representing the statistic.
    - color: Accent color used by the card.
*/

function StatCard({
    title,
    value,
    description,
    icon,
    color,
}: {
    title: string;
    value: number;
    description: string;
    icon: ReactNode;
    color: "violet" | "blue" | "green" | "orange";
}) {
    // maps each color option to its Tailwind CSS classes
    const colorStyles = {
        violet: "bg-violet-500/15 text-violet-400",
        blue: "bg-blue-500/15 text-blue-400",
        green: "bg-green-500/15 text-green-400",
        orange: "bg-orange-500/15 text-orange-400",
    };

    return (
        <div className="rounded-2xl border border-white/10 bg-[#191A25] p-5">
            <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-slate-400">{title}</p>

                {/* displays the icon using the selected accent color */}
                <div className={`rounded-xl p-2 ${colorStyles[color]}`}>{icon}</div>
            </div>

            <p className="text-3xl font-bold">{value}</p>

            <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
    );
}

/*
    ProjectCard Component

    Purpose:
    Displays an individual project and its completion progress.

    Properties:
    - project: The project being displayed.
    - tasks: The tasks that belong to this project.
    - onOpen: Opens the project's details page.
    - onEdit: Opens the project modal to edit this project.
    - onDelete: Opens the delete confirmation dialog for this project.
*/

function ProjectCard({
    project,
    tasks,
    onEdit,
    onDelete,
    onOpen,
}: {
    project: Project;
    tasks: Task[];
    onEdit: (project: Project) => void;
    onDelete: () => void;
    onOpen: () => void;
}) {
    // calculates project progress using its completed tasks
    const completedTasks = tasks.filter((task) => task.status === "Completed").length;

    // calculates the percentage of completed tasks
    const progress = tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);

    return (
        <div className="rounded-2xl border border-white/10 bg-[#191A25] p-6 transition hover:border-violet-500/40">
            {/* Project Category and Status */}
            <div className="mb-5 flex items-center justify-between">
                <span className="inline-flex shrink-0 whitespace-nowrap rounded-lg bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
                    {project.category}
                </span>

                <StatusBadge status={project.status} className="shrink-0" />
            </div>

            {/* Project Name and Description */}
            <button onClick={onOpen} className="block w-full text-left">
                <h4 className="text-lg font-semibold transition hover:text-violet-300">
                    {project.name}
                </h4>

                <p className="mt-2 text-sm text-slate-500">{project.description}</p>
            </button>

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
                    Deadline: {project.deadline}
                </div>

                {/* Project Actions */}
                <div className="flex items-center gap-2">
                    {/* Edit Project Button */}
                    <button
                        onClick={() => onEdit(project)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10 hover:text-violet-300"
                    >
                        <Pencil size={14} />
                        Edit
                    </button>

                    {/* Delete Project Button */}
                    <button
                        onClick={onDelete}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                    >
                        <Trash2 size={14} />
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}

/*
    StatusBadge Component

    Purpose:
    Displays a project's or task's current status.
    The badge color changes depending on the status.

    Properties:
    - status: The status text being displayed.
    - className: Optional extra Tailwind classes.
*/

function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
    // selects the appropriate style based on the status
    const styles =
        status === "Completed"
            ? "bg-green-500/10 text-green-400"
            : status === "In Progress"
              ? "bg-blue-500/10 text-blue-400"
              : "bg-slate-500/10 text-slate-400";

    return (
        <span
            className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-medium ${styles} ${className}`}
        >
            {status}
        </span>
    );
}

/*
    PriorityBadge Component

    Purpose:
    Displays the priority level of a task.
    The text color changes depending on the priority.

    Properties:
    - priority: The priority level being displayed.
*/

function PriorityBadge({ priority }: { priority: string }) {
    // assigns a different color to each priority level
    const styles =
        priority === "High"
            ? "text-red-400"
            : priority === "Medium"
              ? "text-yellow-400"
              : "text-slate-400";

    return <span className={`text-sm font-medium ${styles}`}>{priority}</span>;
}

// makes the App component available to the rest of the application
export default App;
