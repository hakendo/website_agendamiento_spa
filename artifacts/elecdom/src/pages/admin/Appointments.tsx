import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { 
  useListAppointments, 
  useUpdateAppointment,
  useDeleteAppointment,
  getListAppointmentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, Edit, Trash2 } from "lucide-react";

export default function Appointments() {
  const { data: appointments = [], isLoading } = useListAppointments();
  const updateMutation = useUpdateAppointment();
  const deleteMutation = useDeleteAppointment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);

  // Edit State
  const [status, setStatus] = useState("");
  const [visitNotes, setVisitNotes] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  const handleEditClick = (app: any) => {
    setSelectedApp(app);
    setStatus(app.status);
    setVisitNotes(app.visitNotes || "");
    setAmountPaid(app.amountPaid?.toString() || "");
    setPhotoUrl(app.visitPhotos?.[0] || ""); // Simplified to 1 photo for demo
    setIsEditOpen(true);
  };

  const handleUpdate = () => {
    if (!selectedApp) return;

    updateMutation.mutate({
      id: selectedApp.id,
      data: {
        status,
        visitNotes,
        amountPaid: amountPaid ? parseFloat(amountPaid) : null,
        visitPhotos: photoUrl ? [photoUrl] : null
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        toast({ title: "Cita actualizada correctamente" });
        setIsEditOpen(false);
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de eliminar esta cita?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
          toast({ title: "Cita eliminada" });
        }
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pendiente': return <Badge variant="outline" className="bg-amber-100 text-amber-800 hover:bg-amber-100">Pendiente</Badge>;
      case 'Confirmado': return <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">Confirmado</Badge>;
      case 'Completado': return <Badge variant="outline" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Completado</Badge>;
      case 'Cancelado': return <Badge variant="outline" className="bg-red-100 text-red-800 hover:bg-red-100">Cancelado</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-primary">Citas</h1>
          <p className="text-muted-foreground mt-1">Gestiona las solicitudes de visitas técnicas.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/50">
              <TableHead>Cliente</TableHead>
              <TableHead>Servicio</TableHead>
              <TableHead>Fecha Programada</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((app) => (
              <TableRow key={app.id}>
                <TableCell>
                  <div className="font-medium">{app.name}</div>
                  <div className="text-xs text-muted-foreground">{app.phone}</div>
                </TableCell>
                <TableCell>{app.service}</TableCell>
                <TableCell>{app.date} {app.time}</TableCell>
                <TableCell>{getStatusBadge(app.status)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => { setSelectedApp(app); setIsViewOpen(true); }}>
                      <Eye className="w-4 h-4 text-blue-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleEditClick(app)}>
                      <Edit className="w-4 h-4 text-amber-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(app.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {appointments.length === 0 && !isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No hay citas registradas.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* View Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Detalles de la Cita</DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Cliente</p>
                  <p>{selectedApp.name}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Contacto</p>
                  <p>{selectedApp.phone} <br/><span className="text-sm text-gray-500">{selectedApp.email}</span></p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm font-semibold text-muted-foreground">Dirección</p>
                  <p>{selectedApp.address}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Servicio</p>
                  <p>{selectedApp.service}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Fecha/Hora</p>
                  <p>{selectedApp.date} {selectedApp.time}</p>
                </div>
                {selectedApp.notes && (
                  <div className="col-span-2 bg-gray-50 p-3 rounded-md">
                    <p className="text-sm font-semibold text-muted-foreground mb-1">Notas del cliente:</p>
                    <p className="text-sm">{selectedApp.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gestionar Visita</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Estado</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pendiente">Pendiente</SelectItem>
                  <SelectItem value="Confirmado">Confirmado</SelectItem>
                  <SelectItem value="Completado">Completado</SelectItem>
                  <SelectItem value="Cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {status === 'Completado' && (
              <>
                <div>
                  <label className="text-sm font-medium mb-1 block">Comentarios del técnico (Interno)</label>
                  <Textarea 
                    value={visitNotes} 
                    onChange={e => setVisitNotes(e.target.value)}
                    placeholder="Detalles del trabajo realizado..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Valor Cobrado ($)</label>
                  <Input 
                    type="number" 
                    value={amountPaid} 
                    onChange={e => setAmountPaid(e.target.value)}
                    placeholder="Ej. 50000"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">URL Foto Evidencia</label>
                  <Input 
                    value={photoUrl} 
                    onChange={e => setPhotoUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </>
            )}

            <Button 
              className="w-full mt-4" 
              onClick={handleUpdate}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </AdminLayout>
  );
}
