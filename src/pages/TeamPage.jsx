import { Navigate, useNavigate, useParams } from 'react-router-dom';
import CoreTeam from '@/components/team/CoreTeam';
import Faculty from '@/components/Faculty';
import Footer from '@/components/Footer';
import { Heading } from '@/components/Section';
import { useContent } from '@/lib/content';

export default function TeamPage() {
  const { year } = useParams();
  const { teams } = useContent();
  const navigate = useNavigate();
  // An old or mistyped year leads to the newest team.
  if (year && !teams.some((t) => t.label === year)) return <Navigate to="/team" replace />;
  return (
    <>
      <div className="pt-24">
        <h1 className="sr-only">The people behind Nexora</h1>
        <Faculty />
        <section id="core-team" className="quiet-circuit scroll-mt-20 pb-20 pt-16">
          <div className="shell">
            <Heading title="Core Team" intro={teams.length > 1 ? 'Use the arrows to look back at the teams that built Nexora.' : undefined} />
            <CoreTeam year={year} onYear={(label) => navigate(`/team/${encodeURIComponent(label)}`, { replace: true, state: { keepScroll: true } })} />
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
