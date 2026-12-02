import type { Role } from "@kampus/shared";
import { useNavigate } from "react-router";
import { errorMessage } from "../../api/client.ts";
import { useLogout } from "../../api/hooks.ts";
import { useToast } from "../ui/index.ts";
import { loginPath } from "./paths.ts";

/** Sair: o mesmo no menu lateral, na barra de cima e no perfil. */
export function useSignOut(role: Role) {
  const logout = useLogout();
  const navigate = useNavigate();
  const toast = useToast();
  return {
    isPending: logout.isPending,
    signOut: () =>
      logout.mutate(undefined, {
        onSuccess: () => {
          navigate(loginPath(role), { replace: true });
          toast({ title: "You're logged out", tone: "info" });
        },
        onError: (e) => toast({ title: "Couldn't log out", description: errorMessage(e), tone: "error" }),
      }),
  };
}
