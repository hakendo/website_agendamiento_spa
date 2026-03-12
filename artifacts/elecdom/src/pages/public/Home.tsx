import { useState, useRef, useEffect } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { 
  Zap, 
  ThermometerSnowflake, 
  Wrench, 
  ShieldCheck, 
  Clock, 
  Star, 
  ChevronLeft, 
  ChevronRight,
  ZoomIn,
  CheckCircle2,
  CalendarDays,
  Images,
  Loader2
} from "lucide-react";
import { 
  useGetSettings, 
  useListPosts, 
  useListClients,
  useCreateAppointment,
  useSubmitContact
} from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// -- Schemas --
const bookingSchema = z.object({
  name: z.string().min(2, "El nombre es requerido"),
  email: z.string().email("Correo inválido"),
  phone: z.string().min(8, "Teléfono inválido"),
  address: z.string().min(5, "Dirección requerida"),
  service: z.string().min(1, "Selecciona un servicio"),
  date: z.string().min(1, "Fecha requerida"),
  time: z.string().min(1, "Hora requerida"),
  notes: z.string().optional(),
});

const contactSchema = z.object({
  name: z.string().min(2, "El nombre es requerido"),
  email: z.string().email("Correo inválido"),
  phone: z.string().optional(),
  message: z.string().min(10, "El mensaje es muy corto"),
  honeypot: z.string().optional(), // Anti-spam
});

export default function Home() {
  const { data: settings } = useGetSettings();
  const { data: posts = [] } = useListPosts();
  const { data: clients = [] } = useListClients();
  const createAppointment = useCreateAppointment();
  const submitContact = useSubmitContact();
  const { toast } = useToast();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImage, setCurrentImage] = useState("");
  const [zoomLevel, setZoomLevel] = useState(1);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  // Forms
  const bookingForm = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: "", email: "", phone: "", address: "", service: "Eléctrico", date: "", time: "", notes: ""
    }
  });

  const watchedDate = useWatch({ control: bookingForm.control, name: "date" });

  useEffect(() => {
    if (!watchedDate || watchedDate < today) {
      setAvailableSlots([]);
      return;
    }
    setSlotsLoading(true);
    setSlotsError(false);
    bookingForm.setValue("time", "");
    fetch(`${API_BASE}/api/availability/slots?date=${watchedDate}`, { credentials: "include" })
      .then(r => r.json())
      .then(data => {
        setAvailableSlots(data.slots || []);
        if (data.slots?.length > 0) bookingForm.setValue("time", data.slots[0]);
      })
      .catch(() => setSlotsError(true))
      .finally(() => setSlotsLoading(false));
  }, [watchedDate]);

  const contactForm = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "", email: "", phone: "", message: "", honeypot: ""
    }
  });

  const onBookingSubmit = (data: z.infer<typeof bookingSchema>) => {
    if (!data.time) {
      toast({ title: "Selecciona un horario", description: "Elige una fecha disponible primero.", variant: "destructive" });
      return;
    }
    createAppointment.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "¡Cita Agendada!", description: "Nos contactaremos pronto para confirmar tu visita." });
        bookingForm.reset();
        setAvailableSlots([]);
      },
      onError: (err: any) => {
        toast({ title: "Error al agendar", description: err?.message || "El horario seleccionado ya no está disponible.", variant: "destructive" });
      }
    });
  };

  const onContactSubmit = (data: z.infer<typeof contactSchema>) => {
    if (data.honeypot) {
      // Bot detected, silently succeed
      toast({ title: "Mensaje enviado", description: "Gracias por contactarnos." });
      contactForm.reset();
      return;
    }
    submitContact.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Mensaje enviado", description: "Hemos recibido tu mensaje correctamente." });
        contactForm.reset();
      },
      onError: () => {
        toast({ title: "Error", description: "No se pudo enviar el mensaje.", variant: "destructive" });
      }
    });
  };

  const openLightbox = (url: string) => {
    setCurrentImage(url);
    setZoomLevel(1);
    setLightboxOpen(true);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (lightboxOpen) {
      e.preventDefault();
      setZoomLevel(prev => Math.min(Math.max(prev + e.deltaY * -0.005, 1), 4));
    }
  };

  return (
    <PublicLayout>
      {/* 1. HERO SECTION */}
      <section id="hero" className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden flex items-center min-h-[90vh]">
        {/* Background Wash/Image */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/95 to-primary/80 z-10 mix-blend-multiply"></div>
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Elecdom Technology" 
            className="w-full h-full object-cover object-center"
          />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 w-full">
          <div className="max-w-3xl">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/20 border border-accent/50 text-white backdrop-blur-sm mb-6">
                <ShieldCheck className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium">Certificados SEC • Atención Profesional</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-display font-extrabold text-white leading-tight mb-6">
                Soluciones <span className="text-accent">Eléctricas</span> <br/>y Climatización
              </h1>
              <p className="text-lg md:text-2xl text-gray-200 mb-10 max-w-2xl leading-relaxed">
                Expertos en mantención de circuitos eléctricos, instalaciones seguras y sistemas de climatización para hogares y empresas.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  className="bg-accent hover:bg-accent/90 text-white h-14 px-8 text-lg rounded-full shadow-lg shadow-accent/30"
                  onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Agendar una Visita
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="bg-white/10 hover:bg-white/20 text-white border-white/30 h-14 px-8 text-lg rounded-full backdrop-blur-sm"
                  onClick={() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Ver Servicios
                </Button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Stats floating card */}
        {settings?.responseTime && (
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="absolute bottom-10 right-10 z-30 hidden lg:flex bg-white rounded-2xl p-6 shadow-2xl items-center gap-5 border-l-4 border-accent max-w-sm"
          >
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Clock className="w-7 h-7 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-medium mb-1">Respuesta a incidentes</p>
              <p className="text-xl font-bold text-foreground">{settings.responseTime}</p>
            </div>
          </motion.div>
        )}
      </section>

      {/* 2. SERVICES SECTION */}
      <section id="services" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-sm font-bold text-accent tracking-widest uppercase mb-3">Lo que hacemos</h2>
            <h3 className="text-3xl md:text-5xl font-display font-bold text-primary">Nuestros Servicios</h3>
            <div className="w-20 h-1.5 bg-accent mx-auto mt-6 rounded-full"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 shadow-lg shadow-black/5 border border-border hover:-translate-y-2 transition-all duration-300 group">
              <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary transition-colors">
                <Zap className="w-8 h-8 text-primary group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-2xl font-bold mb-4 text-foreground">Instalaciones Eléctricas</h4>
              <p className="text-muted-foreground leading-relaxed">Proyectos nuevos, regularizaciones, aumentos de capacidad y tableros eléctricos bajo norma SEC vigente.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg shadow-black/5 border border-border hover:-translate-y-2 transition-all duration-300 group">
              <div className="w-16 h-16 rounded-xl bg-accent/10 flex items-center justify-center mb-6 group-hover:bg-accent transition-colors">
                <Wrench className="w-8 h-8 text-accent group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-2xl font-bold mb-4 text-foreground">Mantención de Circuitos</h4>
              <p className="text-muted-foreground leading-relaxed">Detección de fallas, reparación de cortocircuitos, recableado y optimización de consumo energético.</p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-lg shadow-black/5 border border-border hover:-translate-y-2 transition-all duration-300 group">
              <div className="w-16 h-16 rounded-xl bg-[#00A8E8]/10 flex items-center justify-center mb-6 group-hover:bg-[#00A8E8] transition-colors">
                <ThermometerSnowflake className="w-8 h-8 text-[#00A8E8] group-hover:text-white transition-colors" />
              </div>
              <h4 className="text-2xl font-bold mb-4 text-foreground">Climatización (HVAC)</h4>
              <p className="text-muted-foreground leading-relaxed">Venta, instalación y mantenimiento preventivo/correctivo de equipos de aire acondicionado y calefacción.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. GALLERY SECTION */}
      <section id="gallery" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
            <div className="max-w-2xl">
              <h2 className="text-sm font-bold text-accent tracking-widest uppercase mb-3">Portafolio</h2>
              <h3 className="text-3xl md:text-5xl font-display font-bold text-primary">Trabajos Realizados</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts?.map((post) => (
              <div key={post.id} className="group relative rounded-2xl overflow-hidden shadow-md cursor-pointer aspect-square bg-gray-100" onClick={() => post.images[0] && openLightbox(post.images[0])}>
                {post.images[0] ? (
                  <img src={post.images[0]} alt={post.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><Images className="w-12 h-12 text-gray-300" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                  <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                    <span className="text-accent text-sm font-bold uppercase mb-1 block">{post.category}</span>
                    <h4 className="text-white font-bold text-xl mb-2">{post.title}</h4>
                    <div className="flex items-center text-white/80 text-sm gap-2">
                      <ZoomIn className="w-4 h-4" /> Click para ampliar
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Placeholder items if no posts */}
            {posts?.length === 0 && (
              <>
                <div className="rounded-2xl overflow-hidden shadow-md aspect-square relative">
                  <img src={`${import.meta.env.BASE_URL}images/electrical-service.png`} alt="Electrical" className="w-full h-full object-cover" />
                </div>
                <div className="rounded-2xl overflow-hidden shadow-md aspect-square relative">
                  <img src={`${import.meta.env.BASE_URL}images/hvac-service.png`} alt="HVAC" className="w-full h-full object-cover" />
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm"
            onWheel={handleWheel}
          >
            <button 
              className="absolute top-6 right-6 text-white/50 hover:text-white z-50 bg-black/50 p-2 rounded-full"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-8 h-8" />
            </button>
            <div className="absolute top-6 left-6 text-white/50 bg-black/50 px-4 py-2 rounded-full flex items-center gap-2">
              <ZoomIn className="w-5 h-5" /> Usa la rueda del ratón para zoom
            </div>
            
            <motion.img 
              src={currentImage} 
              alt="Gallery Preview" 
              className="max-w-full max-h-[90vh] object-contain cursor-move"
              style={{ scale: zoomLevel }}
              drag
              dragConstraints={{ left: -500, right: 500, top: -500, bottom: 500 }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. CLIENTS/TESTIMONIALS */}
      <section id="clients" className="py-24 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-sm font-bold text-accent tracking-widest uppercase mb-3">Testimonios</h2>
            <h3 className="text-3xl md:text-5xl font-display font-bold text-white">Nuestros Clientes</h3>
            <div className="w-20 h-1.5 bg-accent mx-auto mt-6 rounded-full"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {clients?.slice(0, 3).map((client) => (
              <div key={client.id} className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20">
                <div className="flex gap-1 mb-6 text-[#FFD700]">
                  {[...Array(client.rating)].map((_, i) => <Star key={i} className="w-5 h-5 fill-current" />)}
                </div>
                <p className="text-lg leading-relaxed mb-8 font-light italic text-white">"{client.testimonial}"</p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center font-bold text-xl text-white flex-shrink-0">
                    {client.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-white">{client.name}</h4>
                    {client.company && <p className="text-sm text-white/70">{client.company}</p>}
                  </div>
                </div>
              </div>
            ))}
            {clients?.length === 0 && (
              <div className="col-span-full text-center text-white/50 py-12">
                Aún no hay testimonios publicados.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. BOOKING FORM SECTION */}
      <section id="booking" className="py-24 bg-gray-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 overflow-hidden border border-border flex flex-col lg:flex-row">
            
            {/* Left side - Info */}
            <div className="lg:w-2/5 bg-primary p-10 md:p-12 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10"><CalendarDays className="w-48 h-48 text-white" /></div>
              <div className="relative z-10 h-full flex flex-col">
                <h3 className="text-3xl font-display font-bold mb-4 text-white">Agendar Cita</h3>
                <p className="text-white/80 text-lg mb-10">
                  Solicita una visita técnica. Nuestro equipo se pondrá en contacto para confirmar los detalles.
                </p>
                
                <div className="space-y-6 mt-auto">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h5 className="font-bold text-white">Diagnóstico Preciso</h5>
                      <p className="text-sm text-white/70">Evaluación en terreno</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h5 className="font-bold text-white">Garantía Elecdom</h5>
                      <p className="text-sm text-white/70">Trabajos certificados SEC</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right side - Form */}
            <div className="lg:w-3/5 p-10 md:p-12 bg-white">
              <h4 className="text-xl font-display font-bold text-gray-900 mb-6">Completa el formulario</h4>
              <Form {...bookingForm}>
                <form onSubmit={bookingForm.handleSubmit(onBookingSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={bookingForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Nombre completo</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej. Juan Pérez" className="h-11 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={bookingForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Teléfono</FormLabel>
                          <FormControl>
                            <Input placeholder="+56 9 1234 5678" className="h-11 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={bookingForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Correo electrónico</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="correo@ejemplo.com" className="h-11 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={bookingForm.control}
                      name="service"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Tipo de Servicio</FormLabel>
                          <select 
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                            {...field}
                          >
                            <option value="Eléctrico">Instalación / Reparación Eléctrica</option>
                            <option value="Climatización">Climatización (Aire Acondicionado)</option>
                            <option value="Mantención">Mantención General</option>
                            <option value="Otro">Otro</option>
                          </select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={bookingForm.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Dirección de la visita</FormLabel>
                        <FormControl>
                          <Input placeholder="Calle, Número, Comuna" className="h-11 bg-white border-gray-300 text-gray-900 placeholder:text-gray-400" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField
                      control={bookingForm.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Fecha preferida</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              min={today}
                              className="h-11 bg-white border-gray-300 text-gray-900"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={bookingForm.control}
                      name="time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Hora disponible</FormLabel>
                          {slotsLoading ? (
                            <div className="h-11 flex items-center gap-2 text-sm text-gray-500">
                              <Loader2 className="w-4 h-4 animate-spin" /> Cargando horarios...
                            </div>
                          ) : !watchedDate ? (
                            <div className="h-11 flex items-center text-sm text-gray-400">Selecciona primero una fecha</div>
                          ) : availableSlots.length === 0 ? (
                            <div className="h-11 flex items-center text-sm text-red-500">No hay horarios disponibles este día</div>
                          ) : (
                            <select
                              {...field}
                              className="flex h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                            >
                              {availableSlots.map((slot) => (
                                <option key={slot} value={slot}>{slot} hrs</option>
                              ))}
                            </select>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={bookingForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Comentarios o detalles (Opcional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe brevemente el problema o requerimiento..." 
                            className="min-h-[100px] bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 resize-none" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    size="lg" 
                    className="w-full h-13 text-base font-semibold bg-accent hover:bg-accent/90 text-white rounded-xl"
                    disabled={createAppointment.isPending}
                  >
                    {createAppointment.isPending ? "Agendando..." : "Solicitar Visita Técnica"}
                  </Button>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CONTACT SECTION */}
      <section id="contact" className="py-24 bg-white border-t border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-primary mb-4">¿Tienes otras dudas?</h2>
            <p className="text-muted-foreground text-lg">Escríbenos y te responderemos a la brevedad.</p>
          </div>

          <Form {...contactForm}>
            <form onSubmit={contactForm.handleSubmit(onContactSubmit)} className="space-y-6 bg-gray-50 p-8 rounded-2xl border border-gray-100 shadow-sm">
              
              {/* HONEYPOT - HIDDEN */}
              <FormField
                control={contactForm.control}
                name="honeypot"
                render={({ field }) => (
                  <FormItem className="hidden">
                    <FormControl><Input {...field} tabIndex={-1} autoComplete="off" /></FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={contactForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl><Input className="bg-white" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={contactForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Correo</FormLabel>
                      <FormControl><Input type="email" className="bg-white" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={contactForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono (Opcional)</FormLabel>
                    <FormControl><Input className="bg-white" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={contactForm.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mensaje</FormLabel>
                    <FormControl>
                      <Textarea className="min-h-[120px] bg-white resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full h-12"
                disabled={submitContact.isPending}
              >
                {submitContact.isPending ? "Enviando..." : "Enviar Mensaje"}
              </Button>
            </form>
          </Form>
        </div>
      </section>

    </PublicLayout>
  );
}
