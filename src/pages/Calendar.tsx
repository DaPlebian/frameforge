/*
    Calendar.tsx

    Purpose:
    Displays project deadlines and task due dates on a monthly calendar.

    Responsibilities:
    - Display one month at a time, with buttons for the previous month, today, and the next month.
    - Show each day's deadlines and tasks, linking to their pages.
    - List everything due on the selected day.
    - Filter the calendar by project.
*/

// imports React's hook for managing changing data
import { useState } from "react";

// imports the link component for moving between pages
import { Link } from "react-router";

// imports icons from the Lucide React library
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Flag } from "lucide-react";

// imports the Project and Task types
import type { Project, Task } from "../data/projects";

// imports the date helper functions
import {
    addMonths,
    formatDate,
    formatDayHeading,
    formatMonthYear,
    getCalendarDays,
    getMonthStart,
    getTodayISO,
} from "../utils/dates";

// imports the calendar helper functions and the CalendarEvent type
import { getCalendarEvents, groupEventsByDate, type CalendarEvent } from "../utils/calendar";

// the column headings, in the same order as the days (Sunday first)
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// the most events shown inside one day before "+ more"
const MAX_EVENTS_PER_DAY = 3;

// styles shared by the dropdown and the month buttons
const controlStyles =
    "rounded-xl border border-white/10 bg-[#191A25] text-sm text-slate-300 outline-none transition hover:border-white/20 focus:border-violet-500";

// defines the information this component receives from App.tsx
interface CalendarProps {
    projects: Project[];
    tasks: Task[];
}

// defines the information an event pill receives
interface EventPillProps {
    event: CalendarEvent;
}

// defines a small colored link for one event inside a calendar day
function EventPill({ event }: EventPillProps) {
    const isDeadline = event.kind === "deadline";

    return (
        <Link
            to={event.link}
            title={`${isDeadline ? "Deadline: " : ""}${event.title} (${event.projectName})`}
            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${
                isDeadline
                    ? "bg-red-500/15 text-red-300 hover:bg-red-500/25"
                    : event.completed
                      ? "bg-white/5 text-slate-500 line-through hover:bg-white/10"
                      : "bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
            }`}
        >
            {isDeadline && <Flag size={10} className="shrink-0" />}
            <span className="truncate">{event.title}</span>
        </Link>
    );
}

// defines the Calendar component
function Calendar({ projects, tasks }: CalendarProps) {
    const today = getTodayISO();

    // stores the first day of the month being shown, starting with this month
    const [monthStart, setMonthStart] = useState(getMonthStart(today));

    // stores the day whose events are listed below the calendar, starting with today
    const [selectedDate, setSelectedDate] = useState(today);

    // stores the chosen project filter: "All", or a project's ID
    const [projectFilter, setProjectFilter] = useState("All");

    // the projects that can be chosen in the filter (archived ones are never shown)
    const activeProjects = projects.filter((project) => project.status !== "Archived");

    // the projects whose events are shown
    const shownProjects =
        projectFilter === "All"
            ? projects
            : projects.filter((project) => project.id === projectFilter);

    // every event, grouped by day, and the days shown this month
    const eventsByDate = groupEventsByDate(getCalendarEvents(shownProjects, tasks));
    const days = getCalendarDays(monthStart);

    // the events on the selected day
    const selectedEvents = eventsByDate.get(selectedDate) ?? [];

    // moves to the previous (-1) or next (1) month, selecting its first day
    function changeMonth(months: number) {
        const newMonthStart = addMonths(monthStart, months);

        setMonthStart(newMonthStart);
        setSelectedDate(newMonthStart);
    }

    // returns to this month, selecting today
    function goToToday() {
        setMonthStart(getMonthStart(today));
        setSelectedDate(today);
    }

    return (
        // main container for the calendar page
        <div className="mx-auto max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
            {/* PAGE HEADER */}
            <section>
                <h2 className="text-3xl font-bold tracking-tight">Calendar</h2>

                <p className="mt-2 text-sm text-slate-400">
                    Project deadlines and task due dates, month by month.
                </p>
            </section>

            {/* CALENDAR: Month Controls and the Month Grid */}
            <section>
                {/* MONTH CONTROLS */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold">{formatMonthYear(monthStart)}</h3>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Project Filter */}
                        <select
                            value={projectFilter}
                            onChange={(event) => setProjectFilter(event.target.value)}
                            aria-label="Filter by project"
                            className={`${controlStyles} px-4 py-2.5`}
                        >
                            <option value="All">All Projects</option>

                            {activeProjects.map((project) => (
                                <option key={project.id} value={project.id}>
                                    {project.name}
                                </option>
                            ))}
                        </select>

                        {/* Previous Month, Today, and Next Month Buttons */}
                        <button
                            type="button"
                            onClick={() => changeMonth(-1)}
                            aria-label="Previous month"
                            className={`${controlStyles} p-2.5`}
                        >
                            <ChevronLeft size={18} />
                        </button>

                        <button
                            type="button"
                            onClick={goToToday}
                            className={`${controlStyles} px-4 py-2.5`}
                        >
                            Today
                        </button>

                        <button
                            type="button"
                            onClick={() => changeMonth(1)}
                            aria-label="Next month"
                            className={`${controlStyles} p-2.5`}
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>

                {/* MONTH GRID: the 1px gaps between the days show the background, drawing the lines */}
                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
                    {/* Weekday Headings */}
                    <div className="grid min-w-[700px] grid-cols-7 gap-px">
                        {WEEKDAYS.map((weekday) => (
                            <div
                                key={weekday}
                                className="bg-[#191A25] px-3 py-2 text-xs font-medium uppercase tracking-wide text-slate-500"
                            >
                                {weekday}
                            </div>
                        ))}
                    </div>

                    {/* Days */}
                    <div className="mt-px grid min-w-[700px] grid-cols-7 gap-px">
                        {days.map((day) => {
                            const dayEvents = eventsByDate.get(day) ?? [];
                            const hiddenCount = dayEvents.length - MAX_EVENTS_PER_DAY;

                            const isToday = day === today;
                            const isSelected = day === selectedDate;

                            // "YYYY-MM" is the same for every day in the shown month
                            const inMonth = day.slice(0, 7) === monthStart.slice(0, 7);

                            return (
                                <div
                                    key={day}
                                    className={`min-h-28 min-w-0 p-2 ${
                                        inMonth ? "bg-[#191A25]" : "bg-[#14151E]"
                                    } ${isSelected ? "ring-1 ring-inset ring-violet-500" : ""}`}
                                >
                                    {/* Day Number: selects the day */}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDate(day)}
                                        aria-label={formatDate(day, "long")}
                                        aria-pressed={isSelected}
                                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition ${
                                            isToday
                                                ? "bg-violet-600 text-white"
                                                : inMonth
                                                  ? "text-slate-300 hover:bg-white/10"
                                                  : "text-slate-600 hover:bg-white/10"
                                        }`}
                                    >
                                        {Number(day.slice(8))}
                                    </button>

                                    {/* the day's first few events */}
                                    <ul className="mt-1 space-y-1">
                                        {dayEvents.slice(0, MAX_EVENTS_PER_DAY).map((event) => (
                                            <li key={event.id}>
                                                <EventPill event={event} />
                                            </li>
                                        ))}
                                    </ul>

                                    {/* selects the day to list the events that didn't fit */}
                                    {hiddenCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedDate(day)}
                                            className="mt-1 px-1.5 text-[11px] text-slate-500 transition hover:text-violet-300"
                                        >
                                            +{hiddenCount} more
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Legend */}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-red-500/40" />
                        Project deadline
                    </span>

                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-violet-500/40" />
                        Task due
                    </span>

                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-white/10" />
                        Completed task
                    </span>
                </div>
            </section>

            {/* SELECTED DAY: Everything Due on the Chosen Day */}
            <section>
                <h3 className="mb-4 text-xl font-semibold">
                    {selectedDate === today ? "Today, " : ""}
                    {formatDayHeading(selectedDate)}
                </h3>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#191A25]">
                    {selectedEvents.map((event) => (
                        <Link
                            key={event.id}
                            to={event.link}
                            className="group flex items-center gap-3 border-b border-white/5 px-6 py-4 transition last:border-0 hover:bg-white/5"
                        >
                            {/* Event Icon */}
                            {event.kind === "deadline" ? (
                                <Flag size={18} className="shrink-0 text-red-400" />
                            ) : event.completed ? (
                                <CheckCircle2 size={18} className="shrink-0 text-green-400" />
                            ) : (
                                <Circle size={18} className="shrink-0 text-slate-500" />
                            )}

                            {/* Event Information */}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-200 transition group-hover:text-violet-300">
                                    {event.title}
                                </p>

                                <p className="mt-1 truncate text-xs text-slate-500">
                                    {event.kind === "deadline"
                                        ? "Project deadline"
                                        : `Task due · ${event.projectName}`}
                                </p>
                            </div>
                        </Link>
                    ))}

                    {/* displays a message when nothing is due on the selected day */}
                    {selectedEvents.length === 0 && (
                        <div className="px-6 py-10 text-center text-sm text-slate-500">
                            Nothing is due on this day.
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}

// makes the Calendar component available to other files
export default Calendar;