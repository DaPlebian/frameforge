/*
    AssetLibrary.tsx

    Purpose:
    Displays every asset across all projects.

    Responsibilities:
    - Display every asset, most recently updated first.
    - Filter assets by project, category, creator, status, and when they were last updated.
    - Link each asset to its page, and each project to its Assets tab.

    Note:
    Assets are added, edited, and deleted from their project's Assets tab and their own page,
    because every asset belongs to one project.
*/

// imports React's useState hook for storing the filters
import { useState } from "react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { X } from "lucide-react";

// imports the asset category icon and the shared status badge
import AssetCategoryIcon from "../components/AssetCategoryIcon";
import { StatusBadge } from "../components/Badges";

// imports the date helpers
import { addDays, formatDate, getTodayISO } from "../utils/dates";

// imports the asset helper functions
import { getAssetStageName, getLatestVersion, sortByRecentlyUpdated } from "../utils/assets";

// imports the Asset, Project, and Stage types and the lists of asset categories and statuses
import {
    ASSET_CATEGORIES,
    ASSET_STATUSES,
    type Asset,
    type Project,
    type Stage,
} from "../data/projects";

// the choices for the "last updated" filter (the value is how many days back it reaches)
const UPDATED_OPTIONS = [
    { value: "any", label: "Updated Any Time" },
    { value: "7", label: "Updated in the Past 7 Days" },
    { value: "30", label: "Updated in the Past 30 Days" },
    { value: "90", label: "Updated in the Past 90 Days" },
];

// the styles shared by every filter dropdown
const selectStyles =
    "rounded-xl border border-white/10 bg-[#191A25] px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500";

// the column sizes of the table, shared by its heading and its rows so they always line up
const listColumns =
    "grid grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_150px_70px_110px] gap-4";

// defines the information this component receives from App.tsx
interface AssetLibraryProps {
    projects: Project[];
    stages: Stage[];
    assets: Asset[];
}

// defines the AssetLibrary component
function AssetLibrary({ projects, stages, assets }: AssetLibraryProps) {
    // stores the currently selected filters
    const [projectFilter, setProjectFilter] = useState("All");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [creatorFilter, setCreatorFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [updatedWithin, setUpdatedWithin] = useState("any");

    // lists every creator once, in alphabetical order, for the creator filter
    const creators = [...new Set(assets.map((asset) => asset.creator))].sort((nameA, nameB) =>
        nameA.localeCompare(nameB),
    );

    // finds the earliest "last updated" date allowed by the filter (null means any date)
    const updatedCutoff =
        updatedWithin === "any" ? null : addDays(getTodayISO(), -Number(updatedWithin));

    // checks whether any filter is in use, so the Clear Filters button only shows when needed
    const filtersActive =
        projectFilter !== "All" ||
        categoryFilter !== "All" ||
        creatorFilter !== "All" ||
        statusFilter !== "All" ||
        updatedWithin !== "any";

    // keeps only the assets that match every filter, most recently updated first
    const filteredAssets = sortByRecentlyUpdated(
        assets.filter((asset) => {
            const matchesProject = projectFilter === "All" || asset.projectId === projectFilter;
            const matchesCategory = categoryFilter === "All" || asset.category === categoryFilter;
            const matchesCreator = creatorFilter === "All" || asset.creator === creatorFilter;
            const matchesStatus = statusFilter === "All" || asset.status === statusFilter;

            // "YYYY-MM-DD" dates can be compared directly as text
            const matchesUpdated = updatedCutoff === null || asset.updatedAt >= updatedCutoff;

            return (
                matchesProject && matchesCategory && matchesCreator && matchesStatus && matchesUpdated
            );
        }),
    );

    // resets every filter
    function clearFilters() {
        setProjectFilter("All");
        setCategoryFilter("All");
        setCreatorFilter("All");
        setStatusFilter("All");
        setUpdatedWithin("any");
    }

    // finds the name of the project an asset belongs to
    function getProjectName(asset: Asset): string {
        return projects.find((project) => project.id === asset.projectId)?.name ?? "Unknown Project";
    }

    return (
        // main container for the asset library page
        <div className="mx-auto max-w-7xl space-y-9 px-10 py-9">
            {/* PAGE HEADER */}
            <section>
                <h2 className="text-3xl font-bold tracking-tight">Asset Library</h2>

                <p className="mt-2 text-sm text-slate-400">
                    Every file across all of your projects, most recently updated first.
                </p>
            </section>

            {/* ASSET LIST: Filters and the Matching Assets */}
            <section>
                {/* ASSET FILTERS */}
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    {/* Project Filter */}
                    <select
                        value={projectFilter}
                        onChange={(event) => setProjectFilter(event.target.value)}
                        aria-label="Filter by project"
                        className={selectStyles}
                    >
                        <option value="All">All Projects</option>

                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>

                    {/* Category Filter */}
                    <select
                        value={categoryFilter}
                        onChange={(event) => setCategoryFilter(event.target.value)}
                        aria-label="Filter by category"
                        className={selectStyles}
                    >
                        <option value="All">All Categories</option>

                        {ASSET_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>

                    {/* Creator Filter */}
                    <select
                        value={creatorFilter}
                        onChange={(event) => setCreatorFilter(event.target.value)}
                        aria-label="Filter by creator"
                        className={selectStyles}
                    >
                        <option value="All">All Creators</option>

                        {creators.map((creator) => (
                            <option key={creator} value={creator}>
                                {creator}
                            </option>
                        ))}
                    </select>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        aria-label="Filter by status"
                        className={selectStyles}
                    >
                        <option value="All">All Statuses</option>

                        {ASSET_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>

                    {/* Last Updated Filter */}
                    <select
                        value={updatedWithin}
                        onChange={(event) => setUpdatedWithin(event.target.value)}
                        aria-label="Filter by last updated"
                        className={selectStyles}
                    >
                        {UPDATED_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    {/* Clear Filters Button: only shown while a filter is in use */}
                    {filtersActive && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
                        >
                            <X size={15} />
                            Clear Filters
                        </button>
                    )}

                    {/* Number of Matching Assets */}
                    <span className="ml-auto text-sm text-slate-500">
                        Showing {filteredAssets.length} of {assets.length} assets
                    </span>
                </div>

                {/* Asset Table */}
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {/* Table Heading */}
                    <div
                        className={`${listColumns} border-b border-white/10 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500`}
                    >
                        <span>Asset</span>
                        <span>Project / Stage</span>
                        <span>Creator</span>
                        <span>Status</span>
                        <span>Version</span>
                        <span>Updated</span>
                    </div>

                    {/* generates one row for every asset that matches the filters */}
                    {filteredAssets.map((asset) => (
                        <div
                            key={asset.id}
                            className={`${listColumns} items-center border-b border-white/5 px-6 py-4 last:border-0`}
                        >
                            {/* Asset Name (links to the asset's page) and Category */}
                            <div className="flex min-w-0 items-center gap-3">
                                <AssetCategoryIcon
                                    category={asset.category}
                                    size={18}
                                    className="h-9 w-9"
                                />

                                <div className="min-w-0">
                                    <Link
                                        to={`/projects/${asset.projectId}/assets/${asset.id}`}
                                        className="block truncate text-sm font-medium transition hover:text-violet-300"
                                    >
                                        {asset.name}
                                    </Link>

                                    <p className="mt-1 truncate text-xs text-slate-500">
                                        {asset.category}
                                    </p>
                                </div>
                            </div>

                            {/* Project (links to its Assets tab) and Stage */}
                            <div className="min-w-0">
                                <Link
                                    to={`/projects/${asset.projectId}/assets`}
                                    className="block truncate text-sm text-slate-400 transition hover:text-violet-300"
                                >
                                    {getProjectName(asset)}
                                </Link>

                                <p className="mt-1 truncate text-xs text-slate-500">
                                    {getAssetStageName(asset, stages)}
                                </p>
                            </div>

                            {/* Creator */}
                            <span className="truncate text-sm text-slate-400">{asset.creator}</span>

                            {/* Status */}
                            <StatusBadge status={asset.status} className="w-full" />

                            {/* Newest Version */}
                            <span className="text-sm font-semibold text-slate-200">
                                v{getLatestVersion(asset)?.number}
                            </span>

                            {/* Last Updated */}
                            <span className="text-sm text-slate-400">
                                {formatDate(asset.updatedAt)}
                            </span>
                        </div>
                    ))}

                    {/* displays a message when there is nothing to show */}
                    {filteredAssets.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            {assets.length === 0
                                ? "No assets yet. Open a project's Assets tab to add one."
                                : "No assets match these filters."}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}

// makes the AssetLibrary component available to other files
export default AssetLibrary;