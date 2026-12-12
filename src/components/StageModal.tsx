/*
    StageModal.tsx

    Purpose:
    Provides a form for adding and editing a project's production stages.

    Responsibilities:
    - Collect the stage's name and description.
    - Pre-fill the form when an existing stage is being edited.
    - Send the completed stage information back to the Pipeline tab.

    This component does not directly modify the stage list.
    App.tsx is responsible for adding or updating the stage.
*/

// imports React's FormEvent type and useState hook
import { useState, type FormEvent } from "react";

// imports the Stage and StageDetails types
import type { Stage, StageDetails } from "../data/projects";

// defines the information this component receives from the Pipeline tab
interface StageModalProps {
    // function that closes the modal
    onClose: () => void;

    // sends the completed stage information back to the Pipeline tab
    onSave: (details: StageDetails) => void;

    // existing stage being edited (null or undefined when adding a stage)
    initialStage?: Stage | null;
}

// defines the StageModal component
function StageModal({ onClose, onSave, initialStage }: StageModalProps) {
    // stores the stage information currently entered into the form
    const [name, setName] = useState(initialStage?.name ?? "");
    const [description, setDescription] = useState(initialStage?.description ?? "");

    // handles the form when the user submits it
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();

        // makes sure the stage has a name
        if (!name.trim()) return;

        // sends the completed stage information back to the Pipeline tab
        onSave({ name: name.trim(), description: description.trim() });
    }

    return (
        /*
            Modal Background:
            Covers the screen and places the form in the center.
        */

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5">
            {/* Stage Form */}
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191A25] p-5 shadow-2xl sm:p-7"
            >
                {/* Modal Heading */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">
                            {initialStage ? "Edit Stage" : "New Stage"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            {initialStage
                                ? "Update this stage's information."
                                : "Add a stage to the end of this project's pipeline."}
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

                {/* Stage Name */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Stage Name
                    </label>

                    <input
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Storyboarding"
                        required
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>

                {/* Stage Description */}
                <div className="mb-7">
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>

                    <textarea
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        placeholder="What happens during this stage (optional)..."
                        rows={3}
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                    />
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
                        disabled={!name.trim()}
                        className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {initialStage ? "Save Changes" : "Add Stage"}
                    </button>
                </div>
            </form>
        </div>
    );
}

// makes the StageModal component available to other files
export default StageModal;