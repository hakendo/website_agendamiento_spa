import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  CalendarDays, 
  Wrench, 
  MessageSquare, 
  Images, 
  Users, 
  Settings, 
  LogOut,
  Menu,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface AdminLayoutProps {
  children: ReactNode;
}

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Citas", icon: CalendarDays },
  { href: "/admin/visits", label: "Visitas", icon: Wrench },
  { href: "/admin/posts", label: "Galería & Trabajos", icon: Images },
  { href: "/admin/availability", label: "Disponibilidad", icon: Clock },
  { href: "/admin/clients", label: "Clientes", icon: Users },
  { href: "/admin/contacts", label: "Mensajes", icon: MessageSquare },
  { href: "/admin/settings", label: "Configuración", icon: Settings },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Cargando...</div>;
  }

  if (!user && location !== "/admin/login") {
    window.location.href = "/admin/login";
    return null;
  }

  const NavLinks = () => (
    <div className="space-y-1">
      {navItems.map((item) => {
        const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/admin");
        return (
          <Link key={item.href} href={item.href}>
            <div className={`
              flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200
              ${isActive 
                ? "bg-primary text-primary-foreground font-medium shadow-md shadow-primary/20" 
                : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
              }
            `}>
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-border h-screen sticky top-0">
        <div className="p-6 border-b border-border">
          <h2 className="font-display font-bold text-xl text-primary">Elecdom Admin</h2>
          <p className="text-sm text-muted-foreground mt-1">Panel de control</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <NavLinks />
        </div>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {user?.username?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="text-sm font-medium">{user?.username}</div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-transparent"
            onClick={() => logout()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-border flex items-center justify-between px-4 z-50">
        <h2 className="font-display font-bold text-lg text-primary">Elecdom Admin</h2>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 flex flex-col">
            <div className="p-6 border-b border-border">
              <h2 className="font-display font-bold text-xl text-primary">Elecdom</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <NavLinks />
            </div>
            <div className="p-4 border-t border-border">
              <Button 
                variant="outline" 
                className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => logout()}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar Sesión
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:pl-0 pt-16 md:pt-0 h-screen overflow-y-auto">
        <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
