/*
    ProjectModal.tsx

    Purpose:
    Provides a form for creating and editing FrameForge projects.

    Responsibilities:
    - Collect project information from the user, including its status.
    - Pre-fill the form when an existing project is being edited.
    - Let the user choose a production template when creating a project.
    - Validate required form fields.
    - Send the completed project information back to App.tsx.

    This component does not directly modify the project list.
    App.tsx is responsible for adding or updating the project.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the Project interface, the ProjectStatus type, and the list of project statuses
import { PROJECT_STATUSES, type Project, type ProjectStatus } from "../data/projects";

// imports the helper that returns today's date
import { getTodayISO } from "../utils/dates";

// imports the list of project templates
import { PROJECT_TEMPLATES } from "../data/templates";

// defines the information this component receives from App.tsx
interface ProjectModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed project information and the chosen template's ID back to App.tsx
    // the template ID is "" when starting from scratch, and is ignored when editing
    onSave: (project: Omit<Project, "id" | "revision">, templateId: string) => void;

    // existing project being edited (undefined when creating)
    editingProject?: Project | null;
}

// defines the ProjectModal component
function ProjectModal({ onClose, onSave, editingProject }: ProjectModalProps) {
    // stores the information entered into the form
    const [name, setName] = useState(editingProject?.name ?? "");
    const [description, setDescription] = useState(editingProject?.description ?? "");
    const [category, setCategory] = useState(editingProject?.category ?? "Animation");

    // stores the start date, which defaults to today for new projects
    const [startDate, setStartDate] = useState(editingProject?.startDate ?? getTodayISO());

    // stores the deadline in "YYYY-MM-DD" format, which the date input uses directly
    const [deadline, setDeadline] = useState(editingProject?.deadline ?? "");

    // checks whether the deadline comes before the start date
    const datesInvalid = startDate !== "" && deadline !== "" && deadline < startDate;

    const [status, setStatus] = useState<ProjectStatus>(editingProject?.status ?? "Planning");

    // stores the ID of the chosen production template (only used when creating a project)
    const [templateId, setTemplateId] = useState("general");

    // finds the chosen template, which is undefined when starting from scratch
    const selectedTemplate = PROJECT_TEMPLATES.find((template) => template.id === templateId);

    // handles the form when the user submits it
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        // stops if the deadline comes before the start date
        if (datesInvalid) return;

        // sends the completed project information and the chosen template back to App.tsx
        onSave(
            {
                name: name.trim(),
                description: description.trim(),
                category,
                status,
                startDate,
                deadline,
            },
            templateId,
        );
    }

    return (
        /*
            Modal Background:
            Covers the screen and places the form in the center.
        */

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5">
            {/* Project Form */}
            <form
                onSubmit={handleSubmit}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#191A25] p-5 shadow-2xl sm:p-7"
            >
                {/* Modal Heading */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">
                            {editingProject ? "Edit Project" : "New Project"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            {editingProject
                                ? "Update your project information."
                                : "Add a new project to your creative workspace."}
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                        ✕
                    </button>
                </div>

                {/* Project Name */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Project Name
                    </label>

                    <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter project name..."
                        required
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Project Description */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>

                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="Describe your project..."
                        required
                        rows={3}
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Project Category */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Category
                    </label>

                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        <option value="Animation">Animation</option>
                        <option value="Game Development">Game Development</option>
                        <option value="VFX">VFX</option>
                        <option value="3D Art">3D Art</option>
                        <option value="Web Design">Web Design</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                {/* Production Template (only shown when creating a project) */}
                {!editingProject && (
                    <div className="mb-5">
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Production Template
                        </label>

                        <select
                            value={templateId}
                            onChange={(event) => setTemplateId(event.target.value)}
                            className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        >
                            {PROJECT_TEMPLATES.map((template) => (
                                <option key={template.id} value={template.id}>
                                    {template.name}
                                </option>
                            ))}

                            <option value="">Start from scratch (no stages)</option>
                        </select>

                        {/* Template Description */}
                        <p className="mt-2 text-xs text-slate-500">
                            {selectedTemplate
                                ? selectedTemplate.description
                                : "Begin with an empty pipeline and add your own stages later."}
                        </p>

                        {/* Template Stages: previews the stages the template will create */}
                        {selectedTemplate && (
                            <div className="mt-3 flex flex-wrap gap-2">
                                {selectedTemplate.stages.map((stageName, index) => (
                                    <span
                                        key={stageName}
                                        className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300"
                                    >
                                        {index + 1}. {stageName}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Project Status */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">Status</label>

                    <select
                        value={status}
                        onChange={(event) => setStatus(event.target.value as ProjectStatus)}
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    >
                        {PROJECT_STATUSES.map((projectStatus) => (
                            <option key={projectStatus} value={projectStatus}>
                                {projectStatus}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Project Dates */}
                <div className="mb-7">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Start Date */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Start Date
                            </label>

                            <input
                                type="date"
                                value={startDate}
                                onChange={(event) => setStartDate(event.target.value)}
                                required
                                className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                            />
                        </div>

                        {/* Deadline */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Deadline
                            </label>

                            <input
                                type="date"
                                value={deadline}
                                min={startDate}
                                onChange={(event) => setDeadline(event.target.value)}
                                required
                                className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                            />
                        </div>
                    </div>

                    {/* displays a message when the deadline is before the start date */}
                    {datesInvalid && (
                        <p className="mt-2 text-xs text-red-400">
                            The deadline can't be before the start date.
                        </p>
                    )}
                </div>

                {/* Form Action Buttons */}
                <div className="flex justify-end gap-3">
                    {/* Cancel Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                    >
                        Cancel
                    </button>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={datesInvalid}
                        className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                    >
                        {editingProject ? "Save Changes" : "Create Project"}
                    </button>
                </div>
            </form>
        </div>
    );
}

// makes the ProjectModal component available to other files
export default ProjectModal;