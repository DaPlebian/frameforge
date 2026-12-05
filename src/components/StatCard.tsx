/*
    StatCard.tsx

    Purpose:
    Displays a single statistic inside a card.

    Properties:
    - title: Name of the statistic.
    - value: Number being displayed.
    - description: Short explanation of the statistic.
    - icon: Icon representing the statistic.
    - color: Accent color used by the icon.
*/

// imports the ReactNode type for the icon property
import type { ReactNode } from "react";

// defines the information this component receives
interface StatCardProps {
    title: string;
    value: number;
    description: string;
    icon: ReactNode;
    color: "violet" | "blue" | "green" | "orange" | "red";
}

// maps each color option to its Tailwind CSS classes
const colorStyles: Record<StatCardProps["color"], string> = {
    violet: "bg-violet-500/15 text-violet-400",
    blue: "bg-blue-500/15 text-blue-400",
    green: "bg-green-500/15 text-green-400",
    orange: "bg-orange-500/15 text-orange-400",
    red: "bg-red-500/15 text-red-400",
};

// defines the StatCard component
function StatCard({ title, value, description, icon, color }: StatCardProps) {
    return (
        <div className="rounded-2xl border border-white/10 bg-[#191A25] p-5">
            <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-slate-400">{title}</p>

                {/* displays the icon using the selected accent color */}
                <div className={`rounded-xl p-2 ${colorStyles[color]}`}>{icon}</div>
            </div>

            <p className="text-3xl font-bold">{value}</p>

            <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
    );
}

// makes the StatCard component available to other files
export default StatCard;
