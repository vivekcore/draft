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
  const wsUrl =
    process.env.WS_BACKEND_URL?.trim() ||
    process.env.NEXT_PUBLIC_WS_URL?.trim() ||
    undefined;
  return (
    <RoomCanvas key={roomId} roomId={roomId} projectId={projectId} wsUrl={wsUrl} />
  );
};

export default CanvasServer;
