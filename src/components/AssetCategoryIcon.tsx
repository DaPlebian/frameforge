/*
    AssetCategoryIcon.tsx

    Purpose:
    Displays an asset's category as a colored icon tile, so different kinds of
    assets can be told apart at a glance.

    Properties:
    - category: The asset's category.
    - size: The icon's size in pixels.
    - className: Tailwind classes for the tile's size (e.g. "h-12 w-12").

    Note:
    The icon stands in for a thumbnail until Phase 17 adds real file uploads.
*/

// imports icons from the Lucide React library
import {
    AudioLines,
    Box,
    Brush,
    Clapperboard,
    FileText,
    Image,
    LayoutPanelTop,
    Palette,
    ScrollText,
    type LucideIcon,
} from "lucide-react";

// imports the AssetCategory type
import type { AssetCategory } from "../data/projects";

// maps every category to its icon
const categoryIcons: Record<AssetCategory, LucideIcon> = {
    "3D Model": Box,
    Texture: Palette,
    Animation: Clapperboard,
    Audio: AudioLines,
    "Concept Art": Brush,
    Storyboard: LayoutPanelTop,
    Script: ScrollText,
    Reference: Image,
    Documentation: FileText,
};

// maps every category to its tile colors
const categoryStyles: Record<AssetCategory, string> = {
    "3D Model": "bg-violet-500/10 text-violet-400",
    Texture: "bg-amber-500/10 text-amber-400",
    Animation: "bg-blue-500/10 text-blue-400",
    Audio: "bg-pink-500/10 text-pink-400",
    "Concept Art": "bg-orange-500/10 text-orange-400",
    Storyboard: "bg-cyan-500/10 text-cyan-400",
    Script: "bg-emerald-500/10 text-emerald-400",
    Reference: "bg-sky-500/10 text-sky-400",
    Documentation: "bg-slate-500/10 text-slate-400",
};

// defines the information this component receives
interface AssetCategoryIconProps {
    category: AssetCategory;
    size: number;
    className: string;
}

// defines the AssetCategoryIcon component
function AssetCategoryIcon({ category, size, className }: AssetCategoryIconProps) {
    // picks the icon for this category (a component, so its name starts with a capital letter)
    const Icon = categoryIcons[category];

    return (
        <span
            className={`flex shrink-0 items-center justify-center rounded-xl ${categoryStyles[category]} ${className}`}
        >
            <Icon size={size} aria-hidden="true" />
        </span>
    );
}

// makes the AssetCategoryIcon component available to other files
export default AssetCategoryIcon;