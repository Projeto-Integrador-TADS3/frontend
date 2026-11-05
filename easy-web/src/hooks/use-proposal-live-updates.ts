import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  HttpTransportType,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { getStoredSession } from "@/lib/auth";
import type { ProposalChangedEvent } from "@/lib/catalog";
import { queryKeys } from "@/lib/query-keys";

const HUB_URL = `${import.meta.env.VITE_API_URL ?? ""}/hubs/proposals`;

/**
 * Connects to the proposals SignalR hub and invalidates the affected react-query
 * caches whenever a proposal changes. Mount once for authenticated users.
 */
export const useProposalLiveUpdates = (enabled: boolean) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => getStoredSession()?.token ?? "",
        withCredentials: false,
        transport:
          HttpTransportType.WebSockets |
          HttpTransportType.ServerSentEvents |
          HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    // Chaves são prefixos: ["proposals"] cobre a lista paginada e ["dashboard"] cobre os
    // painéis por perfil. Revisões compartilham o código, então detalhes e listas de
    // revisões também são invalidados.
    const invalidateProposalData = (clientId?: string) => {
      for (const queryKey of [
        queryKeys.proposals,
        queryKeys.dashboard,
        queryKeys.proposalRoot,
        queryKeys.proposalRevisionsRoot,
      ]) {
        queryClient.invalidateQueries({ queryKey });
      }
      queryClient.invalidateQueries({
        queryKey: clientId ? queryKeys.clientOverview(clientId) : queryKeys.clientOverviewRoot,
      });
    };

    connection.on("proposalChanged", (event: ProposalChangedEvent) =>
      invalidateProposalData(event?.clientId),
    );

    connection.on("proposalLockChanged", () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.proposalRoot });
      queryClient.invalidateQueries({ queryKey: queryKeys.proposals });
    });

    // Depois de reconectar, eventos podem ter sido perdidos: atualiza tudo.
    connection.onreconnected(() => invalidateProposalData());

    let disposed = false;
    const start = connection.start().catch(() => {
      // Hub unavailable: screens fall back to refetchInterval polling.
    });

    return () => {
      disposed = true;
      void start.finally(() => {
        if (disposed && connection.state !== HubConnectionState.Disconnected) {
          void connection.stop();
        }
      });
    };
  }, [enabled, queryClient]);
};
