import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isAdmin } from "@/lib/roles";

interface AuditHistoryLinkProps {
  entityName: string;
  entityId: string;
  className?: string;
}

const AuditHistoryLink = ({ entityName, entityId, className }: AuditHistoryLinkProps) => {
  const { session } = useAuth();

  if (!isAdmin(session?.user.role)) {
    return null;
  }

  return (
    <Link
      to={`/admin/historico?entityName=${entityName}&entityId=${entityId}`}
      className={
        className ??
        "flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      }
    >
      <History className="h-3.5 w-3.5" />
      Ver histórico
    </Link>
  );
};

export default AuditHistoryLink;
