/*
    AssetThumbnail.tsx

    Purpose:
    Shows a small picture of an asset: its newest version's image, or its category icon.

    Responsibilities:
    - Show the newest version's uploaded image, cropped to fill the tile.
    - Fall back to the category icon when there is no image, the image is missing,
      or the image fails to load.
*/

// imports React's useState hook
import { useState } from "react";

// imports the category icon shown when there is no image
import AssetCategoryIcon from "./AssetCategoryIcon";

// imports the Asset type
import type { Asset } from "../data/projects";

// imports the check for image files
import { isImageFile } from "../data/files";

// imports the helpers that find an asset's newest version and a file's address
import { getLatestVersion } from "../utils/assets";
import { getFileAddress } from "../utils/files";

// defines the information this component receives
interface AssetThumbnailProps {
    asset: Asset;

    // the category icon's size in pixels
    size: number;

    // Tailwind classes for the tile's size (e.g. "h-12 w-12")
    className: string;
}

// defines the AssetThumbnail component
function AssetThumbnail({ asset, size, className }: AssetThumbnailProps) {
    // the newest version's uploaded file (undefined or null when it has none)
    const file = getLatestVersion(asset)?.file;

    // remembers which file failed to load, so a newer version's image still gets a try
    const [failedFileId, setFailedFileId] = useState<string | null>(null);

    if (!file || file.missing || !isImageFile(file) || failedFileId === file.id) {
        return <AssetCategoryIcon category={asset.category} size={size} className={className} />;
    }

    return (
        <img
            src={getFileAddress(file.id)}
            alt=""
            // waits to load the image until it's about to be scrolled into view
            loading="lazy"
            onError={() => setFailedFileId(file.id)}
            className={`shrink-0 rounded-xl bg-white/5 object-cover ${className}`}
        />
    );
}

// makes the AssetThumbnail component available to other files
export default AssetThumbnail;