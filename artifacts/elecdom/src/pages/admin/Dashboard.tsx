import AdminLayout from "@/components/layout/AdminLayout";
import { 
  useListAppointments, 
  useListContacts, 
  useListVisits 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, MessageSquare, Wrench, Clock } from "lucide-react";

export default function Dashboard() {
  const { data: appointments = [] } = useListAppointments();
  const { data: contacts = [] } = useListContacts();
  const { data: visits = [] } = useListVisits();

  const pendingAppointments = appointments.filter(a => a.status === 'Pendiente').length;
  const unreadContacts = contacts.filter(c => !c.read).length;

  const stats = [
    {
      title: "Citas Pendientes",
      value: pendingAppointments,
      icon: CalendarDays,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
    },
    {
      title: "Mensajes Sin Leer",
      value: unreadContacts,
      icon: MessageSquare,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: "Total Visitas Realizadas",
      value: visits.length,
      icon: Wrench,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      title: "Total Citas Históricas",
      value: appointments.length,
      icon: Clock,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-primary">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Resumen general del sistema Elecdom.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <Card key={index} className="border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 gap-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`w-8 h-8 rounded-full ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recientes */}
        <Card>
          <CardHeader>
            <CardTitle>Últimas Citas Solicitadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments.slice(0, 5).map(app => (
                <div key={app.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                  <div>
                    <p className="font-semibold">{app.name}</p>
                    <p className="text-sm text-muted-foreground">{app.service} - {app.date}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    app.status === 'Pendiente' ? 'bg-amber-100 text-amber-800' :
                    app.status === 'Confirmado' ? 'bg-blue-100 text-blue-800' :
                    app.status === 'Completado' ? 'bg-emerald-100 text-emerald-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {app.status}
                  </div>
                </div>
              ))}
              {appointments.length === 0 && <p className="text-muted-foreground">No hay citas recientes.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Últimos Mensajes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {contacts.slice(0, 5).map(msg => (
                <div key={msg.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                  <div>
                    <p className="font-semibold flex items-center gap-2">
                      {!msg.read && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                      {msg.name}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-1">{msg.message}</p>
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                    {new Date(msg.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
              {contacts.length === 0 && <p className="text-muted-foreground">No hay mensajes recientes.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
