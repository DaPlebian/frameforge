/*
    VersionFileInput.tsx

    Purpose:
    Lets the user give a new asset version its file.

    Responsibilities:
    - Switch between uploading a file and typing a path or link.
    - Let the user choose a file, or drag one onto the box.
    - Show the chosen file's name and size, the upload's progress, and any problem.

    How It Works:
    The form that shows this component calls useVersionFile, and passes what it returns
    in as 'versionFile'. The form uploads the file when it is submitted.
*/

// imports the type of a drag event
import type { DragEvent } from "react";

// imports icons from the Lucide React library
import { CloudUpload, FileText, Link2, X } from "lucide-react";

// imports the type of what useVersionFile returns
import type { FileMode, VersionFile } from "../hooks/useVersionFile";

// imports the largest upload allowed
import { MAX_FILE_SIZE_MB } from "../data/files";

// imports the helpers that write a file's size and list the accepted types
import { ACCEPTED_FILE_TYPES, formatFileSize } from "../utils/files";

// the two choices of the switch at the top, and their labels
const MODE_OPTIONS: { mode: FileMode; label: string }[] = [
    { mode: "upload", label: "Upload File" },
    { mode: "location", label: "Path or Link" },
];

// defines the information this component receives
interface VersionFileInputProps {
    versionFile: VersionFile;
}

// defines the VersionFileInput component
function VersionFileInput({ versionFile }: VersionFileInputProps) {
    const { mode, file, progress, error, isUploading } = versionFile;

    // lets a file be dropped on the box: the browser would otherwise open the file itself
    function handleDragOver(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
    }

    // takes the first file dropped on the box
    function handleDrop(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        if (isUploading) return;

        versionFile.chooseFile(event.dataTransfer.files[0] ?? null);
    }

    return (
        <div>
            {/* Mode Switch */}
            <div className="mb-3 inline-flex rounded-lg border border-white/10 bg-[#11121A] p-1">
                {MODE_OPTIONS.map((option) => (
                    <button
                        key={option.mode}
                        type="button"
                        onClick={() => versionFile.changeMode(option.mode)}
                        disabled={isUploading}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                            mode === option.mode
                                ? "bg-violet-600 text-white"
                                : "text-slate-400 hover:text-white"
                        }`}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {mode === "location" ? (
                // Path or Link
                <div className="relative">
                    <Link2
                        size={16}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                        type="text"
                        value={versionFile.location}
                        onChange={(event) => versionFile.setLocation(event.target.value)}
                        placeholder="e.g. models/hero_v001.blend or a shared drive link"
                        aria-label="File path or link"
                        className="w-full rounded-xl border border-white/10 bg-[#11121A] py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-violet-500"
                    />
                </div>
            ) : file ? (
                // Chosen File
                <div className="rounded-xl border border-white/10 bg-[#11121A] px-4 py-3">
                    <div className="flex items-center gap-3">
                        <FileText size={18} className="shrink-0 text-violet-300" />

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-slate-200">{file.name}</p>
                            <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                        </div>

                        {!isUploading && (
                            <button
                                type="button"
                                onClick={() => versionFile.chooseFile(null)}
                                aria-label="Remove the chosen file"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-white"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {/* Progress Bar: shown while the file is being sent */}
                    {progress !== null && (
                        <div className="mt-3">
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div
                                    className="h-full rounded-full bg-violet-500 transition-all"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            <p className="mt-1 text-xs text-slate-400">Uploading… {progress}%</p>
                        </div>
                    )}
                </div>
            ) : (
                // Drop Box: a label, so clicking anywhere on it opens the hidden file picker
                <label
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#11121A] px-4 py-6 text-center transition hover:border-violet-500/60"
                >
                    <CloudUpload size={24} className="text-violet-300" />

                    <span className="text-sm text-slate-200">Choose a file, or drag it here</span>

                    <span className="text-xs text-slate-500">
                        Images, video, audio, 3D files, PDFs, and more, up to {MAX_FILE_SIZE_MB} MB
                    </span>

                    {/* the real file picker, hidden: the label above opens it */}
                    <input
                        type="file"
                        accept={ACCEPTED_FILE_TYPES}
                        onChange={(event) =>
                            versionFile.chooseFile(event.target.files?.[0] ?? null)
                        }
                        className="sr-only"
                    />
                </label>
            )}

            {/* Problem Message */}
            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
        </div>
    );
}

// makes the VersionFileInput component available to other files
export default VersionFileInput;