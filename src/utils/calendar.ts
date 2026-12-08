/*
    calendar.ts

    Purpose:
    Provides helper functions for the Calendar page.

    Responsibilities:
    - Turn project deadlines and task due dates into calendar events.
    - Group events by the day they fall on.
*/

// imports the Project and Task types
import type { Project, Task } from "../data/projects";

// describes one thing shown on the calendar: a project's deadline, or a task's due date
export interface CalendarEvent {
    // unique within the calendar (a project's deadline uses "deadline-" plus its project's ID)
    id: string;

    kind: "deadline" | "task";

    // the day it falls on, as "YYYY-MM-DD"
    date: string;

    // the project's name or the task's title
    title: string;

    // the name of the project it belongs to
    projectName: string;

    // the page it opens
    link: string;

    // whether the project or task is completed
    completed: boolean;
}

// creates the calendar events for the given projects and their tasks
// archived projects are left out, along with their tasks
export function getCalendarEvents(projects: Project[], tasks: Task[]): CalendarEvent[] {
    const visibleProjects = projects.filter((project) => project.status !== "Archived");

    // one deadline per project
    const deadlines = visibleProjects.map((project): CalendarEvent => ({
        id: `deadline-${project.id}`,
        kind: "deadline",
        date: project.deadline,
        title: project.name,
        projectName: project.name,
        link: `/projects/${project.id}`,
        completed: project.status === "Completed",
    }));

    // one event per task, using its due date
    const taskEvents = visibleProjects.flatMap((project) =>
        tasks
            .filter((task) => task.projectId === project.id)
            .map((task): CalendarEvent => ({
                id: task.id,
                kind: "task",
                date: task.dueDate,
                title: task.title,
                projectName: project.name,
                link: `/projects/${project.id}/tasks/${task.id}`,
                completed: task.status === "Completed",
            })),
    );

    // deadlines come first, so they are listed first on each day
    return [...deadlines, ...taskEvents];
}

// groups events by their date, so each calendar day can find its own events quickly
export function groupEventsByDate(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
    const eventsByDate = new Map<string, CalendarEvent[]>();

    for (const event of events) {
        const dayEvents = eventsByDate.get(event.date) ?? [];
        eventsByDate.set(event.date, [...dayEvents, event]);
    }

    return eventsByDate;
}