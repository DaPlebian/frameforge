/*
    CommentSection.tsx

    Purpose:
    Displays the comments on a task or an asset, and lets the user add new ones.

    Responsibilities:
    - List the comments, oldest first, with their author and time.
    - Let the user write and post a comment (with the Post button or Ctrl+Enter).
    - Let the user delete their own comments, after confirming.

    Properties:
    - comments: The comments to display, already in order.
    - onAddComment: Runs with the new comment's text when one is posted.
    - onDeleteComment: Runs with a comment's ID when it is deleted.
*/

// imports React's hooks and types
import { useState, type FormEvent, type KeyboardEvent } from "react";

// imports icons from the Lucide React library
import { MessageSquare, Send, Trash2 } from "lucide-react";

// imports the small icon-only button and the shared delete confirmation dialog
import IconButton from "./IconButton";
import ConfirmDialog from "./ConfirmDialog";

// imports the hook that reads the signed-in user
import { useCurrentUser } from "../data/user";

// imports the timestamp formatting helper
import { formatDateTime } from "../utils/dates";

// imports the Comment type
import type { Comment } from "../data/projects";

// defines the information this component receives
interface CommentSectionProps {
    comments: Comment[];
    onAddComment: (text: string) => void;
    onDeleteComment: (commentId: string) => void;
}

// defines the CommentSection component
function CommentSection({ comments, onAddComment, onDeleteComment }: CommentSectionProps) {
    // reads the signed-in user, to find which comments are theirs
    const currentUser = useCurrentUser();

    // stores the comment currently being written
    const [text, setText] = useState("");

    // stores the comment selected for deletion
    const [deletingComment, setDeletingComment] = useState<Comment | null>(null);

    // posts the comment being written (if it isn't empty) and clears the box
    function postComment() {
        if (!text.trim()) return;

        onAddComment(text.trim());
        setText("");
    }

    // handles the form when the user clicks Post
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // prevents the browser from refreshing the page
        event.preventDefault();
        postComment();
    }

    // posts the comment when the user presses Ctrl+Enter (or Cmd+Enter on a Mac)
    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            postComment();
        }
    }

    // deletes the comment selected for deletion and closes the dialog
    function handleConfirmDelete() {
        if (!deletingComment) return;

        onDeleteComment(deletingComment.id);
        setDeletingComment(null);
    }

    return (
        <section className="rounded-2xl border border-white/10 bg-[#191A25] p-6">
            {/* Section Heading */}
            <h3 className="mb-5 flex items-center gap-2 text-lg font-semibold">
                <MessageSquare size={18} className="text-slate-500" />
                Comments
                <span className="text-sm font-normal text-slate-500">({comments.length})</span>
            </h3>

            {/* COMMENT LIST: a message when there are none, otherwise every comment */}
            {comments.length === 0 ? (
                <p className="mb-5 rounded-xl border border-dashed border-white/10 px-4 py-3 text-xs text-slate-500">
                    No comments yet. Start the conversation below.
                </p>
            ) : (
                <ul className="mb-5 space-y-4">
                    {comments.map((comment) => (
                        <li key={comment.id} className="flex items-start gap-3">
                            {/* Author's Initial */}
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-sm font-semibold text-violet-300">
                                {comment.author.charAt(0).toUpperCase()}
                            </span>

                            {/* Author, Time, and Text */}
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium text-slate-200">
                                        {comment.author}
                                    </p>

                                    <p className="text-xs text-slate-500">
                                        {formatDateTime(comment.createdAt)}
                                    </p>

                                    {/* Delete Button: only on the signed-in user's own comments */}
                                    {comment.authorId === currentUser?.id && (
                                        <span className="ml-auto">
                                            <IconButton
                                                label="Delete comment"
                                                icon={Trash2}
                                                onClick={() => setDeletingComment(comment)}
                                                danger
                                            />
                                        </span>
                                    )}
                                </div>

                                <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
                                    {comment.text}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {/* NEW COMMENT FORM */}
            <form onSubmit={handleSubmit}>
                <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a comment..."
                    aria-label="New comment"
                    rows={3}
                    className="w-full resize-none rounded-xl border border-white/10 bg-[#11121A] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                />

                <div className="mt-2 flex items-center justify-between">
                    <p className="text-xs text-slate-500">Press Ctrl+Enter to post.</p>

                    {/* Post Button: disabled until something has been written */}
                    <button
                        type="submit"
                        disabled={!text.trim()}
                        className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={14} />
                        Post
                    </button>
                </div>
            </form>

            {/* Delete Comment Confirmation Dialog */}
            {deletingComment && (
                <ConfirmDialog
                    title="Delete Comment?"
                    itemName="this comment"
                    confirmLabel="Delete Comment"
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setDeletingComment(null)}
                />
            )}
        </section>
    );
}

// makes the CommentSection component available to other files
export default CommentSection;