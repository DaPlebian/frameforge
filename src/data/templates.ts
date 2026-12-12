/*
    templates.ts

    Purpose:
    Defines the project templates offered when a new project is created.

    Responsibilities:
    - List each template's name, description, and suggested production stages.
    - Create a project's stages from a template.

    Note:
    Templates only suggest a starting pipeline. The stages they create
    belong to the project and can be changed afterwards.
*/

// imports the Stage type
import type { Stage } from "./projects.ts";

// describes a project template and the stages it suggests
export interface ProjectTemplate {
    // short identifier used in code (e.g. "3d-animation")
    id: string;
    name: string;
    description: string;

    // stage names, in pipeline order
    stages: string[];
}

// every available template, with the general template last as the catch-all
export const PROJECT_TEMPLATES: ProjectTemplate[] = [
    {
        id: "3d-animation",
        name: "3D Animation Production",
        description: "From storyboards through modeling, rigging, and rendering.",
        stages: [
            "Pre-production",
            "Storyboarding",
            "Modeling",
            "Texturing and Materials",
            "Rigging",
            "Animation",
            "Lighting",
            "Rendering",
            "Post-production",
        ],
    },

    {
        id: "2d-animation",
        name: "2D Animation Production",
        description: "From storyboards and animatics through coloring and compositing.",
        stages: [
            "Pre-production",
            "Storyboarding",
            "Animatic",
            "Key Animation",
            "In-betweening",
            "Coloring",
            "Compositing",
            "Post-production",
        ],
    },

    {
        id: "game-development",
        name: "Game Development",
        description: "From concept and prototyping through testing and release.",
        stages: ["Concept", "Prototyping", "Production", "Testing", "Polish", "Release"],
    },

    {
        id: "visual-effects",
        name: "Visual Effects Production",
        description: "From tracking and simulation through compositing and delivery.",
        stages: [
            "Pre-production",
            "Matchmoving",
            "Modeling",
            "Simulation",
            "Lighting and Rendering",
            "Compositing",
            "Final Delivery",
        ],
    },

    {
        id: "general",
        name: "General Creative Project",
        description: "A simple pipeline that suits any kind of creative work.",
        stages: ["Planning", "Production", "Review", "Delivery"],
    },
];

// creates a project's stages from a template, numbered in pipeline order
export function createStagesFromTemplate(templateId: string, projectId: string): Stage[] {
    // finds the template, or returns no stages if the ID is unknown
    const template = PROJECT_TEMPLATES.find((item) => item.id === templateId);
    if (!template) return [];

    // turns each stage name into a full stage with its own ID and position
    return template.stages.map((name, index) => ({
        id: crypto.randomUUID(),
        revision: 1,
        projectId,
        name,
        description: "",
        order: index,
    }));
}