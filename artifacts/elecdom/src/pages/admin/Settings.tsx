import { useEffect } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { 
  useGetSettings, 
  useUpdateSettings,
  getGetSettingsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const settingsSchema = z.object({
  siteName: z.string().min(1, "Requerido"),
  seoTitle: z.string().min(1, "Requerido"),
  seoDescription: z.string().min(1, "Requerido"),
  seoKeywords: z.string().optional(),
  responseTime: z.string().min(1, "Requerido"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  socialFacebook: z.string().url().optional().or(z.literal("")),
  socialInstagram: z.string().url().optional().or(z.literal("")),
});

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateMutation = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      siteName: "", seoTitle: "", seoDescription: "", seoKeywords: "",
      responseTime: "", phone: "", email: "", address: "",
      socialFacebook: "", socialInstagram: ""
    }
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        siteName: settings.siteName,
        seoTitle: settings.seoTitle,
        seoDescription: settings.seoDescription,
        seoKeywords: settings.seoKeywords || "",
        responseTime: settings.responseTime,
        phone: settings.phone || "",
        email: settings.email || "",
        address: settings.address || "",
        socialFacebook: settings.socialFacebook || "",
        socialInstagram: settings.socialInstagram || ""
      });
    }
  }, [settings, form]);

  const onSubmit = (data: z.infer<typeof settingsSchema>) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "Configuración guardada exitosamente" });
      }
    });
  };

  if (isLoading) return <AdminLayout>Cargando...</AdminLayout>;

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-primary">Configuración</h1>
        <p className="text-muted-foreground mt-1">Gestiona la información pública y SEO del sitio web.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 max-w-4xl">
          
          <Card>
            <CardHeader>
              <CardTitle>SEO y General</CardTitle>
              <CardDescription>Información básica para buscadores y pestaña del navegador.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="siteName" render={({ field }) => (
                  <FormItem><FormLabel>Nombre del Sitio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="seoTitle" render={({ field }) => (
                  <FormItem><FormLabel>Título SEO</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="seoDescription" render={({ field }) => (
                <FormItem><FormLabel>Descripción SEO</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="seoKeywords" render={({ field }) => (
                <FormItem><FormLabel>Palabras Clave (Separadas por coma)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Información de Contacto Pública</CardTitle>
              <CardDescription>Estos datos se mostrarán en el pie de página y barra superior.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="responseTime" render={({ field }) => (
                <FormItem><FormLabel>Texto Tiempo de Respuesta (Ej. "Menos de 2 horas")</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem><FormLabel>Correo Público</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem><FormLabel>Dirección Física</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Redes Sociales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="socialFacebook" render={({ field }) => (
                <FormItem><FormLabel>URL Facebook</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="socialInstagram" render={({ field }) => (
                <FormItem><FormLabel>URL Instagram</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Button type="submit" size="lg" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? "Guardando..." : "Guardar Configuración"}
          </Button>
        </form>
      </Form>
    </AdminLayout>
  );
}
