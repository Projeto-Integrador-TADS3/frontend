import { useCallback, useEffect, useRef, useState } from "react";
import {
  acquireProposalLock,
  ProposalEditLockDto,
  ProposalLockedError,
  releaseProposalLock,
} from "@/lib/catalog";

/**
 * Trava de edição de uma proposta: `acquire` assume a edição, a trava é renovada
 * enquanto estiver ativa e é liberada ao fechar, ao desmontar ou ao sair da página.
 */
export const useProposalEditLock = (proposalId: string) => {
  const [lock, setLock] = useState<ProposalEditLockDto | null>(null);
  const [lostMessage, setLostMessage] = useState("");
  const heldRef = useRef(false);

  const acquire = useCallback(
    async (force = false) => {
      const acquired = await acquireProposalLock(proposalId, force);
      heldRef.current = true;
      setLostMessage("");
      setLock(acquired);
      return acquired;
    },
    [proposalId],
  );

  const release = useCallback(() => {
    setLock(null);
    if (!heldRef.current) return;
    heldRef.current = false;
    void releaseProposalLock(proposalId);
  }, [proposalId]);

  /** Para quando o servidor já liberou a trava (revisão salva). */
  const forget = useCallback(() => {
    heldRef.current = false;
    setLock(null);
  }, []);

  useEffect(() => {
    if (!lock) return;
    const renewEvery = Math.max(5, Math.floor(lock.leaseSeconds / 3)) * 1000;
    const timer = window.setTimeout(() => {
      acquireProposalLock(proposalId)
        .then(setLock)
        .catch((error) => {
          if (error instanceof ProposalLockedError) {
            heldRef.current = false;
            setLock(null);
            setLostMessage(error.message);
          } else {
            setLock((current) => (current ? { ...current } : current));
          }
        });
    }, renewEvery);
    return () => window.clearTimeout(timer);
  }, [lock, proposalId]);

  useEffect(() => {
    const onPageHide = () => {
      if (heldRef.current) void releaseProposalLock(proposalId, { keepalive: true });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (heldRef.current) {
        heldRef.current = false;
        void releaseProposalLock(proposalId);
      }
    };
  }, [proposalId]);

  return { lock, lostMessage, acquire, release, forget };
};
