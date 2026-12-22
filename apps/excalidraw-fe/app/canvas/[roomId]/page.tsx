import RoomCanvas from '@/components/RoomCanvas';

const CanvasServer = async ({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ projectId?: string }>;
}) => {
  const { roomId } = await params;
  const { projectId } = await searchParams;
  return <RoomCanvas key={roomId} roomId={roomId} projectId={projectId} />;
};

export default CanvasServer;
