import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, hasValue } from "@/lib/catalog";
import { canManagePricing } from "@/lib/roles";

/**
 * Só Comercial e Admin veem valores (lista de permissão, igual à API). O backend
 * também omite os campos de valor, então o valor só aparece se o papel permitir
 * E o campo tiver vindo na resposta.
 */
export const useCanSeePrices = () => {
  const { session } = useAuth();
  const canSeePrices = canManagePricing(session?.user.role);

  const money = (value: number | null | undefined): string | null =>
    canSeePrices && hasValue(value) ? formatCurrency(value) : null;

  return { canSeePrices, money };
};
