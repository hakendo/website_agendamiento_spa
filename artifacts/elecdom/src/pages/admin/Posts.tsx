import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { 
  useListPosts, 
  useCreatePost,
  useDeletePost,
  getListPostsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Trash2, Image as ImageIcon } from "lucide-react";

export default function Posts() {
  const { data: posts = [], isLoading } = useListPosts();
  const createMutation = useCreatePost();
  const deleteMutation = useDeletePost();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Eléctrico");
  const [images, setImages] = useState(["", "", "", "", ""]);

  const handleImageChange = (index: number, value: string) => {
    const newImages = [...images];
    newImages[index] = value;
    setImages(newImages);
  };

  const handleCreate = () => {
    const validImages = images.filter(img => img.trim() !== "");
    if (!title || validImages.length === 0) {
      toast({ title: "Error", description: "Título y al menos 1 imagen son requeridos", variant: "destructive" });
      return;
    }

    createMutation.mutate({
      data: { title, description, category, images: validImages }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
        toast({ title: "Trabajo publicado" });
        setIsOpen(false);
        setTitle(""); setDescription(""); setImages(["", "", "", "", ""]);
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Eliminar este trabajo de la galería?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
          toast({ title: "Eliminado" });
        }
      });
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-primary">Galería de Trabajos</h1>
          <p className="text-muted-foreground mt-1">Gestiona las imágenes que se muestran en el portafolio público.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Nuevo Trabajo</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>Añadir Trabajo a Galería</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Título</label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej. Instalación Tablero..." />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Categoría</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={category} onChange={e => setCategory(e.target.value)}
                >
                  <option value="Eléctrico">Eléctrico</option>
                  <option value="Climatización">Climatización</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Descripción (Opcional)</label>
                <Textarea value={description} onChange={e => setDescription(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">URLs de Imágenes (Hasta 5)</label>
                {images.map((img, i) => (
                  <Input key={i} value={img} onChange={e => handleImageChange(i, e.target.value)} placeholder={`URL de imagen ${i+1}`} className="mb-2" />
                ))}
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending ? "Publicando..." : "Publicar Trabajo"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map(post => (
          <Card key={post.id} className="overflow-hidden group">
            <div className="aspect-video relative bg-gray-100">
              {post.images[0] ? (
                <img src={post.images[0]} alt={post.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-8 h-8 text-gray-400" /></div>
              )}
              <div className="absolute top-2 right-2 flex gap-1">
                <span className="bg-black/50 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                  {post.images.length} fotos
                </span>
              </div>
            </div>
            <CardContent className="p-4 flex justify-between items-start">
              <div>
                <span className="text-xs font-bold text-accent uppercase">{post.category}</span>
                <h3 className="font-bold text-lg mt-1 line-clamp-1">{post.title}</h3>
              </div>
              <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(post.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
        {posts.length === 0 && !isLoading && (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            No hay trabajos publicados en la galería.
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
