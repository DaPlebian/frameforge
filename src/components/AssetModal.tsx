/*
    AssetModal.tsx

    Purpose:
    Provides a form for adding and editing a project's assets.

    Responsibilities:
    - Collect asset information from the user.
    - Pre-fill the form when an existing asset is being edited.
    - Let the user choose the asset's production stage and the tasks it is used in.
    - Collect the first version's file when a new asset is added: an upload, or a path or link.
    - Send the completed asset information back to the page that opened it.

    How It Works:
    - New assets start as a "3D Model" with the "In Production" status.
    - The file is only asked for when adding an asset:
      later files are added as new versions from the asset's page.
    - A chosen file is uploaded when the form is submitted, before the asset is saved.

    This component does not directly modify the asset list.
    App.tsx is responsible for adding or updating the asset.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the asset types and the lists of asset categories and statuses
import {
    ASSET_CATEGORIES,
    ASSET_STATUSES,
    type Asset,
    type AssetCategory,
    type AssetDetails,
    type AssetStatus,
    type Stage,
    type Task,
    type VersionDetails,
} from "../data/projects";

// imports the helper that finds an asset's newest version
import { getLatestVersion } from "../utils/assets";

// imports the helper that sorts tasks with unfinished ones first
import { sortUnfinishedFirst } from "../utils/tasks";

// imports the hook that keeps track of the first version's file, and the input that shows it
import { useVersionFile } from "../hooks/useVersionFile";
import VersionFileInput from "./VersionFileInput";

// defines the information this component receives
interface AssetModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the asset information back (the first version is null when editing)
    onSave: (details: AssetDetails, firstVersion: VersionDetails | null) => void;

    // the project's stages, in pipeline order
    stages: Stage[];

    // the project's tasks
    tasks: Task[];

    // the asset being edited (null when adding a new asset)
    initialAsset: Asset | null;

    // the ID of the project the asset belongs to (uploaded files are stored in it)
    projectId: string;
}

// defines the AssetModal component
function AssetModal({ onClose, onSave, stages, tasks, initialAsset, projectId }: AssetModalProps) {
    // stores the asset information currently entered into the form
    const [name, setName] = useState(initialAsset?.name ?? "");

    const [description, setDescription] = useState(initialAsset?.description ?? "");

    const [category, setCategory] = useState<AssetCategory>(initialAsset?.category ?? "3D Model");

    const [status, setStatus] = useState<AssetStatus>(initialAsset?.status ?? "In Production");

    const [creator, setCreator] = useState(initialAsset?.creator ?? "");

    // stores the chosen stage's ID ("" means no stage, since a dropdown's value must be text)
    const [stageId, setStageId] = useState(initialAsset?.stageId ?? "");

    // stores the IDs of the tasks this asset is used in
    const [taskIds, setTaskIds] = useState<string[]>(initialAsset?.taskIds ?? []);

    // keeps track of the first version's file, and its note (only used when adding a new asset)
    const versionFile = useVersionFile(projectId);
    const [versionNote, setVersionNote] = useState("");

    // finds the newest version of the asset being edited (undefined when adding)
    const latestVersion = initialAsset ? getLatestVersion(initialAsset) : undefined;

    // lists the project's tasks, unfinished first, to choose from
    const taskOptions = sortUnfinishedFirst(tasks);

    // adds a task to the related tasks, or removes it if it was already chosen
    function toggleTask(taskId: string) {
        setTaskIds((currentIds) =>
            currentIds.includes(taskId)
                ? currentIds.filter((id) => id !== taskId)
                : [...currentIds, taskId],
        );
    }

    // handles the form when the user submits it
    // (async, since a new asset's file is uploaded first)
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        // makes sure the asset has a name and a creator
        if (!name.trim() || !creator.trim()) return;

        // a new asset uploads its file first (or uses the typed location), and stops if that fails
        const chosenFile = initialAsset ? null : await versionFile.upload();
        if (!initialAsset && !chosenFile) return;

        onSave(
            {
                name: name.trim(),
                description: description.trim(),
                category,
                creator: creator.trim(),
                // saves the chosen stage, or null when "No stage" is selected
                stageId: stageId || null,
                taskIds,
                status,
            },
            // only a new asset sends its first version
            chosenFile && { ...chosenFile, note: versionNote.trim() || "First version." },
        );
    }

    return (
        // Modal Background: covers the screen and places the form in the center
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5">
            {/* Asset Form */}
            <form
                onSubmit={handleSubmit}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#191A25] p-5 shadow-2xl sm:p-7"
            >
                {/* Modal Heading */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">
                            {initialAsset ? "Edit Asset" : "New Asset"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            {initialAsset
                                ? "Update this asset's information."
                                : "Add a file to this project's asset library."}
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={versionFile.isUploading}
                        className="rounded-lg px-3 py-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                {/* Asset Name */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Asset Name
                    </label>

                    <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Main Character Model"
                        required
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Asset Description */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>

                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Describe the asset (optional)..."
                        rows={2}
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Category and Status */}
                <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Asset Category */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Category
                        </label>

                        <select
                            value={category}
                            onChange={(event) => setCategory(event.target.value as AssetCategory)}
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        >
                            {ASSET_CATEGORIES.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Asset Status */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Status
                        </label>

                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value as AssetStatus)}
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        >
                            {ASSET_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* explains what choosing "Approved" does */}
                {status === "Approved" && (
                    <p className="-mt-3 mb-5 text-xs text-green-400">
                        Saving as Approved marks version {latestVersion?.number ?? 1} as the
                        approved version.
                    </p>
                )}

                {/* Creator and Stage */}
                <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Asset Creator */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Creator
                        </label>

                        <input
                            type="text"
                            value={creator}
                            onChange={(event) => setCreator(event.target.value)}
                            placeholder="Who made it?"
                            required
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        />
                    </div>

                    {/* Production Stage */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Production Stage
                        </label>

                        <select
                            value={stageId}
                            onChange={(event) => setStageId(event.target.value)}
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        >
                            <option value="">No stage</option>

                            {stages.map((stage, index) => (
                                <option key={stage.id} value={stage.id}>
                                    {index + 1}. {stage.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Related Tasks */}
                <fieldset className="mb-5">
                    <legend className="mb-1 text-sm font-medium text-slate-300">Used In</legend>

                    <p className="mb-2 text-xs text-slate-500">
                        The tasks in this project that use this asset.
                    </p>

                    {taskOptions.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                            This project has no tasks yet.
                        </p>
                    ) : (
                        <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-[#11121A] p-2">
                            {/* generates one checkbox for each task in the project */}
                            {taskOptions.map((task) => (
                                <label
                                    key={task.id}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-white/5"
                                >
                                    <input
                                        type="checkbox"
                                        checked={taskIds.includes(task.id)}
                                        onChange={() => toggleTask(task.id)}
                                        className="h-4 w-4 shrink-0 accent-violet-500"
                                    />

                                    <span className="min-w-0 flex-1 truncate text-slate-200">
                                        {task.title}
                                    </span>

                                    <span className="shrink-0 text-xs text-slate-500">
                                        {task.status}
                                    </span>
                                </label>
                            ))}
                        </div>
                    )}
                </fieldset>

                {/* FILE: the first version when adding, or the current version when editing */}
                {initialAsset ? (
                    <div className="mb-7 rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-xs text-slate-400">
                        Current file:{" "}
                        <span className="font-medium text-slate-200">
                            v{latestVersion?.number} · {latestVersion?.fileLocation}
                        </span>
                        <p className="mt-1 text-slate-500">
                            New files are added as new versions from the asset's page.
                        </p>
                    </div>
                ) : (
                    <fieldset className="mb-7 rounded-xl border border-white/10 p-4">
                        <legend className="px-1 text-sm font-medium text-slate-300">
                            Version 1
                        </legend>

                        {/* File: an upload, or a path or link */}
                        <div className="mb-4">
                            <VersionFileInput versionFile={versionFile} />
                        </div>

                        {/* Version Note */}
                        <label className="mb-2 block text-xs font-medium text-slate-400">
                            Version Note
                        </label>

                        <input
                            type="text"
                            value={versionNote}
                            onChange={(event) => setVersionNote(event.target.value)}
                            placeholder="First version."
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        />
                    </fieldset>
                )}

                {/* Form Action Buttons */}
                <div className="flex justify-end gap-3">
                    {/* Cancel Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={versionFile.isUploading}
                        className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={versionFile.isUploading}
                        className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                    >
                        {versionFile.isUploading
                            ? "Uploading…"
                            : initialAsset
                              ? "Save Changes"
                              : "Add Asset"}
                    </button>
                </div>
            </form>
        </div>
    );
}

// makes the AssetModal component available to other files
export default AssetModal;