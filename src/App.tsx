/*
    App.tsx

    Purpose:
    The root component of FrameForge. Holds all application data and
    arranges the layout around the current page.

    Responsibilities:
    - Check who is signed in, and show the sign-in page to anyone who isn't.
    - Load the signed-in user's data from the server, and store it in React state.
    - Save every change on the server before showing it.
    - Create, edit, and delete projects and tasks.
    - Add, edit, reorder, and delete production stages.
    - Change the signed-in user's account details from the Settings page.
    - Display the sidebar, the header, and the page that matches the current address.
    - Display the project and task modals and the delete confirmation dialogs.
    - Add the activity entries the server records to the activity history.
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
    AssetVersion,
    Comment,
    CommentDetails,
    Project,
    ProjectMember,
    ProjectRole,
    Stage,
    StageDetails,
    Task,
    TaskStatus,
    User,
    UserNotification,
    VersionDetails,
} from "./data/projects";

// imports the helper that returns today's date
import { getTodayISO } from "./utils/dates";

// imports the helper that finds an asset's newest version
import { getLatestVersion } from "./utils/assets";

// imports the helper that finds a project's stages in pipeline order
import { getProjectStages } from "./utils/stages";

// imports the helper that checks the signed-in user's role on a project
import { hasProjectRole } from "./utils/roles";

// imports the functions that load and save FrameForge's data on the server, and the loading states
import {
    addAssetVersion,
    addMember,
    approveAssetVersion,
    changeMemberRole,
    changePassword,
    createAsset,
    createComment,
    createProject,
    createStage,
    createTask,
    deleteAsset,
    deleteComment,
    deleteProject,
    deleteStage,
    deleteTask,
    fetchCurrentUser,
    fetchData,
    fetchNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    removeMember,
    saveStagePositions,
    signOut,
    signOutOtherSessions,
    updateAsset,
    updateProfile,
    updateProject,
    updateStage,
    updateTask,
    updateTaskStatus,
    ServerError,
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
import ProjectMembers from "./pages/ProjectMembers";
import AssetPage from "./pages/AssetPage";

// imports the task details page
import TaskDetails from "./pages/TaskDetails";

// imports the calendar page
import Calendar from "./pages/Calendar";

// imports the message shown for unknown addresses
import NotFound from "./components/NotFound";

// imports the settings page
import Settings from "./pages/Settings";

// imports the notifications page
import Notifications from "./pages/Notifications";

// imports the project modal used for creating and editing projects
import ProjectModal from "./components/ProjectModal";

// imports the task modal used for creating and editing tasks
import TaskModal from "./components/TaskModal";

// imports the shared delete confirmation dialog
import ConfirmDialog from "./components/ConfirmDialog";

// imports the message shown while the data loads, or if loading fails
import LoadScreen from "./components/LoadScreen";

// imports the context that shares the signed-in user with every page
import { CurrentUserContext } from "./data/user";

// imports the sign-in page shown to anyone who isn't signed in
import AuthPage from "./pages/AuthPage";

// imports the page opened by the links in FrameForge's emails
import EmailLinkPage from "./pages/EmailLinkPage";

// imports the message shown when a change couldn't be saved
import ErrorToast from "./components/ErrorToast";

// the most activity history entries kept in the app (the server sends the same number)
const MAX_ACTIVITIES = 200;

// how often the app checks for new notifications, in milliseconds (30 seconds)
const NOTIFICATION_CHECK_INTERVAL = 30_000;

// main application component
function App() {
    // stores the signed-in user (null until FrameForge knows who it is)
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    // stores and manages the current list of projects (empty until the server's data arrives)
    const [projectList, setProjectList] = useState<Project[]>([]);

    // stores the members of the user's projects
    const [memberList, setMemberList] = useState<ProjectMember[]>([]);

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

    // whether the sidebar is open on a narrow screen (wide screens always show it)
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    // stores the signed-in user's notifications (newest first)
    const [notificationList, setNotificationList] = useState<UserNotification[]>([]);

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

    // checks who is signed in and loads their data when the app starts,
    // and again after each "Try Again" or sign-in
    useEffect(() => {
        // becomes true if this load is no longer wanted (see the cleanup function below)
        let ignore = false;

        async function loadAllData() {
            try {
                // finds out who is signed in first; nothing loads until someone signs in
                const user = await fetchCurrentUser();
                if (ignore) return;

                if (!user) {
                    setLoadStatus("signedOut");
                    return;
                }

                const data = await fetchData();

                // skips the results if a newer load has replaced this one
                if (ignore) return;

                setCurrentUser(user);
                setProjectList(data.projects);
                setMemberList(data.members);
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

    // loads the user's notifications once their data is ready, then checks for new ones regularly
    useEffect(() => {
        if (loadStatus !== "ready") return;

        async function loadNotifications() {
            try {
                setNotificationList(await fetchNotifications());
            } catch (error) {
                // the next check tries again, so a failed one only needs logging
                console.error("Could not load notifications:", error);
            }
        }

        loadNotifications();
        const timer = setInterval(loadNotifications, NOTIFICATION_CHECK_INTERVAL);

        // stops checking when the user signs out (loadStatus is no longer "ready")
        return () => clearInterval(timer);
    }, [loadStatus]);

    // scrolls back to the top of the window whenever the page changes
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    // loads everything again (after a failed attempt, or after signing in)
    function reloadData() {
        setLoadStatus("loading");
        setLoadAttempt((currentAttempt) => currentAttempt + 1);
    }

    // signs the user out, then clears their data and shows the sign-in page
    async function handleSignOut() {
        try {
            await signOut();
        } catch (error) {
            console.error("Could not sign out:", error);
            setSaveError("Couldn't sign out. Check that the server is running, then try again.");
            return;
        }

        // the next person to sign in starts on the dashboard
        navigate("/", { replace: true });
        showSignIn();
    }

    // forgets everything belonging to the signed-in user, then shows the sign-in page
    function showSignIn() {
        setCurrentUser(null);
        setProjectList([]);
        setMemberList([]);
        setStageList([]);
        setTaskList([]);
        setAssetList([]);
        setCommentList([]);
        setActivityList([]);
        setNotificationList([]);
        setTaskSearch("");
        setSaveError(null);
        setLoadStatus("signedOut");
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
    // returns what the server sent back, or null if the change wasn't saved
    async function saveToServer<Result>(save: () => Promise<Result>): Promise<Result | null> {
        try {
            const result = await save();
            setSaveError(null);
            return result;
        } catch (error) {
            console.error("Could not save the change:", error);

            // the session has ended (for example, it expired), so the user needs to sign in again
            if (error instanceof ServerError && error.status === 401) {
                showSignIn();
                return null;
            }

            // shows the server's explanation if it gave one; otherwise the server probably isn't running
            setSaveError(
                error instanceof ServerError
                    ? `Your change couldn't be saved: ${error.message}`
                    : "Your change couldn't be saved. Check that the server is running, then try again.",
            );

            // someone else changed (409) or deleted (404) the item, so loads the newest data
            if (error instanceof ServerError && (error.status === 409 || error.status === 404)) {
                refreshData();
            }

            return null;
        }
    }

    // loads the newest data again without the loading screen, so open forms keep what was typed
    // (used after a conflict, to show the user what someone else changed)
    async function refreshData() {
        try {
            const data = await fetchData();

            setProjectList(data.projects);
            setMemberList(data.members);
            setStageList(data.stages);
            setTaskList(data.tasks);
            setAssetList(data.assets);
            setCommentList(data.comments);
            setActivityList(data.activities);
        } catch (error) {
            console.error("Could not reload FrameForge's data:", error);
        }
    }

    // adds an activity entry the server recorded to the top of the activity history
    // only the newest MAX_ACTIVITIES entries are kept
    function addActivity(activity: Activity) {
        setActivityList((currentActivities) =>
            [activity, ...currentActivities].slice(0, MAX_ACTIVITIES),
        );
    }

    // marks one notification as read (when it is opened)
    async function handleReadNotification(notificationId: string) {
        const result = await saveToServer(() => markNotificationRead(notificationId));
        if (result === null) return;

        setNotificationList((currentNotifications) =>
            currentNotifications.map((notification) =>
                notification.id === notificationId ? { ...notification, read: true } : notification,
            ),
        );
    }

    // marks all of the user's notifications as read
    async function handleReadAllNotifications() {
        const result = await saveToServer(() => markAllNotificationsRead());
        if (result === null) return;

        setNotificationList((currentNotifications) =>
            currentNotifications.map((notification) => ({ ...notification, read: true })),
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

    // the projects the user can add tasks to (Contributor or higher), for the task modal
    const editableProjects = projectList.filter((project) =>
        hasProjectRole(memberList, project.id, currentUser?.id, "contributor"),
    );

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
    async function handleSaveProject(
        projectData: Omit<Project, "id" | "revision">,
        templateId: string,
    ) {
        // checks whether the user is editing an existing project
        if (editingProject) {
            // finds the newest copy of the project (after a conflict, the one just reloaded)
            const latest =
                projectList.find((project) => project.id === editingProject.id) ?? editingProject;

            // combines the project's ID and newest revision with its new details
            const updatedProject: Project = {
                ...editingProject,
                ...projectData,
                revision: latest.revision,
            };

            // saves the change on the server first, and stops if that fails
            const activity = await saveToServer(() => updateProject(updatedProject));
            if (activity === null) return;

            // updates the matching project without changing its ID
            // (the server added 1 to its revision, so the app does too)
            setProjectList((currentProjects) =>
                currentProjects.map((project) =>
                    project.id === updatedProject.id
                        ? { ...updatedProject, revision: updatedProject.revision + 1 }
                        : project,
                ),
            );

            addActivity(activity);
        } else {
            // creates a new project with a unique ID (UUID)
            const newProject: Project = {
                ...projectData,
                id: crypto.randomUUID(),
                revision: 1,
            };

            // creates the new project's stages from the chosen template
            const newStages = createStagesFromTemplate(templateId, newProject.id);

            // saves the project and its stages together, and stops if that fails
            const activity = await saveToServer(() => createProject(newProject, newStages));
            if (activity === null) return;

            // adds the new project and its stages to the existing lists
            setProjectList((currentProjects) => [...currentProjects, newProject]);
            setStageList((currentStages) => [...currentStages, ...newStages]);

            // the server made the user the new project's owner
            if (currentUser) {
                setMemberList((currentMembers) => [
                    ...currentMembers,
                    {
                        ...currentUser,
                        projectId: newProject.id,
                        userId: currentUser.id,
                        role: "owner",
                    },
                ]);
            }

            addActivity(activity);
        }

        // closes the modal and clears the editing selection
        setShowProjectModal(false);
        setEditingProject(null);
    }

    // saves a newly created task or updates an existing task
    // if saving fails, the modal stays open so nothing the user typed is lost
    async function handleSaveTask(taskData: Omit<Task, "id" | "revision">) {
        // checks whether an existing task is being edited
        if (editingTask) {
            // finds the newest copy of the task (after a conflict, the one just reloaded)
            const latest = taskList.find((task) => task.id === editingTask.id) ?? editingTask;

            // combines the task's ID and newest revision with its new details
            const updatedTask: Task = { ...editingTask, ...taskData, revision: latest.revision };

            // saves the change on the server first, and stops if that fails
            const activity = await saveToServer(() => updateTask(updatedTask));
            if (activity === null) return;

            // updates the task without changing its ID, and adds 1 to its revision like the server
            setTaskList((currentTasks) =>
                currentTasks.map((task) =>
                    task.id === updatedTask.id
                        ? { ...updatedTask, revision: updatedTask.revision + 1 }
                        : task,
                ),
            );

            addActivity(activity);
        } else {
            // creates a new task with a unique ID (UUID)
            const newTask: Task = {
                ...taskData,
                id: crypto.randomUUID(),
                revision: 1,
            };

            // saves the new task on the server first, and stops if that fails
            const activity = await saveToServer(() => createTask(newTask));
            if (activity === null) return;

            // adds the new task to the existing task list
            setTaskList((currentTasks) => [...currentTasks, newTask]);

            addActivity(activity);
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
        const result = await saveToServer(() => deleteProject(deletingProject.id));
        if (result === null) return;

        // returns to the dashboard if the deleted project's page (or one of its task pages) is open
        if (projectMatch?.params.projectId === deletingProject.id) {
            navigate("/projects", { replace: true });
        }

        removeProjectFromState(deletingProject.id);

        // closes the confirmation dialog
        setDeletingProject(null);
    }

    // removes a project and everything in it from the app's lists
    // (used when the project is deleted, and when the user leaves it)
    function removeProjectFromState(projectId: string) {
        setProjectList((currentProjects) =>
            currentProjects.filter((project) => project.id !== projectId),
        );
        setMemberList((currentMembers) =>
            currentMembers.filter((member) => member.projectId !== projectId),
        );
        setStageList((currentStages) =>
            currentStages.filter((stage) => stage.projectId !== projectId),
        );
        setTaskList((currentTasks) => currentTasks.filter((task) => task.projectId !== projectId));
        setAssetList((currentAssets) =>
            currentAssets.filter((asset) => asset.projectId !== projectId),
        );
        setCommentList((currentComments) =>
            currentComments.filter((comment) => comment.projectId !== projectId),
        );
        setActivityList((currentActivities) =>
            currentActivities.filter((activity) => activity.projectId !== projectId),
        );
    }

    // deletes the selected task from the task list
    async function handleDeleteTask() {
        // checks whether a task has been selected
        if (!deletingTask) return;

        // deletes the task on the server first, and stops if that fails
        const activity = await saveToServer(() => deleteTask(deletingTask.id));
        if (activity === null) return;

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
        addActivity(activity);

        // closes the deletion confirmation dialog
        setDeletingTask(null);
    }

    // changes a task's status (used by the Board tab when a card is dropped in another column)
    async function handleChangeTaskStatus(taskId: string, status: TaskStatus) {
        // saves the new status on the server first, and stops if that fails
        const activity = await saveToServer(() => updateTaskStatus(taskId, status));
        if (activity === null) return;

        // changes the status, and adds 1 to the revision like the server did
        setTaskList((currentTasks) =>
            currentTasks.map((task) =>
                task.id === taskId ? { ...task, status, revision: task.revision + 1 } : task,
            ),
        );

        addActivity(activity);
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
            revision: 1,
            projectId,
            order: lastOrder + 1,
        };

        // saves the new stage on the server first, and stops if that fails
        const activity = await saveToServer(() => createStage(newStage));
        if (activity === null) return;

        setStageList((currentStages) => [...currentStages, newStage]);

        addActivity(activity);
    }

    // updates a stage's name and description without changing its ID, project, or position
    async function handleUpdateStage(stageId: string, details: StageDetails) {
        // finds the stage being updated
        const stage = stageList.find((item) => item.id === stageId);
        if (!stage) return;

        // saves the new details on the server first, and stops if that fails
        const updatedStage: Stage = { ...stage, ...details };
        const activity = await saveToServer(() => updateStage(updatedStage));
        if (activity === null) return;

        // shows the new details, and adds 1 to the revision like the server did
        setStageList((currentStages) =>
            currentStages.map((item) =>
                item.id === stageId
                    ? { ...updatedStage, revision: updatedStage.revision + 1 }
                    : item,
            ),
        );

        addActivity(activity);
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
        const result = await saveToServer(() =>
            saveStagePositions([
                { id: movingStage.id, order: neighbor.order },
                { id: neighbor.id, order: movingStage.order },
            ]),
        );
        if (result === null) return;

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
        const activity = await saveToServer(() => deleteStage(stageId));
        if (activity === null) return;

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

        addActivity(activity);
    }

    // adds a new asset to a project, starting with its first version
    async function handleAddAsset(
        projectId: string,
        details: AssetDetails,
        firstVersion: VersionDetails,
    ) {
        const today = getTodayISO();

        const newAsset: Asset = {
            ...details,
            id: crypto.randomUUID(),
            revision: 1,
            projectId,
            versions: [{ ...firstVersion, number: 1, createdAt: today }],
            // a new asset saved as Approved has its first version approved
            approvedVersion: details.status === "Approved" ? 1 : null,
            updatedAt: today,
        };

        // saves the new asset on the server first, and stops if that fails
        const activity = await saveToServer(() => createAsset(newAsset));
        if (activity === null) return;

        setAssetList((currentAssets) => [...currentAssets, newAsset]);

        addActivity(activity);
    }

    // updates an asset's information without changing its ID, project, or versions
    // saving it as Approved marks its newest version as the approved one
    async function handleUpdateAsset(assetId: string, details: AssetDetails) {
        // finds the asset being updated
        const asset = assetList.find((item) => item.id === assetId);
        if (!asset) return;

        const latestNumber = getLatestVersion(asset)?.number ?? null;

        // combines the asset with its new details
        const updatedAsset: Asset = {
            ...asset,
            ...details,
            approvedVersion: details.status === "Approved" ? latestNumber : asset.approvedVersion,
            updatedAt: getTodayISO(),
        };

        // saves the change on the server first, and stops if that fails
        const activity = await saveToServer(() => updateAsset(updatedAsset));
        if (activity === null) return;

        // shows the new details, and adds 1 to the revision like the server did
        setAssetList((currentAssets) =>
            currentAssets.map((item) =>
                item.id === assetId
                    ? { ...updatedAsset, revision: updatedAsset.revision + 1 }
                    : item,
            ),
        );

        addActivity(activity);
    }

    // deletes an asset, along with its version history and comments
    async function handleDeleteAsset(assetId: string) {
        // deletes the asset on the server first, and stops if that fails
        const activity = await saveToServer(() => deleteAsset(assetId));
        if (activity === null) return;

        setAssetList((currentAssets) => currentAssets.filter((asset) => asset.id !== assetId));

        setCommentList((currentComments) =>
            currentComments.filter(
                (comment) => !(comment.targetType === "asset" && comment.targetId === assetId),
            ),
        );

        // records the deletion (the asset's earlier history is kept)
        addActivity(activity);
    }

    // adds a new version to the end of an asset's history
    // the new version needs to be reviewed, so the asset's status changes to Awaiting Review
    async function handleAddVersion(assetId: string, details: VersionDetails) {
        // finds the asset getting the new version
        const asset = assetList.find((item) => item.id === assetId);
        if (!asset) return;

        // numbers the new version one after the newest
        const today = getTodayISO();
        const newVersion: AssetVersion = {
            ...details,
            number: (getLatestVersion(asset)?.number ?? 0) + 1,
            createdAt: today,
        };

        // saves the new version on the server first, and stops if that fails
        const activity = await saveToServer(() => addAssetVersion(assetId, newVersion));
        if (activity === null) return;

        setAssetList((currentAssets) =>
            currentAssets.map((item): Asset =>
                item.id === assetId
                    ? {
                          ...item,
                          versions: [...item.versions, newVersion],
                          status: "Awaiting Review",
                          updatedAt: today,
                          revision: item.revision + 1,
                      }
                    : item,
            ),
        );

        addActivity(activity);
    }

    // adds a comment; the server signs it with the current user and stamps it with the time
    async function handleAddComment(details: CommentDetails) {
        // saves the comment on the server first, and stops if that fails
        const saved = await saveToServer(() => createComment(details));
        if (saved === null) return;

        setCommentList((currentComments) => [...currentComments, saved.comment]);

        addActivity(saved.activity);
    }

    // deletes a comment
    async function handleDeleteComment(commentId: string) {
        // deletes the comment on the server first, and stops if that fails
        const result = await saveToServer(() => deleteComment(commentId));
        if (result === null) return;

        setCommentList((currentComments) =>
            currentComments.filter((comment) => comment.id !== commentId),
        );
    }

    // approves one of an asset's versions
    // approving the newest version also changes the asset's status to Approved
    async function handleApproveVersion(assetId: string, versionNumber: number) {
        // finds the asset being approved
        const asset = assetList.find((item) => item.id === assetId);
        if (!asset) return;

        const isNewest = versionNumber === getLatestVersion(asset)?.number;
        const status = isNewest ? "Approved" : asset.status;
        const today = getTodayISO();

        // saves the approval on the server first, and stops if that fails
        const activity = await saveToServer(() =>
            approveAssetVersion(assetId, versionNumber, status, today, asset.revision),
        );
        if (activity === null) return;

        setAssetList((currentAssets) =>
            currentAssets.map((item) =>
                item.id === assetId
                    ? {
                          ...item,
                          approvedVersion: versionNumber,
                          status,
                          updatedAt: today,
                          revision: item.revision + 1,
                      }
                    : item,
            ),
        );

        addActivity(activity);
    }

    // adds someone to a project; returns whether it worked, so the form knows whether to clear
    async function handleAddMember(
        projectId: string,
        email: string,
        role: ProjectRole,
    ): Promise<boolean> {
        const saved = await saveToServer(() => addMember(projectId, email, role));
        if (saved === null) return false;

        setMemberList((currentMembers) => [...currentMembers, saved.member]);
        addActivity(saved.activity);
        return true;
    }

    // changes a member's role
    async function handleChangeMemberRole(projectId: string, userId: string, role: ProjectRole) {
        const saved = await saveToServer(() => changeMemberRole(projectId, userId, role));
        if (saved === null) return;

        setMemberList((currentMembers) =>
            currentMembers.map((member) =>
                member.projectId === projectId && member.userId === userId ? saved.member : member,
            ),
        );
        addActivity(saved.activity);
    }

    // removes a member from a project; with the user's own ID, the user leaves the project
    async function handleRemoveMember(projectId: string, userId: string) {
        const activity = await saveToServer(() => removeMember(projectId, userId));
        if (activity === null) return;

        // after leaving, the project is no longer the user's, so it disappears from their lists
        if (userId === currentUser?.id) {
            navigate("/projects", { replace: true });
            removeProjectFromState(projectId);
            return;
        }

        setMemberList((currentMembers) =>
            currentMembers.filter(
                (member) => !(member.projectId === projectId && member.userId === userId),
            ),
        );

        // the server also unassigns the removed member's tasks in this project
        setTaskList((currentTasks) =>
            currentTasks.map((task) =>
                task.projectId === projectId && task.assigneeId === userId
                    ? { ...task, assigneeId: null }
                    : task,
            ),
        );

        addActivity(activity);
    }

    // changes the signed-in user's name and email
    // returns whether it worked, so the page knows whether to show "saved"
    async function handleUpdateProfile(name: string, email: string): Promise<boolean> {
        const user = await saveToServer(() => updateProfile(name, email));
        if (user === null) return false;
        
        setCurrentUser(user);

        // the member lists show each member's name and email, so the user's own rows change too
        // (comments and activity keep the name they were written under)
        setMemberList((currentMembers) =>
            currentMembers.map((member) =>
                member.userId === user.id
                    ? { ...member, name: user.name, email: user.email }
                    : member,
            ),
        );

        return true;
    }

    // leaves an emailed link's page for the dashboard, loading everything again
    // (after verifying an email the user is signed in; after a reset they see the sign-in page)
    function leaveEmailLinkPage() {
        navigate("/", { replace: true });
        reloadData();
    }

    // a link from a FrameForge email opens its own page, whether or not anyone is signed in
    if (location.pathname === "/verify-email" || location.pathname === "/reset-password") {
        return (
            <EmailLinkPage
                key={location.pathname}
                purpose={location.pathname === "/verify-email" ? "verify" : "reset"}
                onDone={leaveEmailLinkPage}
            />
        );
    }

    // shows only the sign-in page to anyone who isn't signed in
    if (loadStatus === "signedOut") {
        return <AuthPage onSignedIn={reloadData} />;
    }

    return (
        // shares the signed-in user with every page and component inside
        <CurrentUserContext value={currentUser}>
            {/* main container for the entire application */}
            <div className="min-h-screen bg-[#11121A] text-slate-100">
                {/* SIDEBAR: Logo, Main Navigation, and the Signed-In User */}
                <Sidebar
                    user={currentUser}
                    onSignOut={handleSignOut}
                    isOpen={isMenuOpen}
                    onClose={() => setIsMenuOpen(false)}
                />

                {/* MAIN CONTENT: Everything displayed to the right of the sidebar
                (lg:ml-64 leaves room for the sidebar on wide screens, where it is always shown) */}
                <main className="min-h-screen lg:ml-64">
                    {/* TOP BAR: Search, Notifications, and the Signed-In User */}
                    <Header
                        search={taskSearch}
                        onSearchChange={handleSearchChange}
                        user={currentUser}
                        onOpenMenu={() => setIsMenuOpen(true)}
                        unreadCount={
                            notificationList.filter((notification) => !notification.read).length
                        }
                    />

                    {/* MAIN PAGE CONTENT: a loading or error message until the data has loaded,
                    then the page that matches the current address */}
                    {loadStatus !== "ready" ? (
                        <LoadScreen status={loadStatus} onRetry={reloadData} />
                    ) : (
                        <Routes>
                            {/* Dashboard */}
                            <Route
                                path="/"
                                element={
                                    <Dashboard
                                        userName={currentUser?.name ?? ""}
                                        projects={projectList}
                                        members={memberList}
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
                                        members={memberList}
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

                                {/* Members Tab (/projects/:projectId/members) */}
                                <Route
                                    path="members"
                                    element={
                                        <ProjectMembers
                                            onAddMember={handleAddMember}
                                            onChangeRole={handleChangeMemberRole}
                                            onRemoveMember={handleRemoveMember}
                                        />
                                    }
                                />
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
                                        members={memberList}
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
                                        members={memberList}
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
                                        members={memberList}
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

                            {/* Notifications */}
                            <Route
                                path="/notifications"
                                element={
                                    <Notifications
                                        notifications={notificationList}
                                        projects={projectList}
                                        onRead={handleReadNotification}
                                        onReadAll={handleReadAllNotifications}
                                    />
                                }
                            />

                            {/* Settings */}
                            <Route
                                path="/settings"
                                element={
                                    <Settings
                                        projects={projectList}
                                        members={memberList}
                                        onUpdateProfile={handleUpdateProfile}
                                        onChangePassword={(currentPassword, newPassword) =>
                                            saveToServer(() =>
                                                changePassword(currentPassword, newPassword),
                                            )
                                        }
                                        onSignOutOthers={() => saveToServer(signOutOtherSessions)}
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
                        projects={editableProjects}
                        stages={stageList}
                        tasks={taskList}
                        members={memberList}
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
                {saveError && (
                    <ErrorToast message={saveError} onDismiss={() => setSaveError(null)} />
                )}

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
        </CurrentUserContext>
    );
}

// makes the App component available to the rest of the application
export default App;