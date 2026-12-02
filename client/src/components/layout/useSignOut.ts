import type { Role } from "@kampus/shared";
import { useNavigate } from "react-router";
import { errorMessage } from "../../api/client.ts";
import { useLogout } from "../../api/hooks.ts";
import { useSubmitLock } from "../../lib/submitLock.ts";
import { useToast } from "../ui/index.ts";
import { loginPath } from "./paths.ts";

/** Sair: o mesmo no menu lateral, na barra de cima e no perfil. */
export function useSignOut(role: Role) {
  const logout = useLogout();
  const navigate = useNavigate();
  const toast = useToast();
  // Com a trava: num duplo clique o segundo pedido dava 401 e, às vezes, ficava-se na página sem sair.
  const lock = useSubmitLock();
  return {
    isPending: logout.isPending,
    signOut: () =>
      void lock(() =>
        logout.mutateAsync().then(
          () => {
            navigate(loginPath(role), { replace: true });
            toast({ title: "You're logged out", tone: "info" });
          },
          (e: unknown) => toast({ title: "Couldn't log out", description: errorMessage(e), tone: "error" }),
        ),
      ),
  };
}
