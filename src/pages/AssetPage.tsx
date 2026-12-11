/*
    AssetPage.tsx

    Purpose:
    Displays the page for a single asset, inside its project's Assets tab.

    Responsibilities:
    - Find the asset whose ID is in the address and display its information.
    - Display the version history, newest first, marking the newest and approved versions.
    - Show each uploaded file's preview, size, and Open and Download buttons, and
      warn about files that are missing or share their contents with another file.
    - Let the user add a new version (uploading its file, or with a path or link),
      and approve a version.
    - List the tasks the asset is used in, linking to each one.
    - Allow the asset to be edited or deleted.
    - Provide navigation back to the Assets tab.
    - Display the asset's comments and let the user add new ones.

    How It Works:
    - This page is nested inside ProjectDetails, so the project header and tabs stay visible.
    - The project, its stages, tasks, and assets come from ProjectDetails through 'useOutletContext'.
    - Changes are sent to App.tsx through the functions it passes in.
*/

// imports React's hooks and types
import { useState, type FormEvent, type ReactNode } from "react";

// imports the router tools for links, moving between pages, and reading the address
import { Link, useNavigate, useOutletContext, useParams } from "react-router";

// imports icons from the Lucide React library
import {
    AlignLeft,
    ArrowLeft,
    BadgeCheck,
    CalendarDays,
    Check,
    Download,
    ExternalLink,
    FileText,
    Hash,
    History,
    Info,
    Layers,
    ListChecks,
    Pencil,
    Plus,
    Trash2,
    User,
    type LucideIcon,
} from "lucide-react";

// imports the shared components
import AssetThumbnail from "../components/AssetThumbnail";
import AssetModal from "../components/AssetModal";
import ConfirmDialog from "../components/ConfirmDialog";
import NotFound from "../components/NotFound";
import { StatusBadge, TaskStateIcon } from "../components/Badges";

// imports the helper functions
import { getAssetStageName, getLatestVersion, hasOlderApprovedVersion } from "../utils/assets";
import { isTaskBlocked } from "../utils/dependencies";
import { formatDate } from "../utils/dates";
import { sortUnfinishedFirst } from "../utils/tasks";

// imports the upload helpers and the StoredFile type
import { canShowInBrowser, getFileExtension, isImageFile, type StoredFile } from "../data/files";
import { formatFileSize, getFileAddress } from "../utils/files";

// imports the role comparison helper and the AssetDetails, AssetVersion, CommentDetails, and VersionDetails types
import {
    hasRole,
    type AssetDetails,
    type AssetVersion,
    type CommentDetails,
    type VersionDetails,
} from "../data/projects";

// imports the comment section and the helper that finds an asset's comments
import CommentSection from "../components/CommentSection";
import { getComments } from "../utils/comments";

// imports the hook that keeps track of a new version's file, and the input that shows it
import { useVersionFile } from "../hooks/useVersionFile";
import VersionFileInput from "../components/VersionFileInput";

// imports the type of the information shared by ProjectDetails
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the information an information item needs
interface InfoItemProps {
    icon: LucideIcon;
    label: string;

    // whatever is written between <InfoItem> and </InfoItem>
    children: ReactNode;
}

// defines one labeled piece of information in the information panel
function InfoItem({ icon: Icon, label, children }: InfoItemProps) {
    return (
        <div className="flex items-start gap-3">
            <Icon size={18} className="mt-0.5 shrink-0 text-slate-500" />

            <div className="min-w-0 space-y-1">
                <p className="text-xs text-slate-500">{label}</p>
                <div className="text-sm text-slate-200">{children}</div>
            </div>
        </div>
    );
}

// defines the information a file location needs
interface FileLocationProps {
    location: string;
}

// displays a file location: a web address becomes a link that opens in a new tab
function FileLocation({ location }: FileLocationProps) {
    if (location.startsWith("http://") || location.startsWith("https://")) {
        return (
            <a
                href={location}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-1 text-xs text-violet-300 transition hover:text-violet-200"
            >
                <span className="truncate">{location}</span>
                <ExternalLink size={12} className="shrink-0" />
            </a>
        );
    }

    return <span className="break-all font-mono text-xs text-slate-400">{location}</span>;
}

// defines the information an uploaded file's panel needs
interface UploadedFileInfoProps {
    file: StoredFile;
}

// displays an uploaded file: a preview (images only), its name and size, Open and Download
// buttons, and a warning if it's missing or has the same contents as another file
function UploadedFileInfo({ file }: UploadedFileInfoProps) {
    const address = getFileAddress(file.id);

    return (
        <div className="mt-2">
            <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-[#11121A] p-2">
                {/* Preview: the image itself, or a file icon */}
                {isImageFile(file) && !file.missing ? (
                    <a href={address} target="_blank" rel="noreferrer" className="shrink-0">
                        <img
                            src={address}
                            alt={`Preview of ${file.name}`}
                            loading="lazy"
                            className="h-16 w-16 rounded-lg bg-white/5 object-cover"
                        />
                    </a>
                ) : (
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white/5 text-slate-500">
                        <FileText size={20} />
                    </span>
                )}

                {/* Name, Size, Type, and Buttons */}
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-200">{file.name}</p>
                    <p className="text-xs text-slate-500">
                        {formatFileSize(file.size)} · {getFileExtension(file.name).toUpperCase()}
                    </p>

                    {/* Open and Download: hidden when the file is missing */}
                    {!file.missing && (
                        <div className="-ml-2 mt-1 flex flex-wrap items-center gap-1">
                            {canShowInBrowser(file.type) && (
                                <a
                                    href={address}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                                >
                                    <ExternalLink size={14} />
                                    Open
                                </a>
                            )}

                            {/* 'download' makes the browser save the file instead of opening it */}
                            <a
                                href={address}
                                download
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-violet-300 transition hover:bg-violet-500/10 hover:text-violet-200"
                            >
                                <Download size={14} />
                                Download
                            </a>
                        </div>
                    )}
                </div>
            </div>

            {/* Warnings */}
            {file.missing && (
                <p className="mt-1.5 text-xs text-red-400">
                    This file is missing from storage. Upload it again as a new version.
                </p>
            )}

            {file.duplicateOf && (
                <p className="mt-1.5 text-xs text-amber-400">
                    Same contents as "{file.duplicateOf}", which was also uploaded to this project.
                </p>
            )}
        </div>
    );
}

// defines the information the add version form needs
interface AddVersionFormProps {
    // the number the new version will get
    nextNumber: number;

    // the ID of the asset's project (uploaded files are stored in it)
    projectId: string;

    onAdd: (details: VersionDetails) => void;
    onCancel: () => void;
}

// defines the form for adding a new version
function AddVersionForm({ nextNumber, projectId, onAdd, onCancel }: AddVersionFormProps) {
    // keeps track of the new version's file, and stores its note
    const versionFile = useVersionFile(projectId);
    const [note, setNote] = useState("");

    // handles the form when the user submits it (async, since the file is uploaded first)
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        // uploads the file (or uses the typed location), and stops if that fails
        const chosenFile = await versionFile.upload();
        if (!chosenFile) return;

        onAdd({ ...chosenFile, note: note.trim() || `Version ${nextNumber}.` });
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="mb-5 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4"
        >
            <p className="mb-3 text-sm font-medium text-violet-300">New Version: v{nextNumber}</p>

            {/* File: an upload, or a path or link */}
            <VersionFileInput versionFile={versionFile} />

            {/* Version Note */}
            <input
                type="text"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What changed?"
                aria-label="Version note"
                className="mt-3 w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-2.5 text-sm text-white outline-none transition focus:border-violet-500"
            />

            <p className="mt-2 text-xs text-slate-500">
                New versions need to be reviewed, so the asset's status will change to Awaiting
                Review.
            </p>

            {/* Form Actions */}
            <div className="mt-4 flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={versionFile.isUploading}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={versionFile.isUploading}
                    className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                >
                    {versionFile.isUploading ? "Uploading…" : "Add Version"}
                </button>
            </div>
        </form>
    );
}

// defines the information a version row needs
interface VersionRowProps {
    version: AssetVersion;
    isNewest: boolean;
    isApproved: boolean;

    // whether this version can be approved (only versions newer than the approved one)
    canApprove: boolean;

    onApprove: () => void;
}

// defines one version in the version history
function VersionRow({ version, isNewest, isApproved, canApprove, onApprove }: VersionRowProps) {
    return (
        <li className="flex items-start gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-4">
            {/* Version Number: green when approved */}
            <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    isApproved ? "bg-green-500/15 text-green-400" : "bg-white/5 text-slate-300"
                }`}
            >
                v{version.number}
            </span>

            {/* Note, Labels, File, and Date */}
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-slate-200">{version.note}</p>

                    {isNewest && (
                        <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-300">
                            Newest
                        </span>
                    )}

                    {isApproved && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-400">
                            <Check size={12} />
                            Approved
                        </span>
                    )}
                </div>

                {/* the uploaded file, or the typed path or link */}
                {version.file ? (
                    <UploadedFileInfo file={version.file} />
                ) : (
                    <div className="mt-1">
                        <FileLocation location={version.fileLocation} />
                    </div>
                )}

                <p className="mt-1 text-xs text-slate-500">Added {formatDate(version.createdAt)}</p>
            </div>

            {/* Approve Button */}
            {canApprove && (
                <button
                    type="button"
                    onClick={onApprove}
                    className="shrink-0 rounded-lg border border-green-500/30 px-3 py-1.5 text-xs font-medium text-green-400 transition hover:bg-green-500/10"
                >
                    Approve
                </button>
            )}
        </li>
    );
}

// defines the information this component receives from App.tsx
// (the project and its stages, tasks, and assets come from the project page instead)
interface AssetPageProps {
    onUpdateAsset: (assetId: string, details: AssetDetails) => void;
    onDeleteAsset: (assetId: string) => void;
    onAddVersion: (assetId: string, details: VersionDetails) => void;
    onApproveVersion: (assetId: string, versionNumber: number) => void;
    onAddComment: (details: CommentDetails) => void;
    onDeleteComment: (commentId: string) => void;
}

// defines the AssetPage component
function AssetPage({
    onUpdateAsset,
    onDeleteAsset,
    onAddVersion,
    onApproveVersion,
    onAddComment,
    onDeleteComment,
}: AssetPageProps) {
    // reads the project and its stages, tasks, assets, and comments from ProjectDetails
    const { project, stages, tasks, assets, comments, role } =
        useOutletContext<ProjectOutletContext>();

    // Contributors and higher can change the asset and add versions; only Administrators and the owner approve
    const canEdit = hasRole(role, "contributor");
    const canApprove = hasRole(role, "admin");

    // reads the asset's ID from the address
    const { assetId } = useParams();

    // provides a function for moving to a different page
    const navigate = useNavigate();

    // tracks whether the asset modal, delete dialog, and add version form are showing
    const [showAssetModal, setShowAssetModal] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [addingVersion, setAddingVersion] = useState(false);

    // finds the asset in this project
    const asset = assets.find((item) => item.id === assetId);

    // displays a message when this project has no asset with this ID
    if (!asset) {
        return (
            <NotFound
                title="Asset not found"
                message="This asset may have been deleted, or the link may be incorrect."
            />
        );
    }

    // finds the newest version's number (0 if, somehow, there are no versions)
    const latestNumber = getLatestVersion(asset)?.number ?? 0;

    // lists the versions newest first, without changing the saved order
    const versionsNewestFirst = asset.versions.toReversed();

    // finds the tasks this asset is used in, unfinished first
    const relatedTasks = sortUnfinishedFirst(tasks.filter((task) => asset.taskIds.includes(task.id)));

    // these handlers are arrow functions so TypeScript knows 'asset' was found:
    // 'function' declarations are hoisted above the check, but arrow functions are not

    // saves the changes made in the asset modal and closes it
    const handleSaveAsset = (details: AssetDetails) => {
        onUpdateAsset(asset.id, details);
        setShowAssetModal(false);
    };

    // adds the new version and closes the form
    const handleAddVersion = (details: VersionDetails) => {
        onAddVersion(asset.id, details);
        setAddingVersion(false);
    };

    // returns to the Assets tab, then deletes the asset
    const handleConfirmDelete = () => {
        navigate(`/projects/${project.id}/assets`, { replace: true });
        onDeleteAsset(asset.id);
    };

    return (
        <section className="space-y-6">
            {/* Return to Assets Link */}
            <Link
                to={`/projects/${project.id}/assets`}
                className="flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Assets
            </Link>

            {/* ASSET HEADING: Icon, Name, Status, and Actions */}
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                    <AssetThumbnail asset={asset} size={26} className="h-14 w-14" />

                    <div className="min-w-0">
                        <h3 className="truncate text-2xl font-bold tracking-tight">{asset.name}</h3>

                        <p className="mt-1 text-sm text-slate-400">
                            {asset.category} · v{latestNumber}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={asset.status} className="mr-2" />

                    {/* Edit and Delete Buttons: only for Contributors and higher */}
                    {canEdit && (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowAssetModal(true)}
                                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10 hover:text-violet-300"
                            >
                                <Pencil size={14} />
                                Edit
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowDeleteDialog(true)}
                                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                            >
                                <Trash2 size={14} />
                                Delete
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Approval Notice: only shown while a newer version waits for approval */}
            {hasOlderApprovedVersion(asset) && (
                <div className="flex items-start gap-3 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
                    <Info size={18} className="mt-0.5 shrink-0" />

                    <p>
                        Version {latestNumber} hasn't been approved yet. Use version{" "}
                        {asset.approvedVersion}, the most recently approved version, until it is.
                    </p>
                </div>
            )}

            {/* MAIN CONTENT: description and versions on the left, information and tasks on the right */}
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {/* DESCRIPTION */}
                    <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                        <h4 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                            <AlignLeft size={18} className="text-slate-500" />
                            Description
                        </h4>

                        {asset.description ? (
                            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                                {asset.description}
                            </p>
                        ) : (
                            <p className="text-sm text-slate-500">No description has been added yet.</p>
                        )}
                    </section>

                    {/* VERSION HISTORY */}
                    <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <h4 className="flex items-center gap-2 text-lg font-semibold">
                                <History size={18} className="text-slate-500" />
                                Version History
                            </h4>

                            {/* Add Version Button: hidden while the form is open, and from Viewers */}
                            {canEdit && !addingVersion && (
                                <button
                                    type="button"
                                    onClick={() => setAddingVersion(true)}
                                    className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
                                >
                                    <Plus size={14} />
                                    Add Version
                                </button>
                            )}
                        </div>

                        {/* Add Version Form */}
                        {addingVersion && (
                            <AddVersionForm
                                nextNumber={latestNumber + 1}
                                projectId={asset.projectId}
                                onAdd={handleAddVersion}
                                onCancel={() => setAddingVersion(false)}
                            />
                        )}

                        {/* generates one row for every version, newest first */}
                        <ol className="space-y-3">
                            {versionsNewestFirst.map((version) => (
                                <VersionRow
                                    key={version.number}
                                    version={version}
                                    isNewest={version.number === latestNumber}
                                    isApproved={version.number === asset.approvedVersion}
                                    canApprove={
                                        canApprove && version.number > (asset.approvedVersion ?? 0)
                                    }
                                    onApprove={() => onApproveVersion(asset.id, version.number)}
                                />
                            ))}
                        </ol>
                    </section>

                    {/* COMMENTS: The Asset's Discussion */}
                    <CommentSection
                        comments={getComments(comments, "asset", asset.id)}
                        onAddComment={(text) =>
                            onAddComment({
                                projectId: project.id,
                                targetType: "asset",
                                targetId: asset.id,
                                text,
                            })
                        }
                        onDeleteComment={onDeleteComment}
                    />
                </div>

                <div className="space-y-6">
                    {/* ASSET INFORMATION */}
                    <section className="space-y-5 rounded-2xl border border-white/10 bg-[#191A25] p-6">
                        <h4 className="text-lg font-semibold">Asset Information</h4>

                        <InfoItem icon={Hash} label="Asset ID">
                            <span className="font-mono uppercase">#{asset.id.slice(0, 8)}</span>
                        </InfoItem>

                        <InfoItem icon={User} label="Creator">
                            {asset.creator}
                        </InfoItem>

                        <InfoItem icon={Layers} label="Stage">
                            {getAssetStageName(asset, stages)}
                        </InfoItem>

                        <InfoItem icon={BadgeCheck} label="Approved Version">
                            {asset.approvedVersion !== null ? (
                                <span className="text-green-400">Version {asset.approvedVersion}</span>
                            ) : (
                                <span className="text-slate-500">None yet</span>
                            )}
                        </InfoItem>

                        <InfoItem icon={CalendarDays} label="Last Updated">
                            {formatDate(asset.updatedAt, "long")}
                        </InfoItem>
                    </section>

                    {/* RELATED TASKS */}
                    <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
                        <h4 className="mb-1 flex items-center gap-2 text-lg font-semibold">
                            <ListChecks size={18} className="text-slate-500" />
                            Used In
                        </h4>

                        <p className="mb-3 text-xs text-slate-500">The tasks that use this asset.</p>

                        {relatedTasks.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                                This asset isn't used in any tasks yet. Edit it to choose some.
                            </p>
                        ) : (
                            <ul className="space-y-1">
                                {relatedTasks.map((task) => (
                                    <li key={task.id}>
                                        <Link
                                            to={`/projects/${project.id}/tasks/${task.id}`}
                                            className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/5"
                                        >
                                            <TaskStateIcon
                                                status={task.status}
                                                blocked={isTaskBlocked(task, tasks)}
                                                size={16}
                                            />

                                            <span className="min-w-0 flex-1 truncate text-sm text-slate-200 transition group-hover:text-violet-300">
                                                {task.title}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>

            {/* displays the asset modal when editing */}
            {showAssetModal && (
                <AssetModal
                    onClose={() => setShowAssetModal(false)}
                    onSave={handleSaveAsset}
                    stages={stages}
                    tasks={tasks}
                    initialAsset={asset}
                    projectId={asset.projectId}
                />
            )}

            {/* Delete Asset Confirmation Dialog */}
            {showDeleteDialog && (
                <ConfirmDialog
                    title="Delete Asset?"
                    itemName={asset.name}
                    details="Its version history will also be deleted."
                    confirmLabel="Delete Asset"
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setShowDeleteDialog(false)}
                />
            )}
        </section>
    );
}

// makes the AssetPage component available to other files
export default AssetPage;