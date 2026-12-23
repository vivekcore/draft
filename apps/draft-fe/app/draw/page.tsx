import { redirect } from 'next/navigation';
import LocalCanvas from '@/components/local-canvas';

const page = async ({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) => {
  const { projectId } = await searchParams;
  if (!projectId) redirect('/workspace');
  return <LocalCanvas key={projectId} projectId={projectId} />;
};

export default page;
