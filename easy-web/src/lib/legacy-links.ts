/** Caminho equivalente a um link antigo no formato `/#/rota` (usado nos links enviados a clientes), ou null. */
export const legacyHashToPath = (hash: string): string | null => (hash.startsWith("#/") ? hash.slice(1) : null);

/**
 * Converte `/#/rota` em `/rota` antes de o roteador ler o endereço. Precisa rodar antes de criar o
 * roteador: ele lê a URL na criação e, se o hash ainda estiver lá, abriria a página errada.
 */
export const redirectLegacyHashLinks = () => {
  const path = legacyHashToPath(window.location.hash);
  if (path) window.history.replaceState(null, "", path);
};
