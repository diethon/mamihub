import { ApkDownloadModal } from "./ApkDownloadModal";
import { FeedbackModal } from "./FeedbackModal";
export interface DialogsProps {
  downloadOpen: boolean;
  feedbackOpen: boolean;
  onCloseDownload: () => void;
  onCloseFeedback: () => void;
}
export default function Dialogs(props: DialogsProps) {
  return (
    <>
      {props.downloadOpen && (
        <ApkDownloadModal isOpen onClose={props.onCloseDownload} />
      )}
      {props.feedbackOpen && (
        <FeedbackModal isOpen onClose={props.onCloseFeedback} />
      )}
    </>
  );
}
