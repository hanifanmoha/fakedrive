import DriveView from "./DriveView";
import { MAX_FILE_SIZE_MB } from "@/lib/mongo";

export default async function DrivePage({
  params,
}: {
  params: Promise<{ driveId: string }>;
}) {
  const { driveId } = await params;
  return (
    <DriveView
      driveId={driveId.toLowerCase()}
      valid={/^[a-z0-9]{8}$/i.test(driveId)}
      maxFileSizeMb={MAX_FILE_SIZE_MB}
    />
  );
}
