import AdminLayout from "@/components/layout/AdminLayout";
import { useListVisits } from "@workspace/api-client-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Visits() {
  const { data: visits = [], isLoading } = useListVisits();

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-primary">Visitas Realizadas</h1>
          <p className="text-muted-foreground mt-1">Registro histórico de trabajos completados (Solo lectura).</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/50">
              <TableHead>ID</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Fecha Visita</TableHead>
              <TableHead>Notas Técnico</TableHead>
              <TableHead>Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visits.map((visit) => (
              <TableRow key={visit.id}>
                <TableCell className="font-mono text-xs text-muted-foreground">#{visit.id}</TableCell>
                <TableCell>
                  <div className="font-medium">{visit.clientName}</div>
                  <div className="text-xs text-muted-foreground line-clamp-1">{visit.address}</div>
                </TableCell>
                <TableCell>{visit.visitDate}</TableCell>
                <TableCell className="max-w-xs truncate">{visit.technicianNotes || '-'}</TableCell>
                <TableCell>
                  {visit.amountPaid ? (
                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                      ${visit.amountPaid.toLocaleString('es-CL')}
                    </Badge>
                  ) : '-'}
                </TableCell>
              </TableRow>
            ))}
            {visits.length === 0 && !isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No hay visitas completadas aún.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AdminLayout>
  );
}
