/*
    user.ts

    Purpose:
    Shares the signed-in user with every component that needs it.

    Responsibilities:
    - Hold the signed-in user in a React context, which App fills in.
    - Let any component read the signed-in user with useCurrentUser().

    Note:
    A context passes a value to every component inside it, without handing it
    down as a prop through each component in between.
*/

// imports React's tools for creating and reading a context
import { createContext, useContext } from "react";

// imports the User type
import type { User } from "./projects";

// holds the signed-in user (null while nobody is signed in)
export const CurrentUserContext = createContext<User | null>(null);

// returns the signed-in user, from the nearest CurrentUserContext above the component
export function useCurrentUser(): User | null {
    return useContext(CurrentUserContext);
}