import { getSessionUser } from "@/lib/auth";
import { getPublicSiteData } from "@/lib/public-data";
import { PublicWebsite } from "@/components/public/public-website";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const params = await searchParams;
  let previewDraft = false;

  if (params.preview === "draft") {
    const user = await getSessionUser();
    if (user?.role === "admin") {
      previewDraft = true;
    }
  }

  const data = await getPublicSiteData(previewDraft);

  return (
    <PublicWebsite
      siteConfig={data.siteConfig}
      sections={data.sections}
      notices={data.notices}
      classes={data.classes}
      subjects={data.subjects}
      teachers={data.teachers}
      videos={data.videos}
      gallery={data.gallery}
      testimonials={data.testimonials}
      isPreviewDraft={previewDraft}
    />
  );
}
