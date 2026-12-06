/*
    ProjectPipeline.tsx

    Purpose:
    Displays the Pipeline tab of a project's page.

    Responsibilities:
    - Display the project's production stages in pipeline order.

    Note:
    Phase 10.5 replaces this list with the visual pipeline.
*/

// imports the router tool for reading the information shared by the project page
import { useOutletContext } from "react-router";

// imports the type describing the information the project page shares with its tabs
import type { ProjectOutletContext } from "./ProjectDetails";

// defines the ProjectPipeline component
function ProjectPipeline() {
    // reads the project's stages, already in pipeline order, from the project page
    const { stages } = useOutletContext<ProjectOutletContext>();

    return (
        // container for the pipeline tab
        <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
            {/* Section Heading */}
            <h3 className="text-lg font-semibold">Production Pipeline</h3>

            <p className="mt-1 text-sm text-slate-500">
                The stages this project moves through, in order.
            </p>

            {/* Stage List */}
            {stages.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-2">
                    {stages.map((stage, index) => (
                        <span
                            key={stage.id}
                            className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300"
                        >
                            {index + 1}. {stage.name}
                        </span>
                    ))}
                </div>
            ) : (
                <p className="mt-5 text-sm text-slate-500">
                    This project doesn't have any stages yet.
                </p>
            )}
        </section>
    );
}

// makes the ProjectPipeline component available to other files
export default ProjectPipeline;