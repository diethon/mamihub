import { Download, Smartphone, X } from "lucide-react";
import { Modal } from "./Modal";
import { downloadUrl } from "../config";
import { androidRelease } from "../androidRelease";
interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}
export function ApkDownloadModal({ isOpen, onClose }: ApkDownloadModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Ứng dụng MamiHub dành cho Android"
    >
      <button
        onClick={onClose}
        className="modal-close"
        aria-label="Đóng cửa sổ"
      >
        <X size={20} />
      </button>
      <span className="modal-app-icon">
        <Smartphone size={28} />
      </span>
      <h2 className="font-display text-3xl font-semibold text-[#172238] mt-5 mb-3">
        MamiHub trên điện thoại
      </h2>
      {downloadUrl ? (
        <>
          <p className="text-sm text-gray-600 leading-relaxed mb-6">
            Bản cài thử MamiHub {androidRelease.version}, dành cho Android{" "}
            {androidRelease.minimumAndroid} trở lên.
          </p>
          <a
            className="button-primary w-full"
            href={downloadUrl}
            download={androidRelease.filename}
            type="application/vnd.android.package-archive"
          >
            <Download size={18} /> Tải ứng dụng Android
          </a>
          <p className="text-xs text-gray-500 mt-5 leading-relaxed">
            Sau khi tải, mở tệp APK. Nếu thiết bị yêu cầu, cho phép cài ứng dụng
            từ trình duyệt đang sử dụng rồi làm theo hướng dẫn trên màn hình.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600 leading-relaxed mb-6">
            Ứng dụng Android đang được chuẩn bị. Liên kết tải sẽ được cập nhật
            khi bản cài đặt sẵn sàng.
          </p>
          <div
            className="rounded-2xl bg-[#fff0f5] p-4 text-sm text-[#a93660]"
            role="status"
          >
            Chưa phát hành tệp cài đặt APK.
          </div>
        </>
      )}
    </Modal>
  );
}
