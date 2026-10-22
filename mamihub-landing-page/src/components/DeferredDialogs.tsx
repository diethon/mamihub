import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import type { DialogsProps } from "./Dialogs";
const Dialogs = lazy(() => import("./Dialogs"));
class DialogBoundary extends Component<
  { children: ReactNode; onClose: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="alert"
        className="fixed bottom-24 right-6 z-50 max-w-xs rounded-xl bg-white p-4 font-ui text-sm shadow-lg"
      >
        <p>Không thể mở cửa sổ. Vui lòng kiểm tra kết nối và tải lại trang.</p>
        <button
          className="mt-3 mr-4 underline"
          onClick={() => window.location.reload()}
        >
          Tải lại trang
        </button>
        <button className="underline" onClick={this.props.onClose}>
          Đóng
        </button>
      </div>
    );
  }
}
/** Dialog code and Radix load only after an explicit user interaction. */
export function DeferredDialogs(props: DialogsProps) {
  const { onCloseDownload, onCloseFeedback } = props;
  const trigger = useRef(document.activeElement);
  const close = () => {
    onCloseDownload();
    onCloseFeedback();
    if (trigger.current instanceof HTMLElement)
      trigger.current.focus({ preventScroll: true });
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !document.querySelector('[role="dialog"]')
      ) {
        onCloseDownload();
        onCloseFeedback();
        if (trigger.current instanceof HTMLElement)
          trigger.current.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onCloseDownload, onCloseFeedback]);
  return (
    <DialogBoundary onClose={close}>
      <Suspense
        fallback={
          <div
            role="status"
            className="fixed bottom-24 right-6 z-50 rounded-xl bg-white px-4 py-3 font-ui text-sm shadow-lg"
          >
            Đang mở cửa sổ…
            <button className="ml-4 underline" onClick={close}>
              Đóng
            </button>
          </div>
        }
      >
        <Dialogs {...props} />
      </Suspense>
    </DialogBoundary>
  );
}
