import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface UnsavedChangesGuardProps {
  /** Há alterações que ainda não foram salvas. */
  when: boolean;
  title?: string;
  description?: string;
}

/**
 * Avisa antes de perder alterações não salvas: ao clicar em qualquer link ou botão que muda de página
 * (menu, voltar, atalhos) abre uma confirmação, e ao fechar ou recarregar a aba o navegador pergunta.
 * Trocar só a query string ou o hash da mesma página não conta como sair.
 */
const UnsavedChangesGuard = ({
  when,
  title = "Sair sem salvar?",
  description = "Você tem alterações que ainda não foram salvas. Se sair agora, elas serão perdidas.",
}: UnsavedChangesGuardProps) => {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!when) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [when]);

  // Se as alterações foram salvas enquanto o aviso estava aberto, deixa a navegação seguir.
  useEffect(() => {
    if (blocker.state === "blocked" && !when) blocker.proceed();
  }, [blocker, when]);

  return (
    <AlertDialog open={blocker.state === "blocked" && when}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => blocker.reset?.()}>Continuar editando</AlertDialogCancel>
          <AlertDialogAction onClick={() => blocker.proceed?.()}>Sair sem salvar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default UnsavedChangesGuard;
