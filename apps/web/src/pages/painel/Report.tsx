// Relatório do bimestre (para a coordenação e as famílias): uma página para imprimir ou
// salvar em PDF, com a frase-resumo da escola, adesão, evolução e cobertura da BNCC.
import { useSearchParams } from 'react-router';
import { PrintButton } from '../../components/learning';
import { PageHeader } from '../../components/ui';
import { SchoolLearning } from './SchoolLearning';
import { FileText } from 'lucide-react';

export function Report() {
  const [params] = useSearchParams();
  const org = params.get('org');
  if (!org)
    return (
      <p className="font-semibold text-muted">
        Abra o relatório pelo botão “Relatório do bimestre” na visão da escola.
      </p>
    );
  const today = new Date().toLocaleDateString('pt-BR');
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <PageHeader
        icon={<FileText size={28} />}
        title="Relatório do bimestre"
        sub={`GuaráGames · gerado em ${today}`}
        actions={<PrintButton />}
      />
      <SchoolLearning orgId={org} manage={false} />
    </div>
  );
}
