import { Pause, Play } from "lucide-react";
import { useMotionPreferences } from "./preferences";

export function MotionControl() {
  const { paused, reduced, toggle } = useMotionPreferences();
  if (reduced) return null;
  return (
    <button
      className="motion-control"
      onClick={toggle}
      aria-pressed={paused}
      aria-label={paused ? "Bật chuyển động" : "Tạm dừng chuyển động"}
      title={paused ? "Bật chuyển động" : "Tạm dừng chuyển động"}
    >
      {paused ? (
        <Play size={14} aria-hidden="true" />
      ) : (
        <Pause size={14} aria-hidden="true" />
      )}
      <span>{paused ? "Bật chuyển động" : "Dừng chuyển động"}</span>
    </button>
  );
}
