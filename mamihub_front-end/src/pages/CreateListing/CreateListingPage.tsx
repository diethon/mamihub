import { FREE_EXCHANGE_ENABLED } from '../../lib/features';
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useDemo } from "../../context/DemoContext";
import { mockCategories } from "../../data/mock/categories";
import {
  listingSchema,
  type ListingInput,
  type ListingValues,
} from "./listingSchema";
import type { ProductStatus, ListingType } from "../../types";
import {
  mockListingFormData,
  mockListingPreviewData,
} from "../../data/mock/createListingViews";
import { Icon } from "../../components/common/Icon";
import { Button } from '../../components/ui/button';
import { PlusUpgradeDialog } from '../../components/subscription/PlusUpgradeDialog';
import { Sparkles } from 'lucide-react';
import { ListingForm } from "./sections/ListingForm";
import { ListingPreview } from "./sections/ListingPreview";
import { locations } from '../../api/locations.api';
import { marketplace } from '../../api/marketplace.api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listingMetadataInput } from './listingCategoryFields';
import { priceDigits, savingPercent } from './listingPrice';
import { formatRecommendedAgeRange } from './listingAge';
import { useListingAddress } from './useListingAddress';
export function CreateListingPage() {
  const [params] = useSearchParams();
  const { user } = useDemo();
  return <ListingEditor key={`${user?.id ?? 'guest'}:${params.get('edit') ?? `new-${params.get('listingType') ?? 'SALE'}`}`} />;
}
function ListingEditor() {
  const demo = useDemo();
  const categories = demo.categories ?? mockCategories;
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const editId = params.get("edit");
  const existing = demo.state.products.find(
    (product) => product.id === editId && product.sellerId === demo.user?.id,
  );
  const quotaQuery = useQuery({
    queryKey: ['listing-quota', demo.user?.id],
    queryFn: marketplace.listingQuota,
    enabled: Boolean(demo.user && demo.mode === 'api'),
  });
  const demoActiveListingsCount = demo.state.products.filter(
    (product) => product.sellerId === demo.user?.id && !['SOLD', 'HIDDEN'].includes(product.status),
  ).length;
  const quota = demo.mode === 'api'
    ? quotaQuery.data
    : {
        plan: 'BASIC' as const,
        limit: 10,
        used: demoActiveListingsCount,
        remaining: Math.max(0, 10 - demoActiveListingsCount),
        canCreate: demoActiveListingsCount < 10,
      };
  const isFullQuota = Boolean(!existing && quota && !quota.canCreate);
  const mutation = useMutation({ mutationFn: ({ values, status }: { values: ListingValues; status: 'DRAFT' | 'PENDING' }) => marketplace.saveListing({ ...listingMetadataInput(values, categories.find(category => category.id === values.categoryId)), name: values.name, description: values.description, addressLine: values.addressLine, categoryId: values.categoryId, condition: values.condition, listingType: values.listingType, price: values.price, originalPrice: values.originalPrice, stock: values.stock, ...(existing ? { expectedStock } : {}), provinceCode: values.provinceCode, wardCode: values.wardCode, location: [values.district, values.city].filter(Boolean).join(', '), allowCod: values.listingType === 'SALE' && values.allowCod, allowInspection: values.allowInspection, ageMin: values.ageMin, ageMax: values.ageMax, ...(!existing || images.join('\n') !== existing.images.join('\n') ? { uploadIds } : {}), status }, existing?.id) });
  const navigate = useNavigate();
  const initialListingType: ListingType = FREE_EXCHANGE_ENABLED && params.get('listingType') === 'FREE_EXCHANGE' ? 'FREE_EXCHANGE' : 'SALE';
  // Keep the inventory baseline tied to this form, not a later query refetch.
  const [expectedStock] = useState(existing?.stock);
  const base = existing ?? { ...mockListingFormData.product, listingType: initialListingType, id: '', slug: '', name: '', description: '', price: 0, originalPrice: 0, images: [], categoryId: categories[0]?.id ?? '', sellerId: demo.user?.id ?? '' };
  const [images, setImages] = useState(base.images);
  const [uploading, setUploading] = useState(false);
  const [uploadIds, setUploadIds] = useState(existing?.uploads?.map(image => image.id ?? '') ?? []);
  const [video, setVideo] = useState(base.video);
  const form = useForm<ListingInput, unknown, ListingValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      listingType: base.listingType,
      name: base.name,
      categoryId: base.categoryId,
      condition: base.condition,
      price: existing || initialListingType === 'FREE_EXCHANGE' ? String(base.price) : '',
      originalPrice: existing?.originalPrice ? String(existing.originalPrice) : '',
      stock: existing?.stock ?? 1,
      brand: existing?.brand ?? '', model: existing?.model ?? '',
      usageDuration: existing?.usageDuration ?? '',
      hasDefects: existing?.hasDefects ?? null,
      defectDescription: existing?.defectDescription ?? '',
      accessories: existing?.accessories ?? [], accessoriesOther: existing?.accessoriesOther ?? '',
      warrantyStatus: existing?.warrantyStatus ?? '', warrantyExpiresAt: existing?.warrantyExpiresAt ?? '',
      negotiable: existing?.negotiable ?? false,
      clothingSize: existing?.clothingSize ?? '', material: existing?.material ?? '',
      expiresAt: existing?.expiresAt ?? '', isSealed: existing?.isSealed == null ? '' : existing.isSealed ? 'YES' : 'NO', quantityLabel: existing?.quantityLabel ?? '',
      description: base.description ?? "",
      city: existing?.location ?? demo.user?.location ?? "Hà Nội",
      provinceCode: existing?.provinceCode ?? '',
      wardCode: existing?.wardCode ?? '',
      addressLine: existing?.addressLine ?? '',
      district: existing ? '' : "",
      allowInspection: base.allowInspection ?? true,
      allowCod: base.allowCod ?? true,
      ageMin: base.ageRangeMonths?.min ?? 3,
      ageMax: base.ageRangeMonths?.max ?? 6,
    },
  });
  const watched = useWatch({ control: form.control });
  useListingAddress(form, demo.user?.id, Boolean(editId), demo.state.addresses);
  const provinces = useQuery({ queryKey: ['provinces'], queryFn: locations.provinces, staleTime: 86400000 });
  const wards = useQuery({ queryKey: ['wards', watched.provinceCode], queryFn: () => locations.wards(watched.provinceCode ?? ''), enabled: Boolean(watched.provinceCode), staleTime: 86400000 });
  const previewLocation = watched.provinceCode ? [wards.data?.find(item => item.code === watched.wardCode)?.name, provinces.data?.find(item => item.code === watched.provinceCode)?.name].filter(Boolean).join(', ') : '';
  const labels = {
    NEW: "Mới 100%",
    LIKE_NEW: "Như mới",
    GOOD: "Còn tốt",
    USED: "Đã sử dụng",
  };
  const ageRange = { min: watched.ageMin ?? 3, max: watched.ageMax ?? 6 };
  const preview = {
    ...base,
    listingType: watched.listingType ?? base.listingType,
    ageRangeMonths: ageRange,
    video,
    conditionDescription: labels[watched.condition ?? base.condition],
    name: watched.name ?? base.name,
    price: Number.isFinite(Number(priceDigits(watched.price ?? ''))) ? Math.max(0, Number(priceDigits(watched.price ?? ''))) : 0,
    originalPrice: Number.isFinite(Number(priceDigits(watched.originalPrice ?? ''))) ? Math.max(0, Number(priceDigits(watched.originalPrice ?? ''))) : 0,
    stock: watched.listingType === 'FREE_EXCHANGE' ? 1 : watched.stock,
    description: watched.description,
    images,
    condition: watched.condition ?? base.condition,
    usageDuration: watched.usageDuration || null,
    hasDefects: watched.hasDefects ?? null,
    defectDescription: watched.hasDefects === true ? watched.defectDescription : null,
    location: [watched.district, watched.city].filter(Boolean).join(", "),
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    if (demo.mode === 'api') {
      if (uploading) return;
      if (images.length >= 8) { toast.error('Tối đa 8 ảnh cho mỗi tin.'); return; }
      setUploading(true);
      try {
        const result = await marketplace.upload([...files].slice(0, 8 - images.length));
        setImages(current => [...current, ...result.map(image => image.url)]);
        setUploadIds(current => [...current, ...result.map(image => image.id)]);
      } finally { setUploading(false); }
      return;
    }
    const accepted = [...files].filter(
      (file) => file.type.startsWith("image/") && file.size <= 2 * 1024 * 1024,
    );
    if (accepted.length !== files.length)
      toast.error("Chỉ nhận ảnh tối đa 2MB trong demo.");
    if (!accepted.length || uploading || images.length >= 8) return;
    setUploading(true);
    try {
      const urls = await Promise.all(
        accepted.slice(0, 8 - images.length).map(
          (file) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () =>
                typeof reader.result === "string"
                  ? resolve(reader.result)
                  : reject(new Error("Invalid image"));
              reader.onerror = () => reject(new Error("Image read failed"));
              reader.readAsDataURL(file);
            }),
        ),
      );
      setImages((current) => [...current, ...urls].slice(0, 8));
    } finally { setUploading(false); }
  };
  const save = async (values: ListingValues, status: ProductStatus) => {
    if (!demo.requireSession() || !demo.user) return;
    if (!images.length) {
      toast.error("Thêm ít nhất một ảnh sản phẩm.");
      return;
    }
    if (editId && !existing) {
      toast.error("Bạn chỉ được sửa tin đăng của mình.");
      return;
    }
    if (!categories.some((category) => category.id === values.categoryId)) {
      toast.error("Danh mục không hợp lệ.");
      return;
    }
    if (!existing && quota && !quota.canCreate) {
      toast.error(`Bạn đã đạt giới hạn ${quota.limit} tin đăng của gói ${quota.plan === 'PLUS' ? 'Plus' : 'Cơ bản'}. Vui lòng xóa bớt tin không còn nhu cầu hoặc đánh dấu đã bán để tiếp tục.`);
      return;
    }
    if (demo.mode === 'api') {
      if (status !== 'DRAFT' && status !== 'PENDING') return;
      if ((!existing || images.join('\n') !== existing.images.join('\n')) && (uploadIds.length !== images.length || uploadIds.some(id => !id))) { toast.error('Khi thay ảnh mẫu, hãy xóa ảnh cũ và tải ảnh mới để xác nhận quyền sở hữu.'); return; }
      try {
        await mutation.mutateAsync({ values, status });
        await Promise.all(['own-products', 'products', 'listing-quota'].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
        toast.success(status === 'DRAFT' ? 'Đã lưu bản nháp.' : 'Tin đang chờ quản trị viên duyệt.');
        navigate('/profile');
      } catch (error) { toast.error(error instanceof Error ? error.message : 'Không thể lưu tin đăng.'); }
      return;
    }
    const id = existing?.id ?? "product-demo-" + demo.state.sequence;
    demo.saveProduct({
      ...base,
      name: values.name,
      description: values.description,
      addressLine: values.addressLine,
      provinceCode: values.provinceCode,
      wardCode: values.wardCode,
      price: values.price,
      originalPrice: values.originalPrice,
      stock: values.stock,
      categoryId: values.categoryId,
      condition: values.condition,
      allowCod: values.allowCod,
      allowInspection: values.allowInspection,
      ageRangeMonths: { min: values.ageMin, max: values.ageMax },
      video,
      id,
      slug: existing?.slug ?? id,
      sellerId: demo.user.id,
      images,
      imageAlt: values.name,
      ...listingMetadataInput(values, categories.find(category => category.id === values.categoryId)),
      listingType: values.listingType,
      status,
      conditionDescription: labels[values.condition],
      location: [values.district, values.city].filter(Boolean).join(", "),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    });
    toast.success(
      status === "DRAFT"
        ? "Đã lưu bản nháp demo."
        : "Tin demo đang chờ duyệt, chưa xuất hiện công khai.",
    );
    navigate("/profile");
  };
  if (editId && (!existing || ['SOLD', 'RESERVED'].includes(existing.status))) return <main className="pt-36 px-margin pb-16 space-y-4"><h1 className="text-2xl font-semibold">Không thể sửa tin đăng này</h1><p>Chỉ có thể sửa tin của bạn khi chưa được giữ cho đơn hàng, chưa bán hoặc hoàn tất trao tặng.</p><Link className="text-primary underline" to="/profile">Về tin đăng của tôi</Link></main>;
  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="max-w-[1320px] w-full mx-auto px-4 md:px-6 py-6 md:py-8">
          <div className="mb-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-sm bg-surface-container-low p-5 md:p-6 rounded-3xl border border-secondary-container">
            <div className="flex items-center gap-space-sm">
              <span className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-primary">
                <Icon name="storefront" className="text-[22px]" />
              </span>
              <div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-on-surface">
                  {existing ? 'Chỉnh sửa tin đăng' : 'Tạo tin đăng mới'}
                </h1>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {
                    "Chia sẻ đồ dùng tốt cho các mẹ & bé với mức giá tiết kiệm, an tâm"
                  }
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {quota && (
                <div
                  className={`flex items-center gap-2 font-label-md text-label-md px-space-md py-1.5 rounded-full shadow-xs border ${
                    quota.remaining === 0
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : quota.plan === 'PLUS'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-surface-container-lowest text-primary border-secondary-container/40'
                  }`}
                >
                  <Icon name={quota.remaining === 0 ? "info" : "inventory_2"} className="text-[18px]" />
                  <span>
                    Gói {quota.plan === 'PLUS' ? 'Plus' : 'Cơ bản'}: {quota.used}/{quota.limit} tin
                    {quota.remaining > 0 ? ` (còn ${quota.remaining})` : ' (đã đạt tối đa)'}
                  </span>
                </div>
              )}
              {quota?.plan === 'BASIC' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setUpgradeOpen(true)}
                  className="rounded-full h-8 px-3 text-xs bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 font-medium flex items-center gap-1"
                >
                  <Sparkles className="size-3.5 text-amber-600" />
                  <span>Lên Plus (20 tin) - 49k</span>
                </Button>
              )}
              <div className="flex items-center gap-2 text-primary font-label-md text-label-md bg-surface-container-lowest px-space-md py-1.5 rounded-full shadow-xs">
                <Icon name="verified_user" className="text-[18px]" />
                <span>{"Tin đăng được admin xét duyệt"}</span>
              </div>
            </div>
          </div>
          {quota?.isGracePeriod && (
            <div
              role="alert"
              className="mb-space-lg rounded-3xl border border-amber-400 bg-amber-100/90 p-5 md:p-6 text-amber-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-2xl bg-amber-200 text-amber-900 shrink-0">
                  <Icon name="info" className="text-[26px]" />
                </span>
                <div>
                  <h3 className="font-semibold text-lg text-amber-950">
                    Gói Plus của bạn đã hết hạn - Đang trong 3 ngày ân hạn (còn {quota.graceDaysRemaining} ngày)
                  </h3>
                  <p className="text-sm text-amber-900 mt-1">
                    Vui lòng quét QR gia hạn 49k để tiếp tục giữ 20 tin đăng hoạt động. Sau thời gian này, gói Plus sẽ bị hủy và 10 tin đăng mới nhất sẽ tạm khóa.
                  </p>
                </div>
              </div>
              <Button onClick={() => setUpgradeOpen(true)} className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium">
                Gia hạn Gói Plus ngay
              </Button>
            </div>
          )}
          {isFullQuota && (
            <div
              role="alert"
              className="mb-space-lg rounded-3xl border border-amber-300 bg-amber-50 p-5 md:p-6 text-amber-950 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="p-2.5 rounded-2xl bg-amber-200/80 text-amber-800 shrink-0">
                  <Icon name="info" className="text-[26px]" />
                </span>
                <div>
                  <h3 className="font-semibold text-lg text-amber-950">
                    Bạn đã đạt giới hạn 10 tin đăng của Gói Cơ bản (10/10)
                  </h3>
                  <p className="text-sm text-amber-800 mt-1">
                    Để đăng thêm tin, bạn có thể xóa bớt tin cũ, đánh dấu đã bán trong trang cá nhân hoặc nâng cấp lên Gói Plus để có ngay 20 tin đăng.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <Button
                  onClick={() => setUpgradeOpen(true)}
                  className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium flex items-center gap-1.5"
                >
                  <Sparkles className="size-4" />
                  <span>Nâng cấp Gói Plus (20 tin)</span>
                </Button>
                <Button asChild variant="outline" className="rounded-xl border-amber-400 bg-white hover:bg-amber-100 text-amber-900 font-medium">
                  <Link to="/profile">Về tin đăng của tôi</Link>
                </Button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
            <ListingForm
              key={editId ?? "new"}
              data={{ ...mockListingFormData, product: preview, maximumPhotoSize: demo.mode === 'api' ? 5 : 2, remainingPhotosLabel: 8 - images.length }}
              form={form}
              categories={categories}
              onSave={save}
              disabled={isFullQuota}
              pending={uploading || mutation.isPending}
              uploading={uploading}
              onUpload={(files) => {
                void upload(files).catch((error: unknown) =>
                  toast.error(error instanceof Error ? error.message : 'Không tải được ảnh.'),
                );
              }}
              onVideo={(files) => {
                if (demo.mode === 'api') { toast.info('MVP hiện hỗ trợ ảnh JPEG, PNG và WebP.'); return; }
                const file = files?.[0];
                if (!file) return;
                if (
                  !file.type.startsWith("video/") ||
                  file.size > 5 * 1024 * 1024
                ) {
                  toast.error("Chọn video tối đa 5MB.");
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === "string")
                    setVideo(reader.result);
                };
                reader.onerror = () => toast.error("Không đọc được video.");
                reader.readAsDataURL(file);
              }}
              onRemovePhoto={index => { setImages(current => current.filter((_, itemIndex) => itemIndex !== index)); setUploadIds(current => current.filter((_, itemIndex) => itemIndex !== index)); }}
            />
            <ListingPreview
              data={{
                ...mockListingPreviewData,
                sellerName: demo.user?.name ?? '',
                sellerAvatar: demo.user?.avatar ?? '',
                sellerAvatarAlt: demo.user?.name ?? '',
                imageAlt: preview.name || 'Ảnh sản phẩm',
                product: preview,
                descriptionExcerpt: preview.description ?? "",
                location: previewLocation,
                conditionLabel: preview.conditionDescription,
                sizeLabel: formatRecommendedAgeRange(ageRange.min, ageRange.max),
                discountLabel: preview.listingType === 'SALE' && savingPercent(preview.price, preview.originalPrice) !== null
                  ? `Ti\u1ebft ki\u1ec7m ${savingPercent(preview.price, preview.originalPrice)}%` : '',
              }}
            />
          </div>
        </div>
      </div>
      <PlusUpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </main>
  );
}
