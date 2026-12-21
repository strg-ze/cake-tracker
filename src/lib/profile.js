// Who is signed in: { id, name, role } from the profiles table.
// App.jsx loads it once and shares it with every page through this
// "context", so any component can call useProfile() to read it.
import { createContext, useContext } from "react";

export const ProfileContext = createContext(null);

export function useProfile() {
  return useContext(ProfileContext);
}
