import { NextRequest, NextResponse } from "next/server";
import { modelStore } from "../../upload/route";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const model = modelStore.get(id);

  if (!model) {
    return NextResponse.json({ error: "Model not found" }, { status: 404 });
  }

  return NextResponse.json({
    id,
    name: model.name,
    modelUrl: model.modelUrl,
    usdzUrl: model.usdzUrl,
  });
}
