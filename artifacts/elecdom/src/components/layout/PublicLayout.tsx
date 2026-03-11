import { ReactNode, useState, useEffect } from "react";
import logoImg from "@assets/IMG_1826_1773253770713.jpeg";
import { Menu, X, Phone, Mail, MapPin, Facebook, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetSettings } from "@workspace/api-client-react";

interface PublicLayoutProps {
  children: ReactNode;
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: settings } = useGetSettings();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
  };

  const navLinks = [
    { name: "Inicio", id: "hero" },
    { name: "Servicios", id: "services" },
    { name: "Trabajos", id: "gallery" },
    { name: "Clientes", id: "clients" },
    { name: "Agendar", id: "booking" },
    { name: "Contacto", id: "contact" },
  ];

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Top Bar - Contact Info */}
      <div className="bg-primary text-primary-foreground py-2 px-4 text-sm hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-6">
            {settings?.phone && (
              <span className="flex items-center gap-2"><Phone className="w-4 h-4" /> {settings.phone}</span>
            )}
            {settings?.email && (
              <span className="flex items-center gap-2"><Mail className="w-4 h-4" /> {settings.email}</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {settings?.responseTime && (
              <span className="font-semibold bg-accent px-3 py-1 rounded-full text-xs">
                Tiempo de respuesta: {settings.responseTime}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <header className={`
        fixed left-0 right-0 z-50 transition-all duration-300 border-b border-transparent
        ${isScrolled || mobileMenuOpen ? 'bg-white shadow-md border-border top-0' : 'bg-white/95 backdrop-blur-md top-0 md:top-9'}
      `}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <div 
              className="flex items-center cursor-pointer"
              onClick={() => scrollTo('hero')}
            >
              <img 
                src={logoImg} 
                alt={settings?.siteName || "Elecdom Logo"} 
                className="h-12 w-auto object-contain rounded-md"
              />
              <span className="ml-3 font-display font-bold text-2xl text-primary hidden sm:block">
                {settings?.siteName || "Elecdom"}
              </span>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex gap-8 items-center">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className="text-foreground hover:text-primary font-medium text-sm uppercase tracking-wide transition-colors"
                >
                  {link.name}
                </button>
              ))}
              <Button 
                onClick={() => scrollTo('booking')}
                className="bg-accent hover:bg-accent/90 text-white rounded-full px-6 font-semibold shadow-lg shadow-accent/20"
              >
                Agendar Visita
              </Button>
            </nav>

            {/* Mobile Menu Button */}
            <button 
              className="md:hidden p-2 text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-border shadow-xl absolute w-full pb-6">
            <div className="px-4 pt-2 pb-3 space-y-1">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className="block w-full text-left px-3 py-4 text-base font-medium text-foreground hover:bg-secondary rounded-lg"
                >
                  {link.name}
                </button>
              ))}
              <div className="pt-4 px-3">
                <Button 
                  onClick={() => scrollTo('booking')}
                  className="w-full bg-accent hover:bg-accent/90 text-white rounded-xl py-6 font-bold text-lg"
                >
                  Agendar Visita Ahora
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-primary text-primary-foreground py-12 border-t-4 border-accent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div>
              <img 
                src={logoImg} 
                alt="Elecdom Logo" 
                className="h-16 w-auto object-contain rounded-md bg-white p-2 mb-6"
              />
              <p className="text-primary-foreground/80 leading-relaxed mb-6">
                {settings?.seoDescription || "Soluciones eléctricas certificadas y mantenimiento de circuitos. Instalación y venta de climatización en Chile."}
              </p>
              <div className="flex gap-4">
                {settings?.socialFacebook && (
                  <a href={settings.socialFacebook} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-accent transition-colors">
                    <Facebook className="w-5 h-5" />
                  </a>
                )}
                {settings?.socialInstagram && (
                  <a href={settings.socialInstagram} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-accent transition-colors">
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
              </div>
            </div>
            
            <div>
              <h3 className="font-display font-bold text-xl mb-6 text-white">Enlaces Rápidos</h3>
              <ul className="space-y-3">
                {navLinks.map((link) => (
                  <li key={`footer-${link.id}`}>
                    <button 
                      onClick={() => scrollTo(link.id)}
                      className="text-primary-foreground/80 hover:text-accent transition-colors flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
                      {link.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display font-bold text-xl mb-6 text-white">Contacto</h3>
              <ul className="space-y-4">
                {settings?.address && (
                  <li className="flex items-start gap-3 text-primary-foreground/80">
                    <MapPin className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span>{settings.address}</span>
                  </li>
                )}
                {settings?.phone && (
                  <li className="flex items-center gap-3 text-primary-foreground/80">
                    <Phone className="w-5 h-5 text-accent shrink-0" />
                    <span>{settings.phone}</span>
                  </li>
                )}
                {settings?.email && (
                  <li className="flex items-center gap-3 text-primary-foreground/80">
                    <Mail className="w-5 h-5 text-accent shrink-0" />
                    <span>{settings.email}</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 mt-12 pt-8 text-center text-primary-foreground/60 text-sm">
            &copy; {new Date().getFullYear()} {settings?.siteName || "Elecdom"}. Todos los derechos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
