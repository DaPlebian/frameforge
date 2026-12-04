/*
    ProjectModal.tsx

    Purpose:
    Provides a form for creating new FrameForge projects.

    Responsibilities:
    - Collect project information from the user.
    - Validate required form fields.
    - Format the project deadline.
    - Send the completed project information back to App.tsx.

    This component does not directly modify the project list.
    App.tsx is responsible for adding the new project.
*/

// imports React's FormEvent type for handling form submissions
import { useState, type FormEvent } from "react";

// imports the Project interface from the project data file
import type { Project } from "../data/projects";

// defines the information this component receives from App.tsx
interface ProjectModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed project information back to App.tsx
    onSave: (project: Omit<Project, "id">) => void;

    // existing project being edited (undefined when creating)
    editingProject?: Project | null;
}

// defines the project creation component
function ProjectModal({
    onClose,
    onSave,
    editingProject,
 }: ProjectModalProps) {

    // stores the information entered into the form
    const [name, setName] = useState(editingProject?.name ?? "");
    const [description, setDescription] = useState(editingProject?.description ?? "");
    const [category, setCategory] = useState(editingProject?.category ?? "Animation");

    // converts the existing deadline into the format required by HTML date imputs
    const [deadline, setDeadline] = useState(() => {
        if (!editingProject) return "";

        const [month, day, year] = editingProject.deadline.split(" ");

        const monthNumber = new Date(`${month} 1, ${year}`).getMonth() + 1;

        return `${year}-${String(monthNumber).padStart(2, "0")}-${String(
            parseInt(day, 10)
        ).padStart(2, "0")}`;
    });

    // converts the date input into a more readable fornat
    function formatDeadline(date: string): string {
        const [year, month, day] = date.split("-").map(Number);

        // creates a local date to avoid timezone-related date changes
        const formattedDate = new Date(year, month - 1, day);

        return formattedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });
    }

    // handles the form when the user submits it
    function handleSubmit(event: FormEvent<HTMLFormElement>) {

        // prevents the browser from refreshing the page
        event.preventDefault();

        // sends the completed project information back to App.tsx
        onSave ({
            name: name.trim(),
            description: description.trim(),
            category: category,

            // preserves existing progress when editing
            progress: editingProject?.progress ?? 0,

            // preserves existing status when editing
            status: editingProject?.status ?? "Planning",

            deadline: formatDeadline(deadline),
        });
    }

    return (
        /*
            Modal Background:
            Covers the screen and places the creation form in the center.
        */

        <div className = "fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5">

            {/* Project Creation Form */}
            <form
                onSubmit = {handleSubmit}
                className = "w-full max-w-lg rounded-2xl border border-white/10 bg-[#191A25] p-7 shadow-2xl"
            >

                {/* Modal Heading */}
                <div className = "mb-6 flex items-center justify-between">
                    <div>
                        <h2 className = "text-2xl font-bold text-white">
                            {editingProject ? "Editing Project" : "Create New Project"}
                        </h2>

                        <p className = "mt-1 text-sm text-slate-400">
                            {editingProject
                                ? "Update your project information."
                                : "Add a new project to your creative workspace."}
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type = "button"
                        onClick = {onClose}
                        className = "rounded-lg px-3 py-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        ✕  
                    </button>
                </div>

                {/* Project Name */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Project Name
                    </label>

                    <input
                        type = "text"
                        value = {name}
                        onChange = {(event) => setName(event.target.value)}
                        placeholder = "Enter project name..."
                        required
                        className = "w-full rounded-xl border boder-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Project Description */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>

                    <textarea
                        value = {description}
                        onChange = {(event) => setDescription(event.target.value)}
                        placeholder = "Describe your project..."
                        required
                        rows = {3}
                        className = "w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Project Category */}
                <div className = "mb-5">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Category
                    </label>

                    <select
                        value = {category}
                        onChange = {(event) => setCategory(event.target.value)}
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        <option value = "Animation">Animation</option>
                        <option value = "Game Development">Game Development</option>
                        <option value = "VFX">VFX</option>
                        <option value = "3D Art">3D Art</option>
                        <option value = "Web Design">Web Design</option>
                        <option value = "Other">Other</option>
                    </select>
                </div>

                {/* Project Deadline */}
                <div className = "mb-7">
                    <label className = "mb-2 block text-sm font-medium text-slate-300">
                        Deadline
                    </label>

                    <input
                        type = "date"
                        value = {deadline}
                        onChange = {(event) => setDeadline(event.target.value)}
                        required
                        className = "w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Form Action Buttons */}
                <div className = "flex justify-end gap-3">

                    {/* Cancel Button */}
                    <button
                        type = "button"
                        onClick = {onClose}
                        className = "rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                    >
                        Cancel
                    </button>

                    {/* Submit Button */}
                    <button
                        type = "submit"
                        className = "rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                    >
                        {editingProject ? "Edit Project" : "Create New Project"}
                    </button>

                </div>
            </form>
        </div>
    );
}

export default ProjectModal;