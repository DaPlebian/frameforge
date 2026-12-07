/*
    assets.ts

    Purpose:
    Provides helper functions for working with assets.

    Responsibilities:
    - Find an asset's newest version.
    - Check whether an older version is approved while the newest one isn't.
    - Find the name of an asset's production stage.
    - Sort assets so the most recently updated come first.
*/

// imports the Asset, AssetVersion, and Stage types
import type { Asset, AssetVersion, Stage } from "../data/projects";

// finds an asset's newest version: the last one in its list
export function getLatestVersion(asset: Asset): AssetVersion | undefined {
    return asset.versions.at(-1);
}

// checks whether an older version is approved but the newest one isn't (yet)
export function hasOlderApprovedVersion(asset: Asset): boolean {
    return asset.approvedVersion !== null && asset.approvedVersion !== getLatestVersion(asset)?.number;
}

// finds the name of the stage an asset belongs to
export function getAssetStageName(asset: Asset, stages: Stage[]): string {
    return stages.find((stage) => stage.id === asset.stageId)?.name ?? "No Stage";
}

// returns a copy of the assets, most recently updated first
export function sortByRecentlyUpdated(assets: Asset[]): Asset[] {
    return [...assets].sort((assetA, assetB) => assetB.updatedAt.localeCompare(assetA.updatedAt));
}