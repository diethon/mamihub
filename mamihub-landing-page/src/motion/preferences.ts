import { createContext, useContext } from "react";

export const MotionContext = createContext({
  enabled: true,
  rich: false,
  paused: false,
  reduced: false,
  toggle: () => {},
});
export const useMotionPreferences = () => useContext(MotionContext);
