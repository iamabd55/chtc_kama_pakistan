"use client";
import { revalidateSitePages } from "@/lib/revalidate-site";
import Image from 'next/image';
import { useEffect, useState, useRef } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { adminDb } from "@/lib/supabase/adminClient";
import { Plus, Search, Pencil, Trash2, Eye, ArrowUpDown, Upload, ImagePlus, X, MoreVertical, SlidersHorizontal, ExternalLink } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Sheet,
    SheetContent,
    SheetTitle,
} from "@/components/ui/sheet";
import StatusBadge from "@/components/admin/StatusBadge";
import type { Product, Category } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";
import { deleteProductStorage } from "@/lib/supabase/storage-cleanup";
import {
    sanitizeDashes,
    sanitizeNullableDashes,
    sanitizeSpecsRecord,
    sanitizeStringArray,
} from "@/lib/sanitizeDashes";
import {
    SpecRow,
    nextRowId,
    normalizeFeatureRows,
    serializeSpecRowsToRecord,
    specsRecordToRows,
} from "@/lib/productFormHelpers";
import ProductSpecsFeaturesFields from "@/components/admin/ProductSpecsFeaturesFields";
import Link from "next/link";

const brands = ["kama", "kinwin", "joylong", "chtc"] as const;

const PAGE_SIZE = 10;

const categoryBadgeStyles: Record<string, string> = {
    "ev truck": "bg-blue-500/15 text-blue-400/80 border-blue-400/20",
    bus: "bg-green-500/15 text-green-400/80 border-green-400/20",
    truck: "bg-amber-500/15 text-amber-400/80 border-amber-400/20",
};

const brandBadgeStyles: Record<string, string> = {
    kama: "bg-blue-500/15 text-blue-400/80 border-blue-400/20",
    kinwin: "bg-teal-500/15 text-teal-400/80 border-teal-400/20",
    joylong: "bg-purple-500/15 text-purple-400/80 border-purple-400/20",
    chtc: "bg-muted text-muted-foreground border-border",
};

type SortKey = "name" | "slug" | "brand" | "category" | "status";

const serializeImages = (images?: string[]) => (images ?? []).join("\n");

const parseImages = (value: string): string[] =>
    value
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);

const serializeList = (items?: string[]) => (items ?? []).join("\n");

const parseList = (value: string): string[] =>
    value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

const serializeSpecs = (specs?: Record<string, string | number>) =>
    Object.entries(specs ?? {})
        .map(([key, val]) => `${key}: ${val}`)
        .join("\n");

const parseSpecs = (value: string): Record<string, string> => {
    const pairs = value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
            const idx = line.indexOf(":");
            if (idx === -1) return null;
            const key = line.slice(0, idx).trim().replace(/\s+/g, "_").toLowerCase();
            const val = line.slice(idx + 1).trim();
            if (!key || !val) return null;
            return [key, val] as const;
        })
        .filter((entry): entry is readonly [string, string] => entry !== null);

    return Object.fromEntries(pairs);
};

const toSlug = (value: string): string =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");

const newDraft = (): Partial<Product> => ({ brand: "kama", is_active: true, is_featured: false, images: [], features: [], specs: {} });

const AdminProducts = () => {
    const [createOnArrival] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("create") === "1");
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("search") ?? "");
    const [dialogOpen, setDialogOpen] = useState(createOnArrival);
    const [editingProduct, setEditingProduct] =
        useState<Partial<Product> | null>(() => createOnArrival ? newDraft() : null);
    const [featureRows, setFeatureRows] = useState<string[]>([""]);
    const [specRows, setSpecRows] = useState<SpecRow[]>([{ id: "init-spec", label: "", value: "" }]);
    const [isDirty, setIsDirty] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [filterBrand, setFilterBrand] = useState<string>("all");
    const [filterCategory, setFilterCategory] = useState<string>("all");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectionMode, setSelectionMode] = useState(false);
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);
    const [draftBrand, setDraftBrand] = useState("all");
    const [draftCategory, setDraftCategory] = useState("all");
    const [draftStatus, setDraftStatus] = useState("all");
    const [actionProduct, setActionProduct] = useState<Product | null>(null);
    const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<Product | null>(null);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [sortBy, setSortBy] = useState<SortKey>("name");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
    const [currentPage, setCurrentPage] = useState(1);

    // ── Upload state ──
    const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
    const [extraFiles, setExtraFiles] = useState<File[]>([]);
    const [extraPreviews, setExtraPreviews] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const thumbnailInputRef = useRef<HTMLInputElement>(null);
    const extraInputRef = useRef<HTMLInputElement>(null);

    const uploadFile = async (file: File, slug: string): Promise<string> => {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `products/${slug}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await adminDb.storage.from("images").upload(path, file, { upsert: true, contentType: file.type });
        if (error) throw new Error(error.message);
        return path;
    };

    const warnSize = (file: File) => {
        if (file.size > 400 * 1024)
            toast({ title: "Large file", description: `${file.name}: ${(file.size / 1024).toFixed(0)} KB - aim for under 300 KB for best performance.`, variant: "destructive" });
    };

    const fetchData = async () => {
        setLoading(true);
        const [p, c] = await Promise.all([
            adminDb
                .from("products")
                .select("*")
                .order("created_at", { ascending: false }),
            adminDb.from("categories").select("*").order("display_order"),
        ]);
        setProducts((p.data as Product[]) || []);
        setCategories((c.data as Category[]) || []);
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, filterBrand, filterCategory, filterStatus]);

    const getCategoryName = (id: string) =>
        categories.find((c) => c.id === id)?.name || "-";

    const getCategorySlug = (id: string) =>
        categories.find((c) => c.id === id)?.slug || "";

    const availableCategoryNames = Array.from(
        new Set(categories.map((c) => c.name).filter(Boolean))
    );

    const filtered = products
        .filter((p) => {
            const normalizedSearch = search.trim().toLowerCase();
            const matchesSearch =
                !normalizedSearch ||
                p.name.toLowerCase().includes(normalizedSearch) ||
                p.slug.toLowerCase().includes(normalizedSearch);

            const matchesBrand = filterBrand === "all" || p.brand === filterBrand;
            const categoryName = getCategoryName(p.category_id);
            const matchesCategory =
                filterCategory === "all" || categoryName === filterCategory;
            const matchesStatus =
                filterStatus === "all" ||
                (filterStatus === "active" ? p.is_active : !p.is_active);

            return matchesSearch && matchesBrand && matchesCategory && matchesStatus;
        })
        .sort((a, b) => {
            const direction = sortDirection === "asc" ? 1 : -1;

            const statusA = a.is_active ? "active" : "inactive";
            const statusB = b.is_active ? "active" : "inactive";
            const categoryA = getCategoryName(a.category_id).toLowerCase();
            const categoryB = getCategoryName(b.category_id).toLowerCase();

            const valueA =
                sortBy === "name"
                    ? a.name.toLowerCase()
                    : sortBy === "slug"
                      ? a.slug.toLowerCase()
                      : sortBy === "brand"
                        ? a.brand.toLowerCase()
                        : sortBy === "category"
                          ? categoryA
                          : statusA;

            const valueB =
                sortBy === "name"
                    ? b.name.toLowerCase()
                    : sortBy === "slug"
                      ? b.slug.toLowerCase()
                      : sortBy === "brand"
                        ? b.brand.toLowerCase()
                        : sortBy === "category"
                          ? categoryB
                          : statusB;

            if (valueA < valueB) return -1 * direction;
            if (valueA > valueB) return 1 * direction;
            return 0;
        });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * PAGE_SIZE;
    const paginated = filtered.slice(startIndex, startIndex + PAGE_SIZE);

    const resetUpload = () => { setThumbnailFile(null); setThumbnailPreview(""); setExtraFiles([]); setExtraPreviews([]); };

    const openNew = () => {
        setEditingProduct(newDraft());
        setFeatureRows([""]);
        setSpecRows([{ id: nextRowId("spec"), label: "", value: "" }]);
        setIsDirty(false);
        setSaveError(null);
        resetUpload();
        setDialogOpen(true);
    };

    useEffect(() => {
        const url = new URL(window.location.href);
        if (url.searchParams.get("create") === "1") {
            url.searchParams.delete("create");
            window.history.replaceState(window.history.state, "", url);
        }
    }, []);

    useEffect(() => {
        if (!dialogOpen || !isDirty) return;
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [dialogOpen, isDirty]);

    const handleCloseDialog = (open: boolean) => {
        if (!open && isDirty) {
            if (!window.confirm("You have unsaved changes. Discard them?")) return;
        }
        setDialogOpen(open);
        if (!open) setIsDirty(false);
    };

    const openEdit = (p: Product) => {
        setEditingProduct({ ...p });
        const loadedFeatures = Array.isArray(p.features) && p.features.length > 0 ? [...p.features] : [""];
        const loadedSpecs = specsRecordToRows(p.specs);
        setFeatureRows(loadedFeatures);
        setSpecRows(loadedSpecs.length > 0 ? loadedSpecs : [{ id: nextRowId("spec"), label: "", value: "" }]);
        setIsDirty(false);
        setSaveError(null);
        resetUpload();
        setDialogOpen(true);
    };

    const handleSave = async () => {
        setSaveError(null);
        const { specs: serializedSpecs, hasError: specHasError, validatedRows } = serializeSpecRowsToRecord(specRows);
        if (specHasError) {
            setSpecRows(validatedRows);
            setSaveError("Please add a label for every specification that has a value.");
            return;
        }

        const hasThumb = !!editingProduct?.thumbnail || !!thumbnailFile;
        if (!editingProduct?.name || !editingProduct?.category_id || !hasThumb) {
            setSaveError("Name, category, and thumbnail are required.");
            toast({ title: "Missing fields", description: "Name, category, and thumbnail are required.", variant: "destructive" });
            return;
        }
        setSaving(true); setUploading(true);
        const slug = toSlug(editingProduct.name);
        let thumbnailPath = editingProduct.thumbnail || "";
        let imagePaths = [...(editingProduct.images || [])];
        try {
            if (thumbnailFile) thumbnailPath = await uploadFile(thumbnailFile, slug);
            if (extraFiles.length > 0) {
                const up = await Promise.all(extraFiles.map((f) => uploadFile(f, slug)));
                imagePaths = [...imagePaths, ...up];
            }
        } catch (err) {
            setSaveError(String(err));
            toast({ title: "Upload failed", description: String(err), variant: "destructive" });
            setSaving(false); setUploading(false); return;
        }
        setUploading(false);
        const catName = categories.find((c) => c.id === editingProduct.category_id)?.name ?? "";
        const cleanName = sanitizeDashes(editingProduct.name);
        const cleanDesc = sanitizeNullableDashes(editingProduct.short_description);
        const autoMeta = `${cleanName} - ${sanitizeDashes(catName)} | Al Nasir Motors Pakistan`;
        const cleanFeatures = normalizeFeatureRows(featureRows);
        const payload = {
            name: cleanName,
            slug: editingProduct.id ? (editingProduct.slug || slug) : slug,
            brand: editingProduct.brand || "kama",
            category_id: editingProduct.category_id,
            short_description: cleanDesc || null,
            model_year: editingProduct.model_year || null,
            thumbnail: thumbnailPath,
            images: imagePaths,
            specs: sanitizeSpecsRecord(serializedSpecs),
            features: sanitizeStringArray(cleanFeatures),
            brochure_url: editingProduct.brochure_url || null,
            price_range: null,
            is_featured: editingProduct.is_featured ?? false,
            is_active: editingProduct.is_active ?? true,
            meta_title: autoMeta,
            meta_desc: cleanDesc || autoMeta,
        };
        const previousSlug = editingProduct.id
            ? products.find((p) => p.id === editingProduct.id)?.slug
            : undefined;

        let saveFailed = false;
        if (editingProduct.id) {
            const { error } = await adminDb.from("products").update(payload).eq("id", editingProduct.id);
            if (error) {
                saveFailed = true;
                setSaveError(error.message);
                toast({ title: "Error", description: error.message, variant: "destructive" });
            } else {
                await revalidateSitePages();
                if (previousSlug && previousSlug !== payload.slug) {
                    const storageError = await deleteProductStorage(adminDb, { slug: previousSlug });
                    if (storageError) {
                        toast({
                            title: "Product updated",
                            description: `Slug changed, but old storage folder may remain: ${storageError}`,
                            variant: "destructive",
                        });
                    } else {
                        toast({ title: "Product updated" });
                    }
                } else {
                    toast({ title: "Product updated" });
                }
                resetUpload();
            }
        } else {
            const { error } = await adminDb.from("products").insert(payload);
            if (error) {
                saveFailed = true;
                setSaveError(error.message);
                toast({ title: "Error", description: error.message, variant: "destructive" });
            } else {
                await revalidateSitePages();
                toast({ title: "Product created" });
                resetUpload();
            }
        }
        setSaving(false);
        if (!saveFailed) {
            setIsDirty(false);
            setDialogOpen(false);
            fetchData();
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this product?")) return;

        const product = products.find((p) => p.id === id);
        if (!product) return;

        const storageError = await deleteProductStorage(adminDb, {
            slug: product.slug,
            thumbnail: product.thumbnail,
            images: product.images,
        });
        if (storageError) {
            toast({
                title: "Storage cleanup failed",
                description: storageError,
                variant: "destructive",
            });
            return;
        }

        const { error } = await adminDb.from("products").delete().eq("id", id);
        if (error)
            toast({ title: "Error", description: error.message, variant: "destructive" });
        else {
            await revalidateSitePages();
            toast({ title: "Product deleted" });
            fetchData();
        }
    };

    const handleSort = (key: SortKey) => {
        if (sortBy === key) {
            setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
            return;
        }
        setSortBy(key);
        setSortDirection("asc");
    };

    const selectedInPage = paginated
        .map((product) => product.id)
        .filter((id) => selectedIds.includes(id));

    const allVisibleSelected =
        paginated.length > 0 && selectedInPage.length === paginated.length;

    const toggleSelectAllVisible = (checked: boolean) => {
        if (checked) {
            const merged = Array.from(new Set([...selectedIds, ...paginated.map((p) => p.id)]));
            setSelectedIds(merged);
            return;
        }
        setSelectedIds((prev) => prev.filter((id) => !paginated.some((p) => p.id === id)));
    };

    const toggleSelectOne = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedIds((prev) => Array.from(new Set([...prev, id])));
            return;
        }
        setSelectedIds((prev) => prev.filter((value) => value !== id));
    };

    const toggleStatus = async (product: Product, checked: boolean) => {
        const { error } = await adminDb
            .from("products")
            .update({ is_active: checked, updated_at: new Date().toISOString() })
            .eq("id", product.id);

        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
            return;
        }

        await revalidateSitePages();
        setProducts((prev) =>
            prev.map((item) =>
                item.id === product.id ? { ...item, is_active: checked } : item
            )
        );
    };

    const bulkDelete = async () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`Delete ${selectedIds.length} selected product(s)?`)) return;

        const toDelete = products.filter((p) => selectedIds.includes(p.id));
        for (const product of toDelete) {
            const storageError = await deleteProductStorage(adminDb, {
                slug: product.slug,
                thumbnail: product.thumbnail,
                images: product.images,
            });
            if (storageError) {
                toast({
                    title: "Storage cleanup failed",
                    description: `${product.name}: ${storageError}`,
                    variant: "destructive",
                });
                return;
            }
        }

        const { error } = await adminDb.from("products").delete().in("id", selectedIds);
        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
            return;
        }

        await revalidateSitePages();
        toast({ title: "Selected products deleted" });
        setSelectedIds([]);
        fetchData();
    };

    const bulkStatusUpdate = async (nextStatus: boolean) => {
        if (selectedIds.length === 0) return;

        const { error } = await adminDb
            .from("products")
            .update({ is_active: nextStatus, updated_at: new Date().toISOString() })
            .in("id", selectedIds);

        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
            return;
        }

        await revalidateSitePages();
        toast({ title: `Selected products marked as ${nextStatus ? "active" : "inactive"}` });
        setSelectedIds([]);
        fetchData();
    };

    const activeFilterCount =
        (filterBrand !== "all" ? 1 : 0) +
        (filterCategory !== "all" ? 1 : 0) +
        (filterStatus !== "all" ? 1 : 0);

    const openFilterSheet = () => {
        setDraftBrand(filterBrand);
        setDraftCategory(filterCategory);
        setDraftStatus(filterStatus);
        setFilterSheetOpen(true);
    };

    const applyFilterSheet = () => {
        setFilterBrand(draftBrand);
        setFilterCategory(draftCategory);
        setFilterStatus(draftStatus);
        setFilterSheetOpen(false);
    };

    const resetFilters = () => {
        setDraftBrand("all");
        setDraftCategory("all");
        setDraftStatus("all");
        setFilterBrand("all");
        setFilterCategory("all");
        setFilterStatus("all");
        setFilterSheetOpen(false);
    };

    const executeDeleteProduct = async (product: Product) => {
        const storageError = await deleteProductStorage(adminDb, {
            slug: product.slug,
            thumbnail: product.thumbnail,
            images: product.images,
        });
        if (storageError) {
            toast({
                title: "Storage cleanup failed",
                description: `Could not delete product media: ${storageError}`,
                variant: "destructive",
            });
            return;
        }
        const { error } = await adminDb.from("products").delete().eq("id", product.id);
        if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
        else {
            await revalidateSitePages();
            toast({ title: "Deleted" });
            fetchData();
        }
    };

    return (
        <AdminLayout
            title={
                <div className="flex items-center gap-3">
                    <span>Products</span>
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-sm font-medium text-muted-foreground">
                        {products.length}
                    </span>
                </div>
            }
            actions={
                <Button onClick={openNew} className="font-semibold bg-primary hover:bg-[hsl(var(--primary-hover))] min-h-[44px] sm:min-h-[38px]">
                    <Plus className="w-4 h-4 mr-2" /> Add Product
                </Button>
            }
            hideHeaderMeta
            minimalChrome
            useContentCard={false}
            hideFab
        >
            <div className="space-y-4 pb-24 lg:pb-8">
                {/* Search + Filters Bar */}
                <div className="rounded-xl border border-border bg-card p-3 sm:px-4 sm:py-3 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                        <div className="relative w-full lg:w-[340px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search products"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10 h-11 lg:h-9 w-full"
                            />
                        </div>

                        {/* Mobile/tablet controls: Filters button + Select toggle + count */}
                        <div className="flex items-center justify-between gap-2 lg:hidden">
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={openFilterSheet}
                                    className="min-h-[44px] gap-2"
                                >
                                    <SlidersHorizontal className="w-4 h-4" />
                                    Filters
                                    {activeFilterCount > 0 && (
                                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        if (selectionMode) {
                                            setSelectionMode(false);
                                            setSelectedIds([]);
                                        } else {
                                            setSelectionMode(true);
                                        }
                                    }}
                                    className="min-h-[44px] text-primary"
                                >
                                    {selectionMode ? "Cancel" : "Select"}
                                </Button>
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {totalItems === 0 ? "0" : `${startIndex + 1} to ${Math.min(startIndex + PAGE_SIZE, totalItems)}`} of {totalItems}
                            </span>
                        </div>

                        {/* Desktop filters */}
                        <div className="hidden lg:flex flex-wrap items-center gap-2">
                            <span className="text-sm text-muted-foreground mr-2 tabular-nums">
                                {totalItems === 0 ? "0" : `${startIndex + 1} to ${Math.min(startIndex + PAGE_SIZE, totalItems)}`} of {totalItems} products
                            </span>
                            <select
                                aria-label="Filter by brand"
                                className="h-9 rounded-md border border-border bg-muted px-3 text-sm text-foreground"
                                value={filterBrand}
                                onChange={(e) => setFilterBrand(e.target.value)}
                            >
                                <option value="all">All Brands</option>
                                {brands.map((brand) => (
                                    <option key={brand} value={brand}>
                                        {brand.toUpperCase()}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Filter by category"
                                className="h-9 rounded-md border border-border bg-muted px-3 text-sm text-foreground"
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                            >
                                <option value="all">All Categories</option>
                                {availableCategoryNames.map((name) => (
                                    <option key={name} value={name}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Filter by status"
                                className="h-9 rounded-md border border-border bg-muted px-3 text-sm text-foreground"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    {/* Active filter chips (mobile/tablet) */}
                    {activeFilterCount > 0 && (
                        <div className="flex flex-wrap items-center gap-2 lg:hidden">
                            {filterBrand !== "all" && (
                                <button
                                    type="button"
                                    onClick={() => setFilterBrand("all")}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-medium"
                                >
                                    Brand: {filterBrand.toUpperCase()}
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {filterCategory !== "all" && (
                                <button
                                    type="button"
                                    onClick={() => setFilterCategory("all")}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-medium"
                                >
                                    {filterCategory}
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {filterStatus !== "all" && (
                                <button
                                    type="button"
                                    onClick={() => setFilterStatus("all")}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-accent text-accent-foreground px-3 py-1 text-xs font-medium capitalize"
                                >
                                    {filterStatus}
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Desktop bulk action bar */}
                {selectedIds.length > 0 && (
                    <div className="hidden lg:flex rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 flex-wrap items-center justify-between gap-3">
                        <p className="text-sm font-medium text-primary">
                            {selectedIds.length} product(s) selected
                        </p>
                        <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => bulkStatusUpdate(true)}>
                                Change status: Active
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => bulkStatusUpdate(false)}>
                                Change status: Inactive
                            </Button>
                            <Button size="sm" variant="destructive" onClick={bulkDelete}>
                                Delete selected
                            </Button>
                        </div>
                    </div>
                )}

                {/* Mobile/Tablet Compact Product Card List (< 1024px) */}
                <div className="lg:hidden space-y-2">
                    {loading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="h-[88px] rounded-xl admin-skeleton" />
                        ))
                    ) : paginated.length === 0 ? (
                        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
                            <p className="font-display text-lg font-bold text-foreground">No products found</p>
                            <p className="text-sm text-muted-foreground">Try clearing your filters or add a new vehicle.</p>
                            {activeFilterCount > 0 ? (
                                <Button variant="outline" onClick={resetFilters}>Reset filters</Button>
                            ) : (
                                <Button variant="outline" onClick={openNew}>Add Product</Button>
                            )}
                        </div>
                    ) : (
                        paginated.map((row) => {
                            const categoryName = getCategoryName(row.category_id);
                            const isSelected = selectedIds.includes(row.id);

                            return (
                                <div
                                    key={row.id}
                                    onClick={() => {
                                        if (selectionMode) {
                                            toggleSelectOne(row.id, !isSelected);
                                        } else {
                                            openEdit(row);
                                        }
                                    }}
                                    onPointerDown={() => {
                                        if (selectionMode) return;
                                        longPressTimerRef.current = setTimeout(() => {
                                            setSelectionMode(true);
                                            toggleSelectOne(row.id, true);
                                        }, 500);
                                    }}
                                    onPointerUp={() => {
                                        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                                    }}
                                    onPointerCancel={() => {
                                        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                                    }}
                                    className={`flex items-center gap-3 rounded-xl border bg-card p-3 min-h-[88px] transition-colors cursor-pointer ${
                                        isSelected ? "border-primary bg-accent/40" : "border-border hover:bg-muted/50"
                                    }`}
                                >
                                    {selectionMode && (
                                        <div
                                            className="flex-shrink-0"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Checkbox
                                                className="h-5 w-5"
                                                aria-label={`Select ${row.name}`}
                                                checked={isSelected}
                                                onCheckedChange={(checked) =>
                                                    toggleSelectOne(row.id, Boolean(checked))
                                                }
                                            />
                                        </div>
                                    )}
                                    <Image
                                        src={getStorageUrl(row.thumbnail)}
                                        alt={row.name}
                                        width={64}
                                        height={64}
                                        className="w-16 h-16 rounded-lg object-cover bg-muted border border-border flex-shrink-0"
                                        loading="lazy"
                                    />
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <p className="text-[15px] font-medium text-foreground truncate">
                                            {row.name}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium uppercase text-muted-foreground">
                                                {row.brand}
                                            </span>
                                            <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground truncate max-w-[120px]">
                                                {categoryName}
                                            </span>
                                            <StatusBadge status={row.is_active ? "active" : "draft"} />
                                        </div>
                                    </div>
                                    {!selectionMode && (
                                        <button
                                            type="button"
                                            aria-label={`Actions for ${row.name}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActionProduct(row);
                                            }}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground flex-shrink-0"
                                        >
                                            <MoreVertical className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Mobile/Tablet Pagination */}
                <div className="lg:hidden flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {totalItems === 0 ? "0" : `${startIndex + 1} to ${Math.min(startIndex + PAGE_SIZE, totalItems)}`} of {totalItems}
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            className="min-h-[44px] px-4"
                            disabled={safePage <= 1}
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        >
                            Previous
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="min-h-[44px] px-4"
                            disabled={safePage >= totalPages}
                            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                        >
                            Next
                        </Button>
                    </div>
                </div>

                {/* Desktop Table (1024px and up) */}
                <div className="hidden lg:block rounded-xl border border-border bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px]">
                            <thead className="bg-background border-b border-border h-12">
                                <tr>
                                    <th className="px-4 py-3 text-left">
                                        <Checkbox
                                            aria-label="Select all visible products" checked={allVisibleSelected}
                                            onCheckedChange={(checked) =>
                                                toggleSelectAllVisible(Boolean(checked))
                                            }
                                        />
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Image</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">
                                        <button
                                            className="inline-flex items-center gap-1"
                                            onClick={() => handleSort("name")}
                                        >
                                            Product Name
                                            <ArrowUpDown className={`w-3.5 h-3.5 ${sortBy === "name" ? "text-primary" : ""}`} />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">
                                        <button
                                            className="inline-flex items-center gap-1"
                                            onClick={() => handleSort("slug")}
                                        >
                                            Slug
                                            <ArrowUpDown className={`w-3.5 h-3.5 ${sortBy === "slug" ? "text-primary" : ""}`} />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">
                                        <button
                                            className="inline-flex items-center gap-1"
                                            onClick={() => handleSort("brand")}
                                        >
                                            Brand
                                            <ArrowUpDown className={`w-3.5 h-3.5 ${sortBy === "brand" ? "text-primary" : ""}`} />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">
                                        <button
                                            className="inline-flex items-center gap-1"
                                            onClick={() => handleSort("category")}
                                        >
                                            Category
                                            <ArrowUpDown className={`w-3.5 h-3.5 ${sortBy === "category" ? "text-primary" : ""}`} />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">
                                        <button
                                            className="inline-flex items-center gap-1"
                                            onClick={() => handleSort("status")}
                                        >
                                            Status
                                            <ArrowUpDown className={`w-3.5 h-3.5 ${sortBy === "status" ? "text-primary" : ""}`} />
                                        </button>
                                    </th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="h-16">
                                            <td colSpan={8} className="px-4 py-3">
                                                <div className="h-10 w-full rounded admin-skeleton" />
                                            </td>
                                        </tr>
                                    ))
                                ) : paginated.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                                            No products found
                                        </td>
                                    </tr>
                                ) : (
                                    paginated.map((row) => {
                                        const categoryName = getCategoryName(row.category_id);
                                        const categoryKey = categoryName.toLowerCase();
                                        const categoryClass =
                                            categoryBadgeStyles[categoryKey] ||
                                            "bg-muted text-muted-foreground border-border";
                                        const brandClass =
                                            brandBadgeStyles[row.brand] ||
                                            "bg-muted text-muted-foreground border-border";
                                        const categorySlug = getCategorySlug(row.category_id);
                                        const viewHref = categorySlug
                                            ? `/products/${categorySlug}/${row.slug}`
                                            : null;

                                        return (
                                            <tr
                                                key={row.id}
                                                className="group h-16 hover:bg-muted transition-colors"
                                            >
                                                <td className="px-4 py-3">
                                                    <Checkbox
                                                        aria-label={`Select ${row.name}`} checked={selectedIds.includes(row.id)}
                                                        onCheckedChange={(checked) =>
                                                            toggleSelectOne(row.id, Boolean(checked))
                                                        }
                                                    />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Image
                                                        src={getStorageUrl(row.thumbnail)}
                                                        alt={row.name}
                                                        className="w-12 h-12 rounded-md object-cover bg-muted border border-border"
                                                        width={48} height={48} loading="lazy" />
                                                </td>
                                                <td className="px-4 py-3 text-[15px] font-medium text-foreground">{row.name}</td>
                                                <td className="px-4 py-3 text-[13px] font-mono text-muted-foreground">{row.slug}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${brandClass}`}>
                                                        {row.brand}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${categoryClass}`}>
                                                        {categoryName}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <StatusBadge status={row.is_active ? "active" : "draft"} />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            aria-label={`Edit ${row.name}`} onClick={() => openEdit(row)}
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </Button>
                                                        {viewHref ? (
                                                            <Button size="icon" variant="ghost" asChild>
                                                                <Link aria-label={`View ${row.name}`} href={viewHref} target="_blank" prefetch={false}>
                                                                    <Eye className="w-4 h-4" />
                                                                </Link>
                                                            </Button>
                                                        ) : (
                                                            <Button size="icon" variant="ghost" disabled>
                                                                <Eye className="w-4 h-4" />
                                                            </Button>
                                                        )}
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="text-rose-600 hover:text-rose-700"
                                                            aria-label={`Delete ${row.name}`} onClick={() => handleDelete(row.id)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
                        <span className="text-sm text-muted-foreground tabular-nums">
                            {totalItems === 0 ? "0" : `${startIndex + 1} to ${Math.min(startIndex + PAGE_SIZE, totalItems)}`} of {totalItems}
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={safePage <= 1}
                                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            >
                                Previous
                            </Button>
                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                    <Button
                                        key={page}
                                        size="sm"
                                        variant={safePage === page ? "default" : "outline"}
                                        className={safePage === page ? "bg-accent text-accent-foreground hover:bg-accent" : ""}
                                        onClick={() => setCurrentPage(page)}
                                    >
                                        {page}
                                    </Button>
                                ))}
                            </div>
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={safePage >= totalPages}
                                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Sticky Selection Action Bar */}
            {selectionMode && (
                <div className="lg:hidden fixed inset-x-0 bottom-[64px] z-35 border-t border-border bg-card px-4 py-3 shadow-lg flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground tabular-nums">
                        {selectedIds.length} selected
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={selectedIds.length === 0}
                            onClick={async () => { await bulkStatusUpdate(true); setSelectionMode(false); }}
                            className="min-h-[40px] text-xs"
                        >
                            Activate
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={selectedIds.length === 0}
                            onClick={async () => { await bulkStatusUpdate(false); setSelectionMode(false); }}
                            className="min-h-[40px] text-xs"
                        >
                            Deactivate
                        </Button>
                        <Button
                            size="sm"
                            variant="destructive"
                            disabled={selectedIds.length === 0}
                            onClick={async () => { await bulkDelete(); setSelectionMode(false); }}
                            className="min-h-[40px] text-xs"
                        >
                            Delete
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => { setSelectionMode(false); setSelectedIds([]); }}
                            className="min-h-[40px] text-xs"
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {/* Mobile Filters Bottom Sheet */}
            <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                <SheetContent side="bottom" className="rounded-t-2xl space-y-4">
                    <SheetTitle>Filter products</SheetTitle>
                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Brand</label>
                            <select
                                className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
                                value={draftBrand}
                                onChange={(e) => setDraftBrand(e.target.value)}
                            >
                                <option value="all">All Brands</option>
                                {brands.map((brand) => (
                                    <option key={brand} value={brand}>
                                        {brand.toUpperCase()}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
                            <select
                                className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
                                value={draftCategory}
                                onChange={(e) => setDraftCategory(e.target.value)}
                            >
                                <option value="all">All Categories</option>
                                {availableCategoryNames.map((name) => (
                                    <option key={name} value={name}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Status</label>
                            <select
                                className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
                                value={draftStatus}
                                onChange={(e) => setDraftStatus(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                        <Button variant="outline" className="flex-1 min-h-[44px]" onClick={resetFilters}>
                            Reset
                        </Button>
                        <Button className="flex-1 min-h-[44px] bg-primary hover:bg-[hsl(var(--primary-hover))]" onClick={applyFilterSheet}>
                            Apply
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>

            {/* Mobile Kebab Action Bottom Sheet */}
            <Sheet open={Boolean(actionProduct)} onOpenChange={(open) => { if (!open) setActionProduct(null); }}>
                <SheetContent side="bottom" className="rounded-t-2xl space-y-2">
                    <SheetTitle className="truncate">{actionProduct?.name}</SheetTitle>
                    {actionProduct && (() => {
                        const slug = getCategorySlug(actionProduct.category_id);
                        const viewHref = slug ? `/products/${slug}/${actionProduct.slug}` : null;
                        return (
                            <div className="grid gap-1 pt-2">
                                <button
                                    type="button"
                                    onClick={() => { const target = actionProduct; setActionProduct(null); openEdit(target); }}
                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-muted min-h-[44px]"
                                >
                                    <Pencil className="w-4 h-4" /> Edit product
                                </button>
                                {viewHref && (
                                    <Link
                                        href={viewHref}
                                        target="_blank"
                                        prefetch={false}
                                        onClick={() => setActionProduct(null)}
                                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-muted min-h-[44px]"
                                    >
                                        <ExternalLink className="w-4 h-4" /> View on site
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        const target = actionProduct;
                                        setActionProduct(null);
                                        void toggleStatus(target, !target.is_active);
                                    }}
                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-muted min-h-[44px]"
                                >
                                    {actionProduct.is_active ? "Deactivate" : "Activate"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const target = actionProduct;
                                        setActionProduct(null);
                                        setConfirmDeleteProduct(target);
                                    }}
                                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-rose-600 hover:bg-rose-500/10 min-h-[44px]"
                                >
                                    <Trash2 className="w-4 h-4" /> Delete product
                                </button>
                            </div>
                        );
                    })()}
                </SheetContent>
            </Sheet>

            {/* Mobile Delete Confirmation Bottom Sheet */}
            <Sheet open={Boolean(confirmDeleteProduct)} onOpenChange={(open) => { if (!open) setConfirmDeleteProduct(null); }}>
                <SheetContent side="bottom" className="rounded-t-2xl space-y-4">
                    <SheetTitle>Delete product?</SheetTitle>
                    <p className="text-sm text-muted-foreground">
                        Are you sure you want to delete <span className="font-medium text-foreground">{confirmDeleteProduct?.name}</span>? This cannot be undone.
                    </p>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" className="flex-1 min-h-[44px]" onClick={() => setConfirmDeleteProduct(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            className="flex-1 min-h-[44px]"
                            onClick={() => {
                                if (confirmDeleteProduct) {
                                    const target = confirmDeleteProduct;
                                    setConfirmDeleteProduct(null);
                                    void executeDeleteProduct(target);
                                }
                            }}
                        >
                            Delete
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>

            <Dialog open={dialogOpen} onOpenChange={handleCloseDialog}>
                <DialogContent className="admin-edit-drawer max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl">
                            {editingProduct?.id ? "Edit Product" : "Add Product"}
                        </DialogTitle>
                    </DialogHeader>
                    {editingProduct && (
                        <div className="grid grid-cols-2 gap-4 mt-4" onChange={() => setIsDirty(true)}>

                            {/* Name */}
                            <div className="col-span-2">
                                <label className="text-sm font-medium mb-1 block">Product Name *</label>
                                <Input spellCheck={false} placeholder="e.g. GM3 Series" value={editingProduct.name || ""} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} />
                            </div>

                            {/* Brand */}
                            <div>
                                <label className="text-sm font-medium mb-1 block">Brand *</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editingProduct.brand || "kama"} onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value as Product["brand"] })}>
                                    {brands.map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
                                </select>
                            </div>

                            {/* Category */}
                            <div>
                                <label className="text-sm font-medium mb-1 block">Category *</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editingProduct.category_id || ""} onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}>
                                    <option value="">Select category</option>
                                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>

                            {/* Model Year + Flags */}
                            <div>
                                <label className="text-sm font-medium mb-1 block">Model Year</label>
                                <Input type="number" placeholder={String(new Date().getFullYear())} value={editingProduct.model_year || ""} onChange={(e) => setEditingProduct({ ...editingProduct, model_year: parseInt(e.target.value) || null })} />
                            </div>
                            <div className="flex items-end gap-6 pb-1">
                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                    <input type="checkbox" checked={editingProduct.is_active ?? true} onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })} />
                                    Active
                                </label>
                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                    <input type="checkbox" checked={editingProduct.is_featured ?? false} onChange={(e) => setEditingProduct({ ...editingProduct, is_featured: e.target.checked })} />
                                    Featured
                                </label>
                            </div>

                            {/* Thumbnail upload */}
                            <div className="col-span-2">
                                <label className="text-sm font-medium mb-1 block">Thumbnail Image *</label>
                                <p className="text-xs text-muted-foreground mb-2">Main product image displayed in listings. Keep under 300 KB for best performance.</p>
                                <div
                                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${thumbnailPreview || editingProduct.thumbnail ? "border-primary/40 bg-primary/5" : "border-border hover:border-primary/50 bg-muted"}`}
                                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        const file = e.dataTransfer.files[0];
                                        if (!file || !file.type.startsWith("image/")) return;
                                        warnSize(file);
                                        setThumbnailFile(file);
                                        setThumbnailPreview(URL.createObjectURL(file));
                                    }}
                                    onClick={() => thumbnailInputRef.current?.click()}
                                >
                                    {thumbnailPreview ? (
                                        <img src={thumbnailPreview} alt="preview" className="mx-auto max-h-44 rounded-lg object-contain" />
                                    ) : editingProduct.thumbnail ? (
                                        <img src={getStorageUrl(editingProduct.thumbnail)} alt="current" className="mx-auto max-h-44 rounded-lg object-contain" />
                                    ) : (
                                        <div className="py-8 flex flex-col items-center gap-2 text-muted-foreground">
                                            <Upload className="w-9 h-9" />
                                            <p className="text-sm font-medium text-muted-foreground">Drag & drop or click to browse</p>
                                            <p className="text-xs">JPG, PNG, WebP · Aim for under 300 KB</p>
                                        </div>
                                    )}
                                    <input ref={thumbnailInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        warnSize(file);
                                        setThumbnailFile(file);
                                        setThumbnailPreview(URL.createObjectURL(file));
                                    }} />
                                </div>
                                {(thumbnailPreview || editingProduct.thumbnail) && (
                                    <button className="mt-1 text-xs text-rose-500 hover:underline" type="button" onClick={() => { setThumbnailFile(null); setThumbnailPreview(""); setEditingProduct({ ...editingProduct, thumbnail: "" }); }}>
                                        Remove thumbnail
                                    </button>
                                )}
                            </div>

                            {/* Gallery images upload */}
                            <div className="col-span-2">
                                <label className="text-sm font-medium mb-1 block">Gallery Images <span className="font-normal text-muted-foreground">(optional)</span></label>
                                <p className="text-xs text-muted-foreground mb-2">Additional photos. Keep each under 300 KB.</p>
                                <div
                                    className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-4 text-center cursor-pointer transition-colors bg-muted"
                                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
                                        files.forEach(warnSize);
                                        setExtraFiles((prev) => [...prev, ...files]);
                                        setExtraPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
                                    }}
                                    onClick={() => extraInputRef.current?.click()}
                                >
                                    <div className="py-4 flex flex-col items-center gap-1 text-muted-foreground">
                                        <ImagePlus className="w-7 h-7" />
                                        <p className="text-sm font-medium text-muted-foreground">Drag & drop or click to add images</p>
                                    </div>
                                    <input ref={extraInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
                                        const files = Array.from(e.target.files ?? []);
                                        files.forEach(warnSize);
                                        setExtraFiles((prev) => [...prev, ...files]);
                                        setExtraPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
                                    }} />
                                </div>
                                {extraPreviews.length > 0 && (
                                    <div className="mt-2 grid grid-cols-4 gap-2">
                                        {extraPreviews.map((src, i) => (
                                            <div key={i} className="relative group">
                                                <img src={src} alt="" className="w-full h-20 object-cover rounded-md border" />
                                                <button type="button" className="absolute top-1 right-1 bg-black/70 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setExtraFiles((p) => p.filter((_, fi) => fi !== i)); setExtraPreviews((p) => p.filter((_, pi) => pi !== i)); }}>
                                                    <X className="w-3 h-3 text-rose-600" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {(editingProduct.images ?? []).length > 0 && (
                                    <div className="mt-3">
                                        <p className="text-xs text-muted-foreground mb-1">Saved images:</p>
                                        <div className="grid grid-cols-4 gap-2">
                                            {editingProduct.images!.map((src, i) => (
                                                <div key={i} className="relative group">
                                                    <img src={getStorageUrl(src)} alt="" className="w-full h-20 object-cover rounded-md border" />
                                                    <button type="button" className="absolute top-1 right-1 bg-black/70 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); setEditingProduct({ ...editingProduct, images: editingProduct.images!.filter((_, ii) => ii !== i) }); }}>
                                                        <X className="w-3 h-3 text-rose-600" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Short Description */}
                            <div className="col-span-2">
                                <label className="text-sm font-medium mb-1 block">Short Description</label>
                                <textarea className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" placeholder="Brief overview shown on the product listing page..." value={editingProduct.short_description || ""} onChange={(e) => setEditingProduct({ ...editingProduct, short_description: e.target.value })} />
                            </div>

                            <ProductSpecsFeaturesFields
                                featureRows={featureRows}
                                onFeatureRowsChange={(rows) => { setFeatureRows(rows); setIsDirty(true); }}
                                specRows={specRows}
                                onSpecRowsChange={(rows) => { setSpecRows(rows); setIsDirty(true); }}
                            />

                            {/* Brochure */}
                            <div className="col-span-2">
                                <label className="text-sm font-medium mb-1 block">Brochure URL <span className="font-normal text-muted-foreground">(optional)</span></label>
                                <Input value={editingProduct.brochure_url || ""} placeholder="https://..." onChange={(e) => setEditingProduct({ ...editingProduct, brochure_url: e.target.value })} />
                            </div>

                            {saveError && (
                                <div className="col-span-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600" role="alert">
                                    {saveError}
                                </div>
                            )}

                            {/* Actions - sticky footer on mobile */}
                            <div className="col-span-2 sticky bottom-0 bg-card flex justify-end gap-3 pt-4 pb-2 border-t border-border z-10">
                                <Button type="button" variant="outline" className="min-h-[44px]" onClick={() => handleCloseDialog(false)}>Cancel</Button>
                                <Button type="button" onClick={handleSave} disabled={saving || uploading} className="min-h-[44px] font-display font-semibold bg-primary hover:bg-[hsl(var(--primary-hover))]">
                                    {uploading ? "Uploading..." : saving ? "Saving..." : editingProduct.id ? "Update Product" : "Create Product"}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminProducts;
