import { useParams } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import ProposalDetailView from "@/components/proposal/ProposalDetailView";

const PropostaDetalhes = () => {
  const { id } = useParams();

  if (!id) {
    return (
      <AdminLayout title="Detalhes da Proposta">
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          Proposta não informada.
        </p>
      </AdminLayout>
    );
  }

  return <ProposalDetailView key={id} proposalId={id} basePath="/propostas" backTo="/admin/propostas" />;
};

export default PropostaDetalhes;
