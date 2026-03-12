import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getAdminMe, 
  adminLogin, 
  adminLogout,
  getGetAdminMeQueryKey,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export function useAuth() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: user, isLoading, error } = useQuery({
    queryKey: getGetAdminMeQueryKey(),
    queryFn: () => getAdminMe(),
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) =>
      adminLogin({ username, password }),
    onSuccess: (data) => {
      if (data.success) {
        queryClient.setQueryData(getGetAdminMeQueryKey(), data.user);
        toast({
          title: "Bienvenido",
          description: "Has iniciado sesión correctamente.",
        });
        setLocation("/admin");
      }
    },
    onError: (err: any) => {
      toast({
        title: "Error de autenticación",
        description: err.message || "Usuario o contraseña incorrectos.",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: adminLogout,
    onSuccess: () => {
      queryClient.setQueryData(getGetAdminMeQueryKey(), null);
      queryClient.clear();
      setLocation("/admin/login");
      toast({
        title: "Sesión cerrada",
        description: "Has cerrado sesión correctamente.",
      });
    },
  });

  return {
    user,
    isLoading,
    error,
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
