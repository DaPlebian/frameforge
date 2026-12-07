/*
    ProjectAssets.tsx

    Purpose:
    Displays the Assets tab of a project: the project's asset library.

    Responsibilities:
    - Display the project's assets, most recently updated first.
    - Let the user switch between a grid of cards and a detailed list.
    - Show each asset's status, newest version, and approved version.

    How It Works:
    - The project's stages and assets come from ProjectDetails through 'useOutletContext'.
*/

// imports React's useState hook for remembering the chosen view
import { useState } from "react";

// imports the router tool for reading the information shared by ProjectDetails
import { useOutletContext } from "react-router";

// imports icons from the Lucide React library
import { LayoutGrid, List, type LucideIcon } from "lucide-react";

// imports the asset category icon
import AssetCategoryIcon from "../components/AssetCategoryIcon";

// imports the shared status badge
import { StatusBadge } from "../components/Badges";

// imports the date formatting helper
import { formatDate } from "../utils/dates";

// imports the asset helper functions
import { getAssetStageName, getLatestVersion, sortByRecentlyUpdated } from "../utils/assets";

// imports the Asset and Stage types
import type { Asset, Stage } from "../data/projects";

// imports the type of the information shared by ProjectDetails
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the two ways the assets can be displayed
type AssetView = "grid" | "list";

// the column sizes of the list view, shared by its heading and its rows so they always line up
const listColumns =
    "grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_150px_70px_80px_60px_110px] gap-4";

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
                active ? "bg-violet-500/15 font-medium text-violet-300" : "text-slate-400 hover:text-white"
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
}

// defines a single asset card in the grid view
function AssetCard({ asset, stages }: AssetCardProps) {
    const latestVersion = getLatestVersion(asset);

    // true when an older version is approved but the newest one isn't (yet)
    const hasOlderApprovedVersion =
        asset.approvedVersion !== null && asset.approvedVersion !== latestVersion?.number;

    return (
        <article className="flex flex-col rounded-2xl border border-white/10 bg-[#191A25] p-5 transition hover:border-white/20">
            {/* Category Icon and Status */}
            <div className="flex items-start justify-between gap-3">
                <AssetCategoryIcon category={asset.category} size={22} className="h-12 w-12" />
                <StatusBadge status={asset.status} />
            </div>

            {/* Asset Name, Category, and Stage */}
            <h4 className="mt-4 truncate font-semibold">{asset.name}</h4>

            <p className="mt-1 truncate text-xs text-slate-500">
                {asset.category} · {getAssetStageName(asset, stages)}
            </p>

            {/* Asset Description */}
            <p className="mb-5 mt-3 line-clamp-2 text-sm text-slate-400">{asset.description}</p>

            {/* Versions and Last Updated: pushed to the bottom so every card lines up */}
            <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4 text-xs">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">v{latestVersion?.number}</span>

                    {hasOlderApprovedVersion && (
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
}

// defines the list view: a table with more information about every asset
function AssetList({ assets, stages }: AssetListProps) {
    return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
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
            </div>

            {/* generates one row for every asset */}
            {assets.map((asset) => (
                <div
                    key={asset.id}
                    className={`${listColumns} items-center border-b border-white/5 px-6 py-4 last:border-0`}
                >
                    {/* Asset Name and Category */}
                    <div className="flex min-w-0 items-center gap-3">
                        <AssetCategoryIcon category={asset.category} size={18} className="h-9 w-9" />

                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{asset.name}</p>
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
                </div>
            ))}
        </div>
    );
}

// defines the ProjectAssets component
function ProjectAssets() {
    // reads the project's stages and assets from ProjectDetails
    const { stages, assets } = useOutletContext<ProjectOutletContext>();

    // stores which view is showing, starting with the grid
    const [view, setView] = useState<AssetView>("grid");

    // the project's assets, most recently updated first
    const sortedAssets = sortByRecentlyUpdated(assets);

    return (
        <section>
            {/* Section Heading and View Switcher */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-semibold">Asset Library</h3>

                    <p className="mt-1 text-sm text-slate-500">
                        This project's files and their versions, most recently updated first.
                    </p>
                </div>

                {/* View Switcher */}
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
            </div>

            {/* ASSETS: a message when there are none, otherwise the chosen view */}
            {sortedAssets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
                    This project has no assets yet.
                </div>
            ) : view === "grid" ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {sortedAssets.map((asset) => (
                        <AssetCard key={asset.id} asset={asset} stages={stages} />
                    ))}
                </div>
            ) : (
                <AssetList assets={sortedAssets} stages={stages} />
            )}
        </section>
    );
}

// makes the ProjectAssets component available to other files
export default ProjectAssets;