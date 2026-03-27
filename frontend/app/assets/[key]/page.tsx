import AssetDetailPage from "../../ui/AssetDetailPage";

export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <AssetDetailPage assetKey={key} />;
}
