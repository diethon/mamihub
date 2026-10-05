import { ProfileEditForm } from '../profile/ProfileEditForm';
import { SavedAddresses } from '../address/SavedAddresses';
import { useState, type ReactNode, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { useDemo } from "../../context/DemoContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  DemoActionForm,
  type ActionValues,
  type ActionField,
} from "./DemoActionForm";
import { formatCurrency } from "../../utils/formatCurrency";

interface ActionDialog {
  action: string;
  title: string;
  id: string;
}
const informationalContent: Record<string, string> = {
  "Quy chế Mamihub":
    "Bản demo cho phép xem và thử luồng đặt hàng, đồng kiểm. Chưa có thanh toán, vận chuyển hay kiểm định thật. Khi có backend, đơn hàng và chính sách sẽ được xác nhận bởi nền tảng.",
  "Thông báo":
    "Bạn đang dùng dữ liệu demo. Chưa có thông báo từ hệ thống thật.",
};
export function InteractionSurface({ children }: { children: ReactNode }) {
  const demo = useDemo();
  const navigate = useNavigate();
  const location = useLocation();
  const [dialog, setDialog] = useState<ActionDialog | null>(null);
  const [copied, setCopied] = useState(false);
  const requestedConversation = new URLSearchParams(location.search).get(
    "conversation",
  );
  const conversationId =
    demo.state.conversations.find(
      (item) =>
        item.id === requestedConversation &&
        item.participantIds.includes(demo.user?.id ?? ""),
    )?.id ??
    demo.state.conversations.find((item) =>
      item.participantIds.includes(demo.user?.id ?? ""),
    )?.id ??
    "";
  const orderId = location.pathname.split("/")[2] ?? "";
  async function share(url = window.location.href) {
    setDialog({ action: "share", title: "Chia sẻ liên kết", id: url });
    setCopied(false);
  }
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest<HTMLElement>("[data-demo-action]");
    if (!target || !event.currentTarget.contains(target)) return;
    const action = target.dataset.demoAction;
    const id = target.dataset.demoId ?? "";
    const title =
      target.getAttribute("aria-label") ||
      target.innerText.trim() ||
      target.title ||
      "Thông tin";
    event.preventDefault();
    if (action === "navigate") {
      navigate(id);
      return;
    }
    if (action === "favorite") {
      demo.favorite(id);
      return;
    }
    if (action === "add-cart" || action === "buy") {
      demo.addCart(id, action === "buy");
      return;
    }
    if (action === "chat") {
      if (id) demo.openConversation(id);
      else navigate("/messages");
      return;
    }
    if (action === "share") {
      const product = demo.state.products.find((product) => product.id === id);
      void share(
        product
          ? `${window.location.origin}/products/${product.slug}`
          : id || window.location.href,
      );
      return;
    }
    if (action === "select") {
      target.parentElement
        ?.querySelectorAll<HTMLElement>("[data-demo-action='select']")
        .forEach((button) => {
          button.setAttribute("aria-pressed", String(button === target));
          button.classList.remove("ring-2", "ring-primary");
        });
      return;
    }
    if (action === "logout") {
      demo.logout();
      return;
    }
    if (action === "profile-tab") {
      const params = new URLSearchParams(location.search);
      params.set("tab", id);
      navigate(`/profile?${params}`);
      return;
    }
    if (action === "edit-listing") {
      navigate(`/listings/new?edit=${id}`);
      return;
    }
    if (action === "sold" || action === "boost") {
      const product = demo.state.products.find((product) => product.id === id);
      if (!product || product.sellerId !== demo.user?.id) {
        toast.error("Bạn chỉ được sửa tin đăng của mình.");
        return;
      }
      if (demo.mode === 'api') {
        if (action === 'boost') { toast.info('MVP chưa hỗ trợ đẩy tin.'); return; }
        void demo.saveProduct({ ...product, status: 'SOLD' });
        return;
      }
      demo.saveProduct({
        ...product,
        ...(action === "sold"
          ? { status: "SOLD" as const }
          : { createdAt: new Date().toISOString() }),
      });
      toast.success(
        action === "sold"
          ? "Đã đánh dấu đã bán trong demo."
          : "Đã cập nhật thời điểm đăng trong demo.",
      );
      return;
    }
    if (action === "mute") {
      demo.toggleMuted(conversationId);
      toast.info(
        demo.state.muted.includes(conversationId)
          ? "Đã bật thông báo demo."
          : "Đã tắt thông báo demo.",
      );
      return;
    }
    if (action === "mark-read") {
      demo.markRead();
      return;
    }
    if (action === "offer-reject" || action === "offer-accept") {
      demo.sendMessage(
        conversationId,
        action === "offer-accept"
          ? "Mình đồng ý mức giá đề nghị này."
          : "Mình chưa đồng ý mức giá này.",
      );
      toast.info(
        "Đã phản hồi đề nghị trong đoạn chat demo; giá tin đăng không thay đổi.",
      );
      return;
    }
    if (action === "quick-reply") {
      demo.sendMessage(conversationId, title);
      return;
    }
    if (action === "invoice") {
      const order = demo.state.orders.find(
        (item) => item.id === orderId && item.userId === demo.user?.id,
      );
      if (!order) {
        toast.error("Không tìm thấy đơn hàng của bạn.");
        return;
      }
      const receipt = `ĐƠN HÀNG DEMO — KHÔNG PHẢI HÓA ĐƠN THANH TOÁN\n${order.id}\n${order.items.map((item) => `${demo.state.products.find((product) => product.id === item.productId)?.name}: ${item.quantity} x ${formatCurrency(item.unitPrice)}`).join("\n")}\nTổng demo: ${formatCurrency(order.totals.total)}`;
      const url = URL.createObjectURL(
        new Blob([receipt], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${order.id}-demo.txt`;
      link.click();
      URL.revokeObjectURL(url);
      return;
    }
    if (
      action === "edit-profile" ||
      action === "edit-address" ||
      action === "offer" ||
      action === "report" ||
      action?.startsWith("inspection")
    ) {
      if (!demo.requireSession()) return;
      setDialog({ action, title, id: id || orderId });
      return;
    }
    if (action === "rating") {
      demo.preference("rating-" + (target.dataset.demoGroup ?? "seller"), id);
      toast.info(`Đã chọn ${id}/5 sao cho đánh giá demo.`);
      return;
    }
    if (action === "close") {
      target
        .closest<HTMLElement>("[role='status'], #success-toast")
        ?.setAttribute("hidden", "");
      return;
    }
    if (action === "view-media") {
      setDialog({ action: "media", title, id });
      return;
    }
    if (action === "photo" || action === "video") {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = action === "photo" ? "image/*" : "video/*";
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          toast.error("Chọn tệp tối đa 5MB.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result !== "string") return;
          if (location.pathname === "/messages")
            demo.sendMessage(conversationId, "Tệp đính kèm demo", [
              { image: reader.result, alt: file.name },
            ]);
          else
            setDialog({ action: "media", title: file.name, id: reader.result });
        };
        reader.readAsDataURL(file);
      };
      input.click();
      return;
    }
    setDialog({ action: "info", title, id });
  }
  async function submit(values: ActionValues) {
    if (!dialog) return;
    const text = (key: keyof ActionValues) => values[key].trim();
    if (dialog.action === 'edit-profile') {
      if (await demo.updateUser({ name: text('name'), location: text('location') }) === false) return;
    }
    if (dialog.action === 'edit-address') {
      const saved = await demo.updateAddress({
        recipientName: text("name"),
        phone: text("phone"),
        address: text("address"),
        instructions: text("instructions"),
      });
      if (saved === false) return;
    }
    if (dialog.action === "offer")
      demo.sendMessage(
        conversationId,
        `Mình đề nghị ${formatCurrency(Number(text("price")))}.`,
        undefined,
        Number(text("price")),
      );
    if (dialog.action === "report") {
      demo.block(conversationId);
      toast.info(
        "Đã thay đổi trạng thái chặn trong demo. Không gửi báo cáo cho quản trị thật.",
      );
    }
    if (
      dialog.action === "inspection-accept" ||
      dialog.action === "inspection-reject"
    )
      demo.inspect(dialog.id, dialog.action === "inspection-accept");
    if (demo.mode !== 'api' && ["edit-profile", "edit-address", "offer"].includes(dialog.action))
      toast.success("Đã cập nhật dữ liệu demo.");
    setDialog(null);
  }
  const fields: ActionField[] =
    dialog?.action === "edit-profile"
      ? [
          { label: "Họ và tên", name: "name", value: demo.user?.name ?? "" },
          {
            label: "Khu vực",
            name: "location",
            value: demo.user?.location ?? "",
          },
        ]
      : dialog?.action === "edit-address"
        ? [
            {
              label: "Người nhận",
              name: "name",
              value: demo.state.address.recipientName,
            },
            {
              label: "Số điện thoại",
              name: "phone",
              value: demo.state.address.phone,
              type: "tel",
            },
            {
              label: "Địa chỉ",
              name: "address",
              value: demo.state.address.address,
            },
            {
              label: "Ghi chú giao hàng",
              name: "instructions",
              value: demo.state.address.instructions,
            },
          ]
        : dialog?.action === "offer"
          ? [
              {
                label: "Giá đề nghị (VNĐ)",
                name: "price",
                value: "",
                type: "number",
              },
            ]
          : [];
  return (
    <div className="contents" onClick={handleClick}>
      {children}
      <Dialog
        open={Boolean(dialog)}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialog?.title}</DialogTitle>
            <DialogDescription>
              {demo.mode === 'api' ? 'Cập nhật thông tin hiển thị trên hồ sơ của bạn.' : 'Thao tác trong bản demo, không gọi dịch vụ thật.'}
            </DialogDescription>
          </DialogHeader>
          {dialog?.action === "share" ? (
            <div className="space-y-3">
              <Input aria-label="Liên kết chia sẻ" readOnly value={dialog.id} />
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(dialog.id);
                    setCopied(true);
                  } catch {
                    toast.info(
                      "Hãy chọn và sao chép liên kết trong ô phía trên.",
                    );
                  }
                }}
              >
                {copied ? "Đã sao chép" : "Sao chép liên kết"}
              </Button>
            </div>
          ) : dialog?.action === "media" ? (
            dialog.id.startsWith("data:video") ? (
              <video className="max-h-96" src={dialog.id} controls />
            ) : (
              <img
                className="max-h-96 object-contain"
                src={dialog.id}
                alt={dialog.title}
              />
            )
          ) : dialog?.action === "info" ? (
            <p className="text-sm leading-6">
              {informationalContent[dialog.title] ??
                "Nội dung này là hướng dẫn trong bản demo: mẹ có thể xem sản phẩm, nhắn tin, lưu yêu thích và thử đặt đơn. Việc kiểm định, hỗ trợ, giao nhận và hoàn tiền chưa kết nối dịch vụ thật."}
            </p>
          ) : dialog?.action === "edit-profile" && demo.mode === "api" ? <ProfileEditForm onSaved={() => setDialog(null)} /> : dialog?.action === "edit-address" && demo.mode === "api" ? <SavedAddresses /> : (
            <DemoActionForm
              key={dialog?.action + "/" + dialog?.id}
              action={dialog?.action ?? ""}
              fields={fields}
              onSubmit={submit}
              pending={demo.pending}
            >
              {dialog?.action === "report" && (
                <p className="text-sm">
                  Chặn hoặc bỏ chặn cuộc trò chuyện này trong demo?
                </p>
              )}
              {dialog?.action.startsWith("inspection") && (
                <p className="text-sm">
                  Xác nhận kết quả đồng kiểm trong demo? Trạng thái này chỉ được
                  ghi nhận một lần; không chuyển tiền hoặc hoàn tiền thật.
                </p>
              )}
            </DemoActionForm>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
