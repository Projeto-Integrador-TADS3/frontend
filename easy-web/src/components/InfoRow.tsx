/** Rótulo + valor em cards de detalhe (proposta, cliente). Valor vazio vira "-". */
const InfoRow = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="break-words text-sm font-medium">{value || "-"}</dd>
  </div>
);

export default InfoRow;
