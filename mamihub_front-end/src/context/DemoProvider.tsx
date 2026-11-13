import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { DemoAccountState, DemoSeed } from "../types/demo";
import type { Order, Product, PaymentMethod } from "../types";
import { demoStorageKey, readDemoState } from "../lib/demoStorage";
import { DemoContext, type DemoContextValue } from "./DemoContext";

const emptyAccount: DemoAccountState = {
  cart: [],
  favorites: [],
  selected: [],
  voucher: false,
};
export function DemoProvider({
  seed,
  children,
}: {
  seed: DemoSeed;
  children: ReactNode;
}) {
  const [state, setState] = useState(() => readDemoState(seed));
  const navigate = useNavigate();
  const user = state.users.find((user) => user.id === state.userId);
  const account = state.userId
    ? (state.accounts[state.userId] ?? emptyAccount)
    : emptyAccount;
  const selectedItems = account.cart.filter((item) =>
    account.selected.includes(item.productId),
  );
  const subtotal = selectedItems.reduce(
    (sum, item) =>
      sum +
      (state.products.find((product) => product.id === item.productId)?.price ??
        0) *
        item.quantity,
    0,
  );
  const shipping = subtotal
    ? new Set(
        selectedItems.map(
          (item) =>
            state.products.find((product) => product.id === item.productId)
              ?.sellerId,
        ),
      ).size * 30000
    : 0;
  const voucherDiscount = account.voucher ? Math.min(50000, subtotal) : 0;
  const totals = {
    subtotal,
    shipping,
    shippingDiscount: shipping,
    voucherDiscount,
    total: subtotal - voucherDiscount,
    savings:
      selectedItems.reduce((sum, item) => {
        const product = state.products.find(
          (product) => product.id === item.productId,
        );
        return (
          sum +
          Math.max(0, (product?.originalPrice ?? 0) - (product?.price ?? 0)) *
            item.quantity
        );
      }, 0) + voucherDiscount,
  };
  useEffect(() => {
    try {
      localStorage.setItem(demoStorageKey, JSON.stringify(state));
    } catch {
      /* Demo remains usable without persistence. */
    }
  }, [state]);
  function requireSession() {
    if (user) return true;
    toast.info("Đăng nhập tài khoản demo để tiếp tục.");
    navigate("/login");
    return false;
  }
  function editAccount(
    update: (current: DemoAccountState) => DemoAccountState,
  ) {
    if (!requireSession() || !state.userId) return;
    const userId = state.userId;
    setState((current) => ({
      ...current,
      accounts: {
        ...current.accounts,
        [userId]: update(current.accounts[userId] ?? emptyAccount),
      },
    }));
  }
  function addCart(productId: string, buyNow = false) {
    if (!requireSession()) return;
    const product = state.products.find((product) => product.id === productId);
    if (
      !product ||
      product.status !== "ACTIVE" ||
      product.listingType !== "SALE" ||
      product.sellerId === state.userId
    ) {
      toast.error("Món đồ này không thể thêm vào giỏ.");
      return;
    }
    editAccount((current) => ({
      ...current,
      cart: current.cart.some((item) => item.productId === productId)
        ? current.cart
        : [...current.cart, { productId, quantity: 1 }],
      selected: buyNow
        ? [productId]
        : [...new Set([...current.selected, productId])],
    }));
    toast.success("Đã thêm vào giỏ hàng demo.");
    if (buyNow) navigate("/checkout");
  }
  function placeOrder(paymentMethod: PaymentMethod): Order | undefined {
    if (!requireSession() || !user) return;
    if (!selectedItems.length) {
      toast.error("Chọn ít nhất một món trong giỏ hàng.");
      return;
    }
    if (
      !state.address.recipientName.trim() ||
      !/^[0-9+ ]{9,15}$/.test(state.address.phone) ||
      !state.address.address.trim()
    ) {
      toast.error(
        "Cập nhật người nhận, số điện thoại và địa chỉ trước khi đặt đơn demo.",
      );
      return;
    }
    if (
      selectedItems.some((item) => {
        const product = state.products.find(
          (product) => product.id === item.productId,
        );
        return (
          !product ||
          product.status !== "ACTIVE" ||
          product.listingType !== "SALE" ||
          product.sellerId === user.id
        );
      })
    ) {
      toast.error("Giỏ hàng có món không còn sẵn sàng bán.");
      return;
    }
    const order: Order = {
      id: `MB-DEMO-${state.sequence}`,
      userId: user.id,
      addressId: state.address.id,
      createdAt: new Date().toISOString(),
      status: "PROCESSING",
      paymentMethod,
      items: selectedItems.map((item) => ({
        ...item,
        unitPrice:
          state.products.find((product) => product.id === item.productId)
            ?.price ?? 0,
      })),
      totals,
      shipmentIds: [],
    };
    setState((current) => ({
      ...current,
      sequence: current.sequence + 1,
      orders: [...current.orders, order],
      accounts: {
        ...current.accounts,
        [user.id]: {
          ...account,
          cart: account.cart.filter(
            (item) => !account.selected.includes(item.productId),
          ),
          selected: [],
          voucher: false,
        },
      },
    }));
    toast.success("Đã tạo đơn hàng demo. Chưa thu tiền.");
    navigate(`/orders/${order.id}`);
    return order;
  }
  const value: DemoContextValue = {
    state,
    user,
    account,
    totals,
    requireSession,
    addCart,
    placeOrder,
    preference(key, value) {
      setState((current) => ({
        ...current,
        preferences: { ...current.preferences, [key]: value },
      }));
    },
    loginGoogle() {
      setState((current) => ({
        ...current,
        userId: seed.currentUserId,
        address:
          current.addresses.find(
            (address) => address.userId === seed.currentUserId,
          ) ?? seed.address,
      }));
      toast.info("Đã vào tài khoản Google demo. Không kết nối Google thật.");
      navigate("/");
    },
    login(email, name) {
      const normalized = email.trim().toLowerCase();
      const existing = state.users.find(
        (user) => user.email?.toLowerCase() === normalized,
      );
      if (name && existing) {
        toast.error("Email đã có trong dữ liệu demo. Hãy đăng nhập.");
        return;
      }
      if (!name && !existing) {
        toast.error(
          "Chưa có tài khoản demo với email này. Hãy đăng ký hoặc dùng Google demo.",
        );
        return;
      }
      const nextUser = existing ?? {
        id: `user-demo-${state.sequence}`,
        name: name?.trim() || normalized.split("@")[0],
        email: normalized,
        role: "USER" as const,
        joinedAt: new Date().toISOString(),
        avatar: seed.users.find((user) => user.id === seed.currentUserId)
          ?.avatar,
      };
      setState((current) => {
        const address = current.addresses.find(
          (address) => address.userId === nextUser.id,
        ) ?? {
          ...seed.address,
          id: `address-demo-${nextUser.id}`,
          userId: nextUser.id,
          recipientName: nextUser.name,
          phone: "",
          address: "",
          instructions: "",
        };
        return {
          ...current,
          userId: nextUser.id,
          users: existing ? current.users : [...current.users, nextUser],
          address,
          addresses: current.addresses.some((item) => item.id === address.id)
            ? current.addresses
            : [...current.addresses, address],
          sequence: existing ? current.sequence : current.sequence + 1,
          accounts: {
            ...current.accounts,
            [nextUser.id]: current.accounts[nextUser.id] ?? { ...emptyAccount },
          },
        };
      });
      toast.success("Đã vào phiên demo. Không phải xác thực tài khoản thật.");
      navigate("/");
    },
    logout() {
      setState((current) => ({ ...current, userId: null }));
      navigate("/login");
      toast.info("Đã thoát phiên demo.");
    },
    updateCart(productId, quantity) {
      if (quantity < 1 || quantity > 99 || !Number.isInteger(quantity)) return;
      editAccount((current) => ({
        ...current,
        cart: current.cart.map((item) =>
          item.productId === productId ? { ...item, quantity } : item,
        ),
      }));
    },
    removeCart(ids) {
      editAccount((current) => ({
        ...current,
        cart: current.cart.filter((item) => !ids.includes(item.productId)),
        selected: current.selected.filter((id) => !ids.includes(id)),
      }));
    },
    selectCart(ids) {
      editAccount((current) => ({
        ...current,
        selected: [
          ...new Set(
            ids.filter((id) =>
              current.cart.some((item) => item.productId === id),
            ),
          ),
        ],
      }));
    },
    favorite(productId, force) {
      if (!state.products.some((product) => product.id === productId)) return;
      editAccount((current) => ({
        ...current,
        favorites:
          (force ?? !current.favorites.includes(productId))
            ? [...new Set([...current.favorites, productId])]
            : current.favorites.filter((id) => id !== productId),
      }));
    },
    voucher(code) {
      const valid = code.trim().toUpperCase() === "MAMI50";
      if (valid) editAccount((current) => ({ ...current, voucher: true }));
      toast[valid ? "success" : "error"](
        valid ? "Đã áp dụng MAMI50 trong giỏ demo." : "Mã demo hợp lệ: MAMI50.",
      );
      return valid;
    },
    saveProduct(product: Product) {
      if (!requireSession() || product.sellerId !== user?.id) return;
      setState((current) => {
        const isExisting = current.products.some((item) => item.id === product.id);
        if (!isExisting) {
          const activeCount = current.products.filter(
            (p) => p.sellerId === user.id && !['SOLD', 'HIDDEN'].includes(p.status)
          ).length;
          if (activeCount >= 10) {
            toast.error("Bạn đã đạt giới hạn 10 tin đăng của gói Cơ bản. Vui lòng xóa bớt tin hoặc đánh dấu đã bán để tiếp tục.");
            return current;
          }
        }
        return {
          ...current,
          sequence: current.sequence + 1,
          products: isExisting
            ? current.products.map((item) =>
                item.id === product.id ? product : item,
              )
            : [...current.products, product],
        };
      });
    },
    updateUser(values) {
      if (!user) return;
      setState((current) => ({
        ...current,
        users: current.users.map((item) =>
          item.id === user.id ? { ...item, ...values } : item,
        ),
      }));
    },
    updateAddress(values) {
      if (!user) return;
      setState((current) => {
        const address = { ...current.address, ...values, userId: user.id };
        return {
          ...current,
          address,
          addresses: [
            ...current.addresses.filter((item) => item.id !== address.id),
            address,
          ],
        };
      });
    },
    openConversation(productId) {
      if (!requireSession() || !user) return;
      const product = state.products.find(
        (product) => product.id === productId,
      );
      if (!product) return;
      if (product.sellerId === user.id) {
        toast.info("Đây là tin đăng của bạn.");
        return;
      }
      const existing = state.conversations.find(
        (conversation) =>
          conversation.productId === productId &&
          conversation.participantIds.includes(user.id) &&
          conversation.participantIds.includes(product.sellerId),
      );
      const conversationId =
        existing?.id ?? `conversation-demo-${state.sequence}`;
      if (!existing)
        setState((current) => ({
          ...current,
          sequence: current.sequence + 1,
          conversations: [
            ...current.conversations,
            {
              id: conversationId,
              participantIds: [user.id, product.sellerId],
              productId,
              updatedAt: new Date().toISOString(),
              unreadCount: 0,
              messageIds: [],
            },
          ],
        }));
      navigate(`/messages?conversation=${conversationId}`);
    },
    sendMessage(conversationId, content, attachments, offeredPrice) {
      if (
        !requireSession() ||
        !user ||
        !state.conversations.some(
          (item) =>
            item.id === conversationId && item.participantIds.includes(user.id),
        )
      )
        return;
      if (state.blocked.includes(conversationId)) {
        toast.error("Cuộc trò chuyện này đang bị chặn.");
        return;
      }
      if (!content.trim() && !attachments?.length) return;
      setState((current) => {
        const message = {
          id: `message-demo-${current.sequence}`,
          conversationId,
          senderId: user.id,
          content: content.trim(),
          sentAt: new Date().toISOString(),
          attachments,
          offeredPrice,
        };
        return {
          ...current,
          sequence: current.sequence + 1,
          messages: [...current.messages, message],
          conversations: current.conversations.map((item) =>
            item.id === conversationId
              ? {
                  ...item,
                  updatedAt: message.sentAt,
                  messageIds: [...item.messageIds, message.id],
                }
              : item,
          ),
        };
      });
    },
    markRead(conversationId) {
      setState((current) => ({
        ...current,
        conversations: current.conversations.map((item) =>
          (!conversationId || item.id === conversationId) &&
          item.participantIds.includes(current.userId ?? "")
            ? { ...item, unreadCount: 0 }
            : item,
        ),
      }));
    },
    toggleMuted(conversationId) {
      setState((current) => ({
        ...current,
        muted: current.muted.includes(conversationId)
          ? current.muted.filter((id) => id !== conversationId)
          : [...current.muted, conversationId],
      }));
    },
    block(conversationId) {
      setState((current) => ({
        ...current,
        blocked: current.blocked.includes(conversationId)
          ? current.blocked.filter((id) => id !== conversationId)
          : [...current.blocked, conversationId],
      }));
    },
    inspect(orderId, accepted) {
      if (
        !requireSession() ||
        !state.orders.some(
          (order) => order.id === orderId && order.userId === user?.id,
        ) ||
        state.inspection[orderId]
      )
        return;
      setState((current) => ({
        ...current,
        inspection: {
          ...current.inspection,
          [orderId]: accepted ? "ACCEPTED" : "REJECTED",
        },
        orders: current.orders.map((order) =>
          order.id === orderId && accepted
            ? { ...order, status: "DELIVERED" }
            : order,
        ),
      }));
      toast.info(
        accepted
          ? "Đã xác nhận nhận hàng demo. Không giải ngân thật."
          : "Đã ghi nhận từ chối nhận trong demo. Không yêu cầu hoàn tiền thật.",
      );
    },
  };
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}
