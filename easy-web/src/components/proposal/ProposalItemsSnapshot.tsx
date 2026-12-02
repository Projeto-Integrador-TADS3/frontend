import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCanSeePrices } from "@/hooks/use-can-see-prices";
import { formatHours, getServiceTypeLabel, ProposalItemDto } from "@/lib/catalog";
import NatelBadge from "@/components/proposal/NatelBadge";

const HtmlBlock = ({ html }: { html: string }) => (
  <div
    className="prose prose-sm max-w-none text-sm text-foreground"
    dangerouslySetInnerHTML={{ __html: html }}
  />
);

const Expandable = ({ label, html }: { label: string; html: string }) => {
  const [open, setOpen] = useState(false);
  if (!html) return null;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        {label}
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-border bg-background p-3">
          <HtmlBlock html={html} />
        </div>
      )}
    </div>
  );
};

const ItemCard = ({ item, index }: { item: ProposalItemDto; index: number }) => {
  const { canSeePrices, money } = useCanSeePrices();
  const subtotal = money(item.subtotal);

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Item {index + 1}
          </p>
          <h3 className="font-heading text-base font-semibold">
            {[item.equipmentName, item.equipmentModel].filter(Boolean).join(" - ")}
          </h3>
          <p className="text-xs text-muted-foreground">
            {item.manufacturerName || "Fabricante não informado"}
            {item.equipmentVersion ? ` · cadastro v${item.equipmentVersion}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{item.equipmentQuantity} equip.</Badge>
          <Badge variant="outline">{item.sampleQuantity} amostras</Badge>
        </div>
      </div>

      <div className="grid gap-4 text-sm md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Tecnologia</p>
          <p className="font-semibold">{item.technologyName || "-"}</p>
          <Expandable label="Escopo da tecnologia" html={item.technologyDescription} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Horas dos serviços</p>
          <p className="text-sm">
            Engenheiro: {formatHours(item.engineerHours)} · Técnico:{" "}
            {formatHours(item.technicianHours)}
          </p>
          {/* Propostas antigas guardam a análise crítica, que deixou de existir no cadastro. */}
          {item.criticalAnalysisTitle && (
            <>
              <p className="pt-1 text-xs text-muted-foreground">
                Análise crítica (proposta antiga)
                {item.criticalAnalysisVersion ? ` · v${item.criticalAnalysisVersion}` : ""}
              </p>
              <p className="font-semibold">{item.criticalAnalysisTitle}</p>
              <Expandable label="Conteúdo da análise" html={item.criticalAnalysisContent} />
            </>
          )}
        </div>
        {item.requirement && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Requisito</p>
            <p>{item.requirement}</p>
          </div>
        )}
        {item.scope && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Escopo</p>
            <Expandable label="Ver escopo" html={item.scope} />
          </div>
        )}
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="pb-2 pr-4">Serviço</th>
              <th className="pb-2 pr-4">Tipo</th>
              <th className="pb-2 pr-4">Prazo</th>
              <th className="pb-2 pr-4">Horas por função</th>
              {canSeePrices && <th className="pb-2 pr-4 text-right">Unitário</th>}
              {canSeePrices && <th className="pb-2 text-right">Total</th>}
            </tr>
          </thead>
          <tbody>
            {item.services.map((service) => (
              <tr key={service.id} className="border-b border-border last:border-0 align-top">
                <td className="py-3 pr-4 font-medium">
                  {service.description}
                  <NatelBadge classification={service.classification} className="ml-2 align-middle" />
                </td>
                <td className="py-3 pr-4 text-muted-foreground">
                  {getServiceTypeLabel(service.type)}
                </td>
                <td className="py-3 pr-4 text-muted-foreground">{service.deadlineDays} dias</td>
                <td className="py-3 pr-4 text-xs text-muted-foreground">
                  {service.roleHours.length === 0
                    ? "-"
                    : service.roleHours.map((roleHour) => (
                        <div key={roleHour.role}>
                          {roleHour.role}: {formatHours(roleHour.hours)}
                          {money(roleHour.hourlyRate) ? ` × ${money(roleHour.hourlyRate)}/h` : ""}
                        </div>
                      ))}
                </td>
                {canSeePrices && (
                  <td className="py-3 pr-4 text-right">{money(service.unitPrice) ?? ""}</td>
                )}
                {canSeePrices && (
                  <td className="py-3 text-right font-semibold">{money(service.lineTotal) ?? ""}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {subtotal && (
        <div className="mt-3 flex justify-end gap-3 border-t border-border pt-3 text-sm">
          <span className="text-muted-foreground">Subtotal do item</span>
          <span className="font-semibold">{subtotal}</span>
        </div>
      )}
    </div>
  );
};

const ProposalItemsSnapshot = ({ items }: { items: ProposalItemDto[] }) => {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        Nenhum item nesta revisão.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <ItemCard key={item.id} item={item} index={index} />
      ))}
    </div>
  );
};

export default ProposalItemsSnapshot;
