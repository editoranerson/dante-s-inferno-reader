import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { EmbedFrame } from '@/components/showcase/EmbedFrame';
import {
  drawBanner,
  fetchActiveBanners,
  filterByPlacements,
  filterByTags,
  getLastShown,
  resolveUserPlan,
  setLastShown,
  useIsMobileDevice,
  type AdBanner,
  type AdPlacement,
} from '@/lib/showcase';

/** Por padrão, a Chatstory usa só os blocos de Chat Dante / Chatstory. */
const STORY_PLACEMENTS: AdPlacement[] = ['html'];

/**
 * Bloco <AdBlock /> da Chatstory: sorteia um banner entre as tags associadas
 * ao ponto da história, respeitando plano do usuário e sem repetir o último.
 */
export function StoryInsert({
  tags,
  sessionKey,
  placements = STORY_PLACEMENTS,
}: {
  tags: string[];
  sessionKey: string;
  placements?: AdPlacement[];
}) {
  const { profile } = useAuth();
  const isMobile = useIsMobileDevice();
  const plan = resolveUserPlan(profile);
  const [banner, setBanner] = useState<AdBanner | null>(null);

  useEffect(() => {
    let alive = true;
    fetchActiveBanners().then((rows) => {
      if (!alive) return;
      const pool = filterByTags(filterByPlacements(rows, placements), tags);
      const chosen = drawBanner(pool, plan, 'chatstory', getLastShown(sessionKey));
      if (chosen) setLastShown(sessionKey, chosen.id);
      setBanner(chosen);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, sessionKey, tags.join(','), placements.join(',')]);

  if (!banner) return null;
  const html = isMobile ? banner.codigo_html_mobile : banner.codigo_html_desktop;
  // O bloco in-feed é quadrado/vertical: no meio do texto ele fica mais estreito.
  const wrapperClass = banner.placement === 'infeed' ? 'mx-auto w-full max-w-[300px]' : 'w-full';

  return (
    <div className="my-4 w-full">
      <p className="mb-1 text-center text-[10px] uppercase tracking-widest text-grape-200/40">
        Publicidade
      </p>
      <div className={wrapperClass}>
        <EmbedFrame html={html} />
      </div>
    </div>
  );
}
