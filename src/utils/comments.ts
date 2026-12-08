/*
    comments.ts

    Purpose:
    Provides helper functions for working with comments.

    Responsibilities:
    - Find the comments on a task or an asset, oldest first.
*/

// imports the Comment and CommentTarget types
import type { Comment, CommentTarget } from "../data/projects";

// finds the comments on one task or asset, oldest first so they read like a conversation
export function getComments(
    comments: Comment[],
    targetType: CommentTarget,
    targetId: string,
): Comment[] {
    return comments
        .filter((comment) => comment.targetType === targetType && comment.targetId === targetId)
        .sort((commentA, commentB) => commentA.createdAt.localeCompare(commentB.createdAt));
}