/*
    App.tsx

    Purpose:
    The root component of FrameForge. Holds all application data and
    arranges the layout around the current page.

    Responsibilities:
    - Load all data from the server when the app starts, and store it in React state.
    - Save changes to projects, stages, and tasks on the server before showing them.
    - Create, edit, and delete projects and tasks.
    - Add, edit, reorder, and delete production stages.
    - Display the sidebar, the header, and the page that matches the current address.
    - Display the project and task modals and the delete confirmation dialogs.
    - Record what the user does in the activity history.
*/

// imports React's hooks for managing changing data
import { useEffect, useState } from "react";

// imports the router tools for choosing pages and reading the address
import { Route, Routes, useLocation, useMatch, useNavigate } from "react-router";

// imports the data types
import type {
    Activity,
    Asset,
    AssetDetails,
    Comment,
    CommentDetails,
    Project,
    Stage,
    StageDetails,
    Task,
    TaskStatus,
    VersionDetails,
} from "./data/projects";

// imports the helper that returns today's date and the current time
import { getNowTimestamp, getTodayISO } from "./utils/dates";

// imports the name of the current user
import { CURRENT_USER_NAME } from "./data/user";

// imports the helper that finds an asset's newest version
import { getLatestVersion } from "./utils/assets";

// imports the helper that finds a project's stages in pipeline order
import { getProjectStages } from "./utils/stages";

// imports the functions that load and save FrameForge's data on the server, and the loading states
import {
    createProject,
    createStage,
    createTask,
    deleteProject,
    deleteStage,
    deleteTask,
    fetchData,
    saveStagePositions,
    updateProject,
    updateStage,
    updateTask,
    updateTaskStatus,
    type LoadStatus,
} from "./data/api";

// imports the helper that creates a project's stages from a template
import { createStagesFromTemplate } from "./data/templates";

// imports the sidebar
import Sidebar from "./components/Sidebar";

// imports the top bar
import Header from "./components/Header";

// imports the dashboard page
import Dashboard from "./pages/Dashboard";

// imports the projects page
import Projects from "./pages/Projects";

// imports the tasks page
import Tasks from "./pages/Tasks";

// imports the asset library page
import AssetLibrary from "./pages/AssetLibrary";

// imports the project details page
import ProjectDetails from "./pages/ProjectDetails";

// imports the project tab pages
import ProjectOverview from "./pages/ProjectOverview";
import ProjectPipeline from "./pages/ProjectPipeline";
import ProjectBoard from "./pages/ProjectBoard";
import ProjectAssets from "./pages/ProjectAssets";
import ProjectAnalytics from "./pages/ProjectAnalysis";
import AssetPage from "./pages/AssetPage";

// imports the task details page
import TaskDetails from "./pages/TaskDetails";

// imports the calendar page
import Calendar from "./pages/Calendar";

// imports the message shown for unknown addresses
import NotFound from "./components/NotFound";

// imports the placeholder for pages that have not been built yet
import ComingSoon from "./pages/ComingSoon";

// imports the project modal used for creating and editing projects
import ProjectModal from "./components/ProjectModal";

// imports the task modal used for creating and editing tasks
import TaskModal from "./components/TaskModal";

// imports the shared delete confirmation dialog
import ConfirmDialog from "./components/ConfirmDialog";

// imports the message shown while the data loads, or if loading fails
import LoadScreen from "./components/LoadScreen";

// imports the message shown when a change couldn't be saved
import ErrorToast from "./components/ErrorToast";

// the most activity history entries kept, so the saved history doesn't grow forever
const MAX_ACTIVITIES = 200;

// main application component
function App() {
    // stores and manages the current list of projects (empty until the server's data arrives)
    const [projectList, setProjectList] = useState<Project[]>([]);

    // stores and manages the current list of production stages
    const [stageList, setStageList] = useState<Stage[]>([]);

    // stores and manages the current list of tasks
    const [taskList, setTaskList] = useState<Task[]>([]);

    // stores and manages the current list of assets
    const [assetList, setAssetList] = useState<Asset[]>([]);

    // stores and manages the current list of comments
    const [commentList, setCommentList] = useState<Comment[]>([]);

    // stores and manages the activity history (newest first)
    const [activityList, setActivityList] = useState<Activity[]>([]);

    // tracks whether the data is still loading, has loaded, or failed to load
    const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");

    // counts the attempts to load the data; increasing it makes the app load again
    const [loadAttempt, setLoadAttempt] = useState(0);

    // stores the message shown when a change couldn't be saved, or null when there is none
    const [saveError, setSaveError] = useState<string | null>(null);

    // provides a function for moving to a different page
    const navigate = useNavigate();

    // provides the current address
    const location = useLocation();

    // reads the project ID from the address when a project page or one of its task pages is open
    // 'end: false' also matches addresses that continue after the project ID
    const projectMatch = useMatch({ path: "/projects/:projectId", end: false });

    // reads the task ID from the address when a task page is open
    const taskMatch = useMatch("/projects/:projectId/tasks/:taskId");

    // stores the text currently entered into the task search bar
    const [taskSearch, setTaskSearch] = useState("");

    // tracks whether the project modal is currently visible
    const [showProjectModal, setShowProjectModal] = useState(false);

    // tracks which project is currently being edited
    const [editingProject, setEditingProject] = useState<Project | null>(null);

    // tracks which project is currently being deleted
    const [deletingProject, setDeletingProject] = useState<Project | null>(null);

    // tracks whether the task modal is currently visible
    const [showTaskModal, setShowTaskModal] = useState(false);

    // stores the task currently being edited
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // stores the task selected for deletion
    const [deletingTask, setDeletingTask] = useState<Task | null>(null);

    // loads all data from the server when the app starts, and again after each "Try Again"
    useEffect(() => {
        // becomes true if this load is no longer wanted (see the cleanup function below)
        let ignore = false;

        async function loadAllData() {
            try {
                const data = await fetchData();

                // skips the results if a newer load has replaced this one
                if (ignore) return;

                setProjectList(data.projects);
                setStageList(data.stages);
                setTaskList(data.tasks);
                setAssetList(data.assets);
                setCommentList(data.comments);
                setActivityList(data.activities);
                setLoadStatus("ready");
            } catch (error) {
                if (ignore) return;

                console.error("Could not load FrameForge's data:", error);
                setLoadStatus("error");
            }
        }

        loadAllData();

        // runs if the effect runs again before this load finishes, so its results are ignored
        return () => {
            ignore = true;
        };
    }, [loadAttempt]);

    // scrolls back to the top of the window whenever the page changes
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    // loads the data again after a failed attempt
    function handleRetryLoad() {
        setLoadStatus("loading");
        setLoadAttempt((currentAttempt) => currentAttempt + 1);
    }

    // updates the search text and opens the tasks page, where the results are shown
    // clearing the search does not change the page
    function handleSearchChange(search: string) {
        setTaskSearch(search);

        if (search && location.pathname !== "/tasks") {
            navigate("/tasks");
        }
    }

    // sends a change to the server, and shows an error message if it couldn't be saved
    // returns true if the change was saved, so the caller knows whether to show it
    async function saveToServer(save: () => Promise<void>): Promise<boolean> {
        try {
            await save();
            setSaveError(null);
            return true;
        } catch (error) {
            console.error("Could not save the changes:", error);
            setSaveError(
                "Your change couldn't be saved. Check that the server is running, then try again.",
            );
            return false;
        }
    }

    // records something the current user did in the activity history
    // new entries go first, and only the newest MAX_ACTIVITIES entries are kept
    function logActivity(projectId: string, action: string, targetName: string, detail = "") {
        const newActivity: Activity = {
            id: crypto.randomUUID(),
            projectId,
            author: CURRENT_USER_NAME,
            action,
            targetName,
            detail,
            createdAt: getNowTimestamp(),
        };

        setActivityList((currentActivities) =>
            [newActivity, ...currentActivities].slice(0, MAX_ACTIVITIES),
        );
    }

    // opens the project modal to create a new project
    function handleNewProject() {
        setEditingProject(null);
        setShowProjectModal(true);
    }

    // opens the project modal to edit the given project
    function handleEditProject(project: Project) {
        setEditingProject(project);
        setShowProjectModal(true);
    }

    // opens the task modal to create a new task
    function handleNewTask() {
        setEditingTask(null);
        setShowTaskModal(true);
    }

    // opens the task modal to edit the given task
    function handleEditTask(task: Task) {
        setEditingTask(task);
        setShowTaskModal(true);
    }

    // saves a newly created project or updates an existing project
    // new projects also receive the stages of the chosen template
    // if saving fails, the modal stays open so nothing the user typed is lost
    async function handleSaveProject(projectData: Omit<Project, "id">, templateId: string) {
        // checks whether the user is editing an existing project
        if (editingProject) {
            // combines the project's ID with its new details
            const updatedProject: Project = { ...editingProject, ...projectData };

            // saves the change on the server first, and stops if that fails
            const saved = await saveToServer(() => updateProject(updatedProject));
            if (!saved) return;

            // updates the matching project without changing its ID
            setProjectList((currentProjects) =>
                currentProjects.map((project) =>
                    project.id === updatedProject.id ? updatedProject : project,
                ),
            );

            logActivity(editingProject.id, "updated project", projectData.name);
        } else {
            // creates a new project with a unique ID (UUID)
            const newProject: Project = {
                ...projectData,
                id: crypto.randomUUID(),
            };

            // creates the new project's stages from the chosen template
            const newStages = createStagesFromTemplate(templateId, newProject.id);

            // saves the project and its stages together, and stops if that fails
            const saved = await saveToServer(() => createProject(newProject, newStages));
            if (!saved) return;

            // adds the new project and its stages to the existing lists
            setProjectList((currentProjects) => [...currentProjects, newProject]);
            setStageList((currentStages) => [...currentStages, ...newStages]);

            logActivity(newProject.id, "created project", newProject.name);
        }

        // closes the modal and clears the editing selection
        setShowProjectModal(false);
        setEditingProject(null);
    }

    // saves a newly created task or updates an existing task
    // if saving fails, the modal stays open so nothing the user typed is lost
    async function handleSaveTask(taskData: Omit<Task, "id">) {
        // checks whether an existing task is being edited
        if (editingTask) {
            // combines the task's ID with its new details
            const updatedTask: Task = { ...editingTask, ...taskData };

            // saves the change on the server first, and stops if that fails
            const saved = await saveToServer(() => updateTask(updatedTask));
            if (!saved) return;

            // updates the selected task while preserving its ID
            setTaskList((currentTasks) =>
                currentTasks.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
            );

            // records a status change as a move, and any other change as an update
            if (taskData.status !== editingTask.status) {
                logActivity(taskData.projectId, "moved", taskData.title, `to ${taskData.status}`);
            } else {
                logActivity(taskData.projectId, "updated task", taskData.title);
            }
        } else {
            // creates a new task with a unique ID (UUID)
            const newTask: Task = {
                ...taskData,
                id: crypto.randomUUID(),
            };

            // saves the new task on the server first, and stops if that fails
            const saved = await saveToServer(() => createTask(newTask));
            if (!saved) return;

            // adds the new task to the existing task list
            setTaskList((currentTasks) => [...currentTasks, newTask]);

            logActivity(newTask.projectId, "created task", newTask.title);
        }

        // closes the task modal and clears the editing selection
        setShowTaskModal(false);
        setEditingTask(null);
    }

    // deletes the project selected for deletion
    async function handleDeleteProject() {
        // makes sure a project has actually been selected
        if (!deletingProject) return;

        // deletes the project on the server first, and stops if that fails
        const saved = await saveToServer(() => deleteProject(deletingProject.id));
        if (!saved) return;

        // returns to the dashboard if the deleted project's page (or one of its task pages) is open
        if (projectMatch?.params.projectId === deletingProject.id) {
            navigate("/projects", { replace: true });
        }

        // removes the selected project from the project list
        setProjectList((currentProjects) =>
            currentProjects.filter((project) => project.id !== deletingProject.id),
        );

        // removes all stages associated with the deleted project
        setStageList((currentStages) =>
            currentStages.filter((stage) => stage.projectId !== deletingProject.id),
        );

        // removes all tasks associated with the deleted project
        setTaskList((currentTasks) =>
            currentTasks.filter((task) => task.projectId !== deletingProject.id),
        );

        // removes all assets associated with the deleted project
        setAssetList((currentAssets) =>
            currentAssets.filter((asset) => asset.projectId !== deletingProject.id),
        );

        // removes all comments on the deleted project's tasks and assets
        setCommentList((currentComments) =>
            currentComments.filter((comment) => comment.projectId !== deletingProject.id),
        );

        // removes the deleted project's activity history
        setActivityList((currentActivities) =>
            currentActivities.filter((activity) => activity.projectId !== deletingProject.id),
        );

        // closes the confirmation dialog
        setDeletingProject(null);
    }

    // deletes the selected task from the task list
    async function handleDeleteTask() {
        // checks whether a task has been selected
        if (!deletingTask) return;

        // deletes the task on the server first, and stops if that fails
        const saved = await saveToServer(() => deleteTask(deletingTask.id));
        if (!saved) return;

        // returns to the project page if the deleted task's page is open
        if (taskMatch?.params.taskId === deletingTask.id) {
            navigate(`/projects/${deletingTask.projectId}`, { replace: true });
        }

        // removes the selected task, and removes it from the dependencies of any task that waited on it
        setTaskList((currentTasks) =>
            currentTasks
                .filter((task) => task.id !== deletingTask.id)
                .map((task) =>
                    task.dependsOn.includes(deletingTask.id)
                        ? {
                              ...task,
                              dependsOn: task.dependsOn.filter((id) => id !== deletingTask.id),
                          }
                        : task,
                ),
        );

        // keeps every asset, but removes the deleted task from the tasks they are used in
        setAssetList((currentAssets) =>
            currentAssets.map((asset) =>
                asset.taskIds.includes(deletingTask.id)
                    ? { ...asset, taskIds: asset.taskIds.filter((id) => id !== deletingTask.id) }
                    : asset,
            ),
        );

        // removes the deleted task's comments
        setCommentList((currentComments) =>
            currentComments.filter(
                (comment) =>
                    !(comment.targetType === "task" && comment.targetId === deletingTask.id),
            ),
        );

        // records the deletion (the task's earlier history is kept)
        logActivity(deletingTask.projectId, "deleted task", deletingTask.title);

        // closes the deletion confirmation dialog
        setDeletingTask(null);
    }

    // changes a task's status (used by the Board tab when a card is dropped in another column)
    async function handleChangeTaskStatus(taskId: string, status: TaskStatus) {
        //saves the new status on the server first, and stops if that task fails
        const saved = await saveToServer(() => updateTaskStatus(taskId, status));
        if (!saved) return;

        setTaskList((currentTasks) =>
            currentTasks.map((task) => (task.id === taskId ? { ...task, status } : task)),
        );

        // records the move in the activity history
        const movedTask = taskList.find((task) => task.id === taskId);
        if (movedTask) {
            logActivity(movedTask.projectId, "moved", movedTask.title, `to ${status}`);
        }
    }

    // adds a new stage to the end of a project's pipeline
    async function handleAddStage(projectId: string, details: StageDetails) {
        // finds the highest position in this project's pipeline (-1 when it has no stages)
        const lastOrder = Math.max(
            -1,
            ...getProjectStages(stageList, projectId).map((stage) => stage.order),
        );

        // creates the new stage one position after the last one
        const newStage: Stage = {
            ...details,
            id: crypto.randomUUID(),
            projectId,
            order: lastOrder + 1,
        };

        // saves the new stage on the server first, and stops if that fails
        const saved = await saveToServer(() => createStage(newStage));
        if (!saved) return;

        setStageList((currentStages) => [...currentStages, newStage]);

        logActivity(projectId, "added stage", details.name);
    }

    // updates a stage's name and description without changing its ID, project, or position
    async function handleUpdateStage(stageId: string, details: StageDetails) {
        // finds the stage being updated
        const stage = stageList.find((item) => item.id === stageId);
        if (!stage) return;

        // saves the new details on the server first, and stops if that fails
        const updatedStage: Stage = { ...stage, ...details };
        const saved = await saveToServer(() => updateStage(updatedStage));
        if (!saved) return;

        setStageList((currentStages) =>
            currentStages.map((item) => (item.id === stageId ? updatedStage : item)),
        );

        logActivity(stage.projectId, "updated stage", details.name);
    }

    // moves a stage one position earlier (-1) or later (1) by swapping places with its neighbor
    async function handleMoveStage(stageId: string, direction: -1 | 1) {
        // finds the stage being moved
        const movingStage = stageList.find((stage) => stage.id === stageId);
        if (!movingStage) return;

        // finds the stage next to it, in the direction it is moving
        const projectStages = getProjectStages(stageList, movingStage.projectId);
        const position = projectStages.findIndex((stage) => stage.id === stageId);
        const neighbor: Stage | undefined = projectStages[position + direction];

        // stops if the stage is already first or last
        if (!neighbor) return;

        // saves the swapped positions on the server first, and stops if that fails
        const saved = await saveToServer(() =>
            saveStagePositions([
                { id: movingStage.id, order: neighbor.order },
                { id: neighbor.id, order: movingStage.order },
            ]),
        );
        if (!saved) return;

        // swaps the two stages' positions
        setStageList((currentStages) =>
            currentStages.map((stage) => {
                if (stage.id === movingStage.id) return { ...stage, order: neighbor.order };
                if (stage.id === neighbor.id) return { ...stage, order: movingStage.order };
                return stage;
            }),
        );
    }

    // deletes a stage and moves its tasks and assets to Unassigned
    async function handleDeleteStage(stageId: string) {
        // deletes the stage on the server first, and stops if that fails
        const saved = await saveToServer(() => deleteStage(stageId));
        if (!saved) return;

        // records the deletion in the activity history
        const deletedStage = stageList.find((stage) => stage.id === stageId);
        if (deletedStage) {
            logActivity(deletedStage.projectId, "deleted stage", deletedStage.name);
        }

        // removes the stage from the stage list
        setStageList((currentStages) => currentStages.filter((stage) => stage.id !== stageId));

        // keeps the stage's tasks, but removes them from the deleted stage
        setTaskList((currentTasks) =>
            currentTasks.map((task) =>
                task.stageId === stageId ? { ...task, stageId: null } : task,
            ),
        );

        // keeps the stage's assets, but removes them from the deleted stage
        setAssetList((currentAssets) =>
            currentAssets.map((asset) =>
                asset.stageId === stageId ? { ...asset, stageId: null } : asset,
            ),
        );
    }

    // adds a new asset to a project, starting with its first version
    function handleAddAsset(
        projectId: string,
        details: AssetDetails,
        firstVersion: VersionDetails,
    ) {
        const today = getTodayISO();

        const newAsset: Asset = {
            ...details,
            id: crypto.randomUUID(),
            projectId,
            versions: [{ ...firstVersion, number: 1, createdAt: today }],
            // a new asset saved as Approved has its first version approved
            approvedVersion: details.status === "Approved" ? 1 : null,
            updatedAt: today,
        };

        setAssetList((currentAssets) => [...currentAssets, newAsset]);

        logActivity(projectId, "added asset", newAsset.name);
    }

    // updates an asset's information without changing its ID, project, or versions
    // saving it as Approved marks its newest version as the approved one
    function handleUpdateAsset(assetId: string, details: AssetDetails) {
        setAssetList((currentAssets) =>
            currentAssets.map((asset) => {
                if (asset.id !== assetId) return asset;

                const latestNumber = getLatestVersion(asset)?.number ?? null;

                return {
                    ...asset,
                    ...details,
                    approvedVersion:
                        details.status === "Approved" ? latestNumber : asset.approvedVersion,
                    updatedAt: getTodayISO(),
                };
            }),
        );

        const updatedAsset = assetList.find((asset) => asset.id === assetId);
        if (updatedAsset) {
            logActivity(updatedAsset.projectId, "updated asset", details.name);
        }
    }

    // deletes an asset, along with its version history and comments
    function handleDeleteAsset(assetId: string) {
        // records the deletion in the activity history
        const deletedAsset = assetList.find((asset) => asset.id === assetId);
        if (deletedAsset) {
            logActivity(deletedAsset.projectId, "deleted asset", deletedAsset.name);
        }

        setAssetList((currentAssets) => currentAssets.filter((asset) => asset.id !== assetId));

        setCommentList((currentComments) =>
            currentComments.filter(
                (comment) => !(comment.targetType === "asset" && comment.targetId === assetId),
            ),
        );
    }

    // adds a new version to the end of an asset's history
    // the new version needs to be reviewed, so the asset's status changes to Awaiting Review
    function handleAddVersion(assetId: string, details: VersionDetails) {
        setAssetList((currentAssets) =>
            currentAssets.map((asset): Asset => {
                if (asset.id !== assetId) return asset;

                const today = getTodayISO();
                const nextNumber = (getLatestVersion(asset)?.number ?? 0) + 1;

                return {
                    ...asset,
                    versions: [
                        ...asset.versions,
                        { ...details, number: nextNumber, createdAt: today },
                    ],
                    status: "Awaiting Review",
                    updatedAt: today,
                };
            }),
        );

        // records the new version in the activity history
        const changedAsset = assetList.find((asset) => asset.id === assetId);
        if (changedAsset) {
            const versionNumber = (getLatestVersion(changedAsset)?.number ?? 0) + 1;
            logActivity(
                changedAsset.projectId,
                `added version ${versionNumber} of`,
                changedAsset.name,
            );
        }
    }

    // adds a comment, signed by the current user and stamped with the current time
    function handleAddComment(details: CommentDetails) {
        const newComment: Comment = {
            ...details,
            id: crypto.randomUUID(),
            author: CURRENT_USER_NAME,
            createdAt: getNowTimestamp(),
        };

        setCommentList((currentComments) => [...currentComments, newComment]);

        // records the comment in the activity history, using the name of what was commented on
        const targetName =
            details.targetType === "task"
                ? taskList.find((task) => task.id === details.targetId)?.title
                : assetList.find((asset) => asset.id === details.targetId)?.name;

        logActivity(details.projectId, "commented on", targetName ?? "an item");
    }

    // deletes a comment
    function handleDeleteComment(commentId: string) {
        setCommentList((currentComments) =>
            currentComments.filter((comment) => comment.id !== commentId),
        );
    }

    // approves one of an asset's versions
    // approving the newest version also changes the asset's status to Approved
    function handleApproveVersion(assetId: string, versionNumber: number) {
        setAssetList((currentAssets) =>
            currentAssets.map((asset): Asset => {
                if (asset.id !== assetId) return asset;

                const isNewest = versionNumber === getLatestVersion(asset)?.number;

                return {
                    ...asset,
                    approvedVersion: versionNumber,
                    status: isNewest ? "Approved" : asset.status,
                    updatedAt: getTodayISO(),
                };
            }),
        );

        // records the approval in the activity history
        const approvedAsset = assetList.find((asset) => asset.id === assetId);
        if (approvedAsset) {
            logActivity(
                approvedAsset.projectId,
                `approved version ${versionNumber} of`,
                approvedAsset.name,
            );
        }
    }

    return (
        // main container for the entire application
        <div className="min-h-screen bg-[#11121A] text-slate-100">
            {/* SIDEBAR: Logo and Main Navigation */}
            <Sidebar />

            {/* MAIN CONTENT: Everything displayed to the right of the sidebar */}
            <main className="ml-64 min-h-screen">
                {/* TOP BAR: Search, Notifications, and Profile Controls */}
                <Header search={taskSearch} onSearchChange={handleSearchChange} />

                {/* MAIN PAGE CONTENT: a loading or error message until the data has loaded,
                    then the page that matches the current address */}
                {loadStatus !== "ready" ? (
                    <LoadScreen status={loadStatus} onRetry={handleRetryLoad} />
                ) : (
                    <Routes>
                        {/* Dashboard */}
                        <Route
                            path="/"
                            element={
                                <Dashboard
                                    projects={projectList}
                                    tasks={taskList}
                                    activities={activityList}
                                    onNewProject={handleNewProject}
                                    onEditProject={handleEditProject}
                                    onDeleteProject={(project) => setDeletingProject(project)}
                                />
                            }
                        />

                        {/* Project Details: a layout whose tabs are the routes nested inside it */}
                        <Route
                            path="/projects/:projectId"
                            element={
                                <ProjectDetails
                                    projects={projectList}
                                    stages={stageList}
                                    tasks={taskList}
                                    assets={assetList}
                                    comments={commentList}
                                    activities={activityList}
                                />
                            }
                        >
                            {/* Overview Tab (/projects/:projectId) */}
                            <Route index element={<ProjectOverview />} />

                            {/* Pipeline Tab (/projects/:projectId/pipeline) */}
                            <Route
                                path="pipeline"
                                element={
                                    <ProjectPipeline
                                        onAddStage={handleAddStage}
                                        onUpdateStage={handleUpdateStage}
                                        onMoveStage={handleMoveStage}
                                        onDeleteStage={handleDeleteStage}
                                    />
                                }
                            />

                            {/* Board Tab (/projects/:projectId/board) */}
                            <Route
                                path="board"
                                element={
                                    <ProjectBoard onChangeTaskStatus={handleChangeTaskStatus} />
                                }
                            />

                            {/* Assets Tab (/projects/:projectId/assets) */}
                            <Route
                                path="assets"
                                element={
                                    <ProjectAssets
                                        onAddAsset={handleAddAsset}
                                        onUpdateAsset={handleUpdateAsset}
                                        onDeleteAsset={handleDeleteAsset}
                                    />
                                }
                            />

                            {/* Asset Page (/projects/:projectId/assets/:assetId) */}
                            <Route
                                path="assets/:assetId"
                                element={
                                    <AssetPage
                                        onUpdateAsset={handleUpdateAsset}
                                        onDeleteAsset={handleDeleteAsset}
                                        onAddVersion={handleAddVersion}
                                        onApproveVersion={handleApproveVersion}
                                        onAddComment={handleAddComment}
                                        onDeleteComment={handleDeleteComment}
                                    />
                                }
                            />

                            {/* Analytics Tab (/projects/:projectId/analytics) */}
                            <Route path="analytics" element={<ProjectAnalytics />} />
                        </Route>

                        {/* Task Details */}
                        <Route
                            path="/projects/:projectId/tasks/:taskId"
                            element={
                                <TaskDetails
                                    projects={projectList}
                                    stages={stageList}
                                    tasks={taskList}
                                    assets={assetList}
                                    comments={commentList}
                                    onEditTask={handleEditTask}
                                    onAddComment={handleAddComment}
                                    onDeleteComment={handleDeleteComment}
                                    onDeleteTask={(task) => setDeletingTask(task)}
                                />
                            }
                        />

                        {/* My Projects */}
                        <Route
                            path="/projects"
                            element={
                                <Projects
                                    projects={projectList}
                                    tasks={taskList}
                                    onNewProject={handleNewProject}
                                    onEditProject={handleEditProject}
                                    onDeleteProject={(project) => setDeletingProject(project)}
                                />
                            }
                        />

                        {/* My Tasks */}
                        <Route
                            path="/tasks"
                            element={
                                <Tasks
                                    projects={projectList}
                                    stages={stageList}
                                    tasks={taskList}
                                    search={taskSearch}
                                    onNewTask={handleNewTask}
                                    onEditTask={handleEditTask}
                                    onDeleteTask={(task) => setDeletingTask(task)}
                                />
                            }
                        />

                        {/* Asset Library */}
                        <Route
                            path="/assets"
                            element={
                                <AssetLibrary
                                    projects={projectList}
                                    stages={stageList}
                                    assets={assetList}
                                />
                            }
                        />

                        {/* Calendar (placeholder until Phase 14) */}
                        <Route
                            path="/calendar"
                            element={<Calendar projects={projectList} tasks={taskList} />}
                        />

                        {/* Settings (placeholder until Phase 16) */}
                        <Route
                            path="/settings"
                            element={
                                <ComingSoon
                                    title="Settings"
                                    message="Account, team, and workspace preferences."
                                    phase="16"
                                />
                            }
                        />

                        {/* any address that doesn't match a page above */}
                        <Route
                            path="*"
                            element={
                                <NotFound
                                    title="Page not found"
                                    message="The page you're looking for doesn't exist."
                                />
                            }
                        />
                    </Routes>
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
                    stages={stageList}
                    tasks={taskList}
                    initialTask={editingTask ?? undefined}
                />
            )}

            {/* Delete Project Confirmation Dialog */}
            {deletingProject && (
                <ConfirmDialog
                    title="Delete Project?"
                    itemName={deletingProject.name}
                    details="All of its stages, tasks, and assets will also be deleted."
                    confirmLabel="Delete Project"
                    onConfirm={handleDeleteProject}
                    onCancel={() => setDeletingProject(null)}
                />
            )}

            {/* Save Error Message */}
            {saveError && <ErrorToast message={saveError} onDismiss={() => setSaveError(null)} />}

            {/* Delete Task Confirmation Dialog */}
            {deletingTask && (
                <ConfirmDialog
                    title="Delete Task?"
                    itemName={deletingTask.title}
                    confirmLabel="Delete Task"
                    onConfirm={handleDeleteTask}
                    onCancel={() => setDeletingTask(null)}
                />
            )}
        </div>
    );
}

// makes the App component available to the rest of the application
export default App;
