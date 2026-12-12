/*
    ProjectAssets.tsx

    Purpose:
    Displays the Assets tab of a project: the project's asset library.

    Responsibilities:
    - Display the project's assets, most recently updated first.
    - Let the user switch between a grid of cards and a detailed list.
    - Show each asset's status, newest version, and approved version.
    - Let the user add, edit, and delete assets.
    - Link each asset to its own page.

    How It Works:
    - The project's stages and assets come from ProjectDetails through 'useOutletContext'.
    - Changes are sent to App.tsx through the functions it passes in.
*/

// imports React's useState hook for remembering the chosen view, the asset modal, and the delete dialog
import { useState } from "react";

// imports the router tool for links and reading the information shared by ProjectDetails
import { Link, useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { LayoutGrid, List, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";

// imports the asset thumbnail (its newest image, or its category icon)
import AssetThumbnail from "../components/AssetThumbnail";

// imports the asset modal used for adding and editing assets
import AssetModal from "../components/AssetModal";

// imports the shared delete confirmation dialog
import ConfirmDialog from "../components/ConfirmDialog";

// imports the small icon-only button used for the asset actions
import IconButton from "../components/IconButton";

// imports the shared status badge
import { StatusBadge } from "../components/Badges";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the asset helper functions
import {
    getAssetStageName,
    getLatestVersion,
    hasOlderApprovedVersion,
    sortByRecentlyUpdated,
} from "../utils/assets";

// imports the role comparison helper and the Asset, AssetDetails, Stage, and VersionDetails types
import {
    hasRole,
    type Asset,
    type AssetDetails,
    type Stage,
    type VersionDetails,
} from "../data/projects";

// imports the type of the information shared by ProjectDetails
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the two ways the assets can be displayed
type AssetView = "grid" | "list";

// the column sizes of the list view, shared by its heading and its rows so they always line up
const listColumns =
    "grid min-w-[1000px] grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_150px_70px_80px_60px_110px_64px] gap-4";

// defines the information a view button needs
interface ViewButtonProps {
    label: string;
    icon: LucideIcon;
    active: boolean;
    onClick: () => void;
}

// defines a button that switches between the grid and list views
function ViewButton({ label, icon: Icon, active, onClick }: ViewButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition ${
                active
                    ? "bg-violet-500/15 font-medium text-violet-300"
                    : "text-slate-400 hover:text-white"
            }`}
        >
            <Icon size={16} />
            {label}
        </button>
    );
}

// defines the information an asset card needs
interface AssetCardProps {
    asset: Asset;
    stages: Stage[];

    // whether the Edit and Delete buttons are shown (Contributor or higher)
    canEdit: boolean;
    onEdit: () => void;
    onDelete: () => void;
}

// defines a single asset card in the grid view
function AssetCard({ asset, stages, canEdit, onEdit, onDelete }: AssetCardProps) {
    const latestVersion = getLatestVersion(asset);

    return (
        <article className="flex flex-col rounded-2xl border border-white/10 bg-[#191A25] p-5 transition hover:border-white/20">
            {/* Thumbnail, Status, and Actions */}
            <div className="flex items-start justify-between gap-3">
                <AssetThumbnail asset={asset} size={22} className="h-12 w-12" />

                <div className="flex items-center gap-1">
                    <StatusBadge status={asset.status} className="mr-1" />
                    {canEdit && (
                        <>
                            <IconButton label="Edit asset" icon={Pencil} onClick={onEdit} />
                            <IconButton
                                label="Delete asset"
                                icon={Trash2}
                                onClick={onDelete}
                                danger
                            />
                        </>
                    )}
                </div>
            </div>

            {/* Asset Name (links to the asset's page), Category, and Stage */}
            <h4 className="mt-4 truncate font-semibold">
                <Link
                    to={`/projects/${asset.projectId}/assets/${asset.id}`}
                    className="transition hover:text-violet-300"
                >
                    {asset.name}
                </Link>
            </h4>

            <p className="mt-1 truncate text-xs text-slate-500">
                {asset.category} · {getAssetStageName(asset, stages)}
            </p>

            {/* Asset Description */}
            <p className="mb-5 mt-3 line-clamp-2 text-sm text-slate-400">{asset.description}</p>

            {/* Versions and Last Updated: pushed to the bottom so every card lines up */}
            <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4 text-xs">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">v{latestVersion?.number}</span>

                    {hasOlderApprovedVersion(asset) && (
                        <span className="text-green-400">v{asset.approvedVersion} approved</span>
                    )}
                </div>

                <span className="text-slate-500">Updated {formatDate(asset.updatedAt)}</span>
            </div>
        </article>
    );
}

// defines the information the asset list needs
interface AssetListProps {
    assets: Asset[];
    stages: Stage[];

    // whether each row's Edit and Delete buttons are shown (Contributor or higher)
    canEdit: boolean;
    onEdit: (asset: Asset) => void;
    onDelete: (asset: Asset) => void;
}

// defines the list view: a table with more information about every asset
function AssetList({ assets, stages, canEdit, onEdit, onDelete }: AssetListProps) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#191A25]">
            {/* List Heading */}
            <div
                className={`${listColumns} border-b border-white/10 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500`}
            >
                <span>Asset</span>
                <span>Stage</span>
                <span>Creator</span>
                <span>Status</span>
                <span>Version</span>
                <span>Approved</span>
                <span>Tasks</span>
                <span>Updated</span>
                <span className="sr-only">Actions</span>
            </div>

            {/* generates one row for every asset */}
            {assets.map((asset) => (
                <div
                    key={asset.id}
                    className={`${listColumns} items-center border-b border-white/5 px-6 py-4 last:border-0`}
                >
                    {/* Asset Name and Category */}
                    <div className="flex min-w-0 items-center gap-3">
                        <AssetThumbnail asset={asset} size={18} className="h-9 w-9" />

                        <div className="min-w-0">
                            <Link
                                to={`/projects/${asset.projectId}/assets/${asset.id}`}
                                className="block truncate text-sm font-medium transition hover:text-violet-300"
                            >
                                {asset.name}
                            </Link>
                            
                            <p className="mt-1 truncate text-xs text-slate-500">{asset.category}</p>
                        </div>
                    </div>

                    {/* Production Stage */}
                    <span className="truncate text-sm text-slate-400">
                        {getAssetStageName(asset, stages)}
                    </span>

                    {/* Creator */}
                    <span className="truncate text-sm text-slate-400">{asset.creator}</span>

                    {/* Status */}
                    <StatusBadge status={asset.status} className="w-full" />

                    {/* Newest Version */}
                    <span className="text-sm font-semibold text-slate-200">
                        v{getLatestVersion(asset)?.number}
                    </span>

                    {/* Approved Version */}
                    <span className="text-sm text-slate-400">
                        {asset.approvedVersion !== null ? `v${asset.approvedVersion}` : "—"}
                    </span>

                    {/* Number of Related Tasks */}
                    <span className="text-sm text-slate-400">
                        {asset.taskIds.length > 0 ? asset.taskIds.length : "—"}
                    </span>

                    {/* Last Updated */}
                    <span className="text-sm text-slate-400">{formatDate(asset.updatedAt)}</span>

                    {/* Asset Actions: the empty cell stays, so the columns still line up */}
                    <div className="flex items-center justify-end">
                        {canEdit && (
                            <>
                                <IconButton
                                    label="Edit asset"
                                    icon={Pencil}
                                    onClick={() => onEdit(asset)}
                                />

                                <IconButton
                                    label="Delete asset"
                                    icon={Trash2}
                                    onClick={() => onDelete(asset)}
                                    danger
                                />
                            </>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

// defines the information this component receives from App.tsx
// (the project, its stages, tasks, and assets come from the project page instead)
interface ProjectAssetsProps {
    onAddAsset: (projectId: string, details: AssetDetails, firstVersion: VersionDetails) => void;
    onUpdateAsset: (assetId: string, details: AssetDetails) => void;
    onDeleteAsset: (assetId: string) => void;
}

// defines the ProjectAssets component
function ProjectAssets({ onAddAsset, onUpdateAsset, onDeleteAsset }: ProjectAssetsProps) {
    // reads the project, its stages, tasks, and assets from ProjectDetails
    const { project, stages, tasks, assets, role } = useOutletContext<ProjectOutletContext>();

    // only Contributors and higher can add, edit, or delete assets
    const canEdit = hasRole(role, "contributor");

    // stores which view is showing, starting with the grid
    const [view, setView] = useState<AssetView>("grid");

    // tracks whether the asset modal is currently visible
    const [showAssetModal, setShowAssetModal] = useState(false);

    // stores the asset currently being edited (null when adding an asset)
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null);

    // stores the asset selected for deletion
    const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);

    // opens the asset modal to add a new asset
    function handleNewAsset() {
        setEditingAsset(null);
        setShowAssetModal(true);
    }

    // opens the asset modal to edit the given asset
    function handleEditAsset(asset: Asset) {
        setEditingAsset(asset);
        setShowAssetModal(true);
    }

    // closes the asset modal and clears the editing selection
    function closeAssetModal() {
        setShowAssetModal(false);
        setEditingAsset(null);
    }

    // adds the new asset, or updates the asset being edited
    function handleSaveAsset(details: AssetDetails, firstVersion: VersionDetails | null) {
        if (editingAsset) {
            onUpdateAsset(editingAsset.id, details);
        } else if (firstVersion) {
            onAddAsset(project.id, details, firstVersion);
        }

        closeAssetModal();
    }

    // deletes the asset selected for deletion and closes the dialog
    function handleConfirmDeleteAsset() {
        if (!deletingAsset) return;

        onDeleteAsset(deletingAsset.id);
        setDeletingAsset(null);
    }

    // the project's assets, most recently updated first
    const sortedAssets = sortByRecentlyUpdated(assets);

    return (
        <section>
            {/* Section Heading and View Switcher */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h3 className="text-xl font-semibold">Asset Library</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        This project's files and their versions, most recently updated first.
                    </p>
                </div>

                {/* View Switcher and Add Asset Button */}
                <div className="flex items-center gap-3">
                    <div className="flex gap-1 rounded-xl border border-white/10 bg-[#191A25] p-1">
                        <ViewButton
                            label="Grid"
                            icon={LayoutGrid}
                            active={view === "grid"}
                            onClick={() => setView("grid")}
                        />

                        <ViewButton
                            label="List"
                            icon={List}
                            active={view === "list"}
                            onClick={() => setView("list")}
                        />
                    </div>

                    {/* Add Asset Button */}
                    {canEdit && (
                        <button
                            type="button"
                            onClick={handleNewAsset}
                            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                        >
                            <Plus size={16} />
                            Add Asset
                        </button>
                    )}
                </div>
            </div>

            {/* ASSETS: a message when there are none, otherwise the chosen view */}
            {sortedAssets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
                    This project has no assets yet.
                    {canEdit && " Use Add Asset to add its first file."}
                </div>
            ) : view === "grid" ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {sortedAssets.map((asset) => (
                        <AssetCard
                            key={asset.id}
                            asset={asset}
                            stages={stages}
                            canEdit={canEdit}
                            onEdit={() => handleEditAsset(asset)}
                            onDelete={() => setDeletingAsset(asset)}
                        />
                    ))}
                </div>
            ) : (
                <AssetList
                    assets={sortedAssets}
                    stages={stages}
                    canEdit={canEdit}
                    onEdit={handleEditAsset}
                    onDelete={setDeletingAsset}
                />
            )}

            {/* displays the asset modal when adding or editing an asset */}
            {showAssetModal && (
                <AssetModal
                    onClose={closeAssetModal}
                    onSave={handleSaveAsset}
                    stages={stages}
                    tasks={tasks}
                    initialAsset={editingAsset}
                    projectId={project.id}
                />
            )}

            {/* Delete Asset Confirmation Dialog */}
            {deletingAsset && (
                <ConfirmDialog
                    title="Delete Asset?"
                    itemName={deletingAsset.name}
                    details="Its version history will also be deleted."
                    confirmLabel="Delete Asset"
                    onConfirm={handleConfirmDeleteAsset}
                    onCancel={() => setDeletingAsset(null)}
                />
            )}
        </section>
    );
}

// makes the ProjectAssets component available to other files
export default ProjectAssets;