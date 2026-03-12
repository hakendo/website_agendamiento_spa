import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
  useListPosts,
  useCreatePost,
  useUpdatePost,
  useDeletePost,
  getListPostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Trash2, Pencil, Image as ImageIcon, X, ExternalLink, Images } from "lucide-react";

interface PostForm {
  title: string;
  description: string;
  category: string;
  images: string[];
}

const emptyForm = (): PostForm => ({
  title: "",
  description: "",
  category: "Eléctrico",
  images: [""],
});

export default function Posts() {
  const { data: posts = [], isLoading } = useListPosts();
  const createMutation = useCreatePost();
  const updateMutation = useUpdatePost();
  const deleteMutation = useDeletePost();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PostForm>(emptyForm());
  const [previewPost, setPreviewPost] = useState<(typeof posts)[0] | null>(null);

  function openCreate() {
    setForm(emptyForm());
    setEditingId(null);
    setDialog("create");
  }

  function openEdit(post: (typeof posts)[0]) {
    setForm({
      title: post.title,
      description: post.description || "",
      category: post.category || "Eléctrico",
      images: post.images.length > 0 ? [...post.images, ""] : [""],
    });
    setEditingId(post.id);
    setDialog("edit");
  }

  function closeDialog() {
    setDialog(null);
    setEditingId(null);
  }

  function setImageAt(index: number, value: string) {
    const newImages = [...form.images];
    newImages[index] = value;
    // Auto-add new empty field if last one is filled
    if (index === newImages.length - 1 && value.trim() !== "" && newImages.length < 10) {
      newImages.push("");
    }
    setForm((p) => ({ ...p, images: newImages }));
  }

  function removeImage(index: number) {
    const newImages = form.images.filter((_, i) => i !== index);
    if (newImages.length === 0) newImages.push("");
    setForm((p) => ({ ...p, images: newImages }));
  }

  function validImages() {
    return form.images.filter((img) => img.trim() !== "");
  }

  function handleSave() {
    const imgs = validImages();
    if (!form.title.trim()) {
      toast({ title: "El título es requerido", variant: "destructive" });
      return;
    }
    if (imgs.length === 0) {
      toast({ title: "Agrega al menos una imagen", variant: "destructive" });
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      category: form.category,
      images: imgs,
    };

    if (dialog === "create") {
      createMutation.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
            toast({ title: "Trabajo publicado en la galería" });
            closeDialog();
          },
          onError: () => toast({ title: "Error al publicar", variant: "destructive" }),
        }
      );
    } else if (dialog === "edit" && editingId !== null) {
      updateMutation.mutate(
        { id: editingId, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
            toast({ title: "Trabajo actualizado" });
            closeDialog();
          },
          onError: () => toast({ title: "Error al actualizar", variant: "destructive" }),
        }
      );
    }
  }

  function handleDelete(id: number, title: string) {
    if (!confirm(`¿Eliminar "${title}" de la galería? Esta acción no se puede deshacer.`)) return;
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
          toast({ title: "Trabajo eliminado" });
        },
        onError: () => toast({ title: "Error al eliminar", variant: "destructive" }),
      }
    );
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-primary">Galería de Trabajos</h1>
            <p className="text-muted-foreground mt-1">
              {posts.length} trabajo{posts.length !== 1 ? "s" : ""} publicado{posts.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="w-4 h-4" /> Nuevo Trabajo
          </Button>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed border-gray-200 rounded-2xl">
            <Images className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">No hay trabajos en la galería todavía.</p>
            <Button onClick={openCreate} className="mt-4 gap-2" variant="outline">
              <Plus className="w-4 h-4" /> Agregar primer trabajo
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Card key={post.id} className="overflow-hidden group border-gray-200 hover:shadow-md transition-shadow">
                {/* Thumbnail */}
                <div
                  className="aspect-video relative bg-gray-100 cursor-pointer"
                  onClick={() => setPreviewPost(post)}
                >
                  {post.images[0] ? (
                    <img src={post.images[0]} alt={post.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-gray-300" />
                    </div>
                  )}
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <span className="text-white text-sm font-medium flex items-center gap-1">
                      <ImageIcon className="w-4 h-4" /> {post.images.length} foto{post.images.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                {/* Card body */}
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <Badge variant="outline" className="text-xs text-accent border-accent/30 mb-1">
                        {post.category}
                      </Badge>
                      <h3 className="font-bold text-gray-900 line-clamp-1">{post.title}</h3>
                      {post.description && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{post.description}</p>
                      )}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-primary hover:bg-primary/10"
                        onClick={() => openEdit(post)}
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:bg-red-50"
                        onClick={() => handleDelete(post.id, post.title)}
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={dialog === "create" || dialog === "edit"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog === "create" ? "Nuevo Trabajo en Galería" : "Editar Trabajo"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Title */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Título *</label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ej. Instalación tablero eléctrico en La Florida"
                className="bg-white border-gray-300 text-gray-900"
              />
            </div>

            {/* Category */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Categoría</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Eléctrico">Eléctrico</option>
                <option value="Climatización">Climatización</option>
                <option value="Mantención">Mantención</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Descripción (Opcional)</label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Breve descripción del trabajo realizado..."
                className="bg-white border-gray-300 text-gray-900 resize-none min-h-[80px]"
              />
            </div>

            {/* Images */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-2">
                Imágenes * <span className="font-normal text-gray-500">(URLs, hasta 10)</span>
              </label>
              <div className="space-y-2">
                {form.images.map((img, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <div className="flex-1">
                      <Input
                        value={img}
                        onChange={(e) => setImageAt(i, e.target.value)}
                        placeholder={`URL de imagen ${i + 1}`}
                        className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400"
                      />
                    </div>
                    {/* Preview thumbnail */}
                    {img.trim() && (
                      <a href={img} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <div className="w-10 h-10 rounded border border-gray-200 overflow-hidden bg-gray-50">
                          <img src={img} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        </div>
                      </a>
                    )}
                    {/* Remove button — only show if more than 1 row */}
                    {form.images.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-gray-400 hover:text-red-500 hover:bg-red-50"
                        onClick={() => removeImage(i)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Pega URLs de imágenes. Se agrega un nuevo campo automáticamente al llenar el anterior.
              </p>

              {/* Preview strip */}
              {validImages().length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-600 mb-2">Vista previa ({validImages().length} imagen{validImages().length !== 1 ? "es" : ""}):</p>
                  <div className="flex gap-2 flex-wrap">
                    {validImages().map((url, i) => (
                      <div key={i} className="w-16 h-16 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 relative group/img">
                        <img src={url} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = ''; }} />
                        <a href={url} target="_blank" rel="noopener noreferrer" className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <ExternalLink className="w-3 h-3 text-white" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={closeDialog}>
                Cancelar
              </Button>
              <Button className="flex-1" onClick={handleSave} disabled={isSaving}>
                {isSaving ? "Guardando..." : dialog === "create" ? "Publicar Trabajo" : "Guardar Cambios"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image preview lightbox */}
      {previewPost && (
        <Dialog open={!!previewPost} onOpenChange={(o) => !o && setPreviewPost(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Badge variant="outline" className="text-accent border-accent/30">{previewPost.category}</Badge>
                {previewPost.title}
              </DialogTitle>
            </DialogHeader>
            {previewPost.description && (
              <p className="text-muted-foreground text-sm -mt-2">{previewPost.description}</p>
            )}
            <div className="grid grid-cols-2 gap-3 overflow-y-auto max-h-[60vh]">
              {previewPost.images.map((img, i) => (
                <a key={i} href={img} target="_blank" rel="noopener noreferrer" className="block">
                  <div className="aspect-video rounded-lg overflow-hidden bg-gray-100 hover:opacity-90 transition-opacity">
                    <img src={img} alt={`Imagen ${i + 1}`} className="w-full h-full object-cover" />
                  </div>
                </a>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setPreviewPost(null)}>
                Cerrar
              </Button>
              <Button className="flex-1 gap-2" onClick={() => { setPreviewPost(null); openEdit(previewPost); }}>
                <Pencil className="w-4 h-4" /> Editar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  );
}
