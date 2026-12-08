import { describe, expect, it } from "vitest";
import {
  CHAPTER_AD_PLACEMENTS,
  drawBanner,
  filterByPlacements,
  filterByTags,
  type AdBanner,
} from "./showcase";

function banner(nome: string, placement: AdBanner["placement"]): AdBanner {
  return {
    id: `${placement}-${nome}`,
    nome_interno: nome,
    placement,
    tipo_anuncio: "ad",
    plano: null,
    peso_sorteio: 10,
    codigo_html_mobile: `<img src="${nome}-m.png" />`,
    codigo_html_desktop: `<img src="${nome}-d.png" />`,
    link_url: null,
    image_mobile_url: null,
    image_desktop_url: null,
    ativo: true,
    created_at: "2026-12-08T00:00:00.000Z",
  };
}

describe("Anúncios nos capítulos da Biblioteca", () => {
  it("aceita os blocos de Chat e os in-feed", () => {
    expect(CHAPTER_AD_PLACEMENTS).toEqual(["html", "infeed"]);
  });

  it("mantém Chat e in-feed e descarta os banners da Home", () => {
    const rows = [
      banner("chat_uol", "html"),
      banner("feed_card", "infeed"),
      banner("home_topo", "home"),
    ];
    const kept = filterByPlacements(rows, CHAPTER_AD_PLACEMENTS).map((b) => b.nome_interno);
    expect(kept).toEqual(["chat_uol", "feed_card"]);
  });

  it("a Chatstory continua usando só os blocos de Chat", () => {
    const rows = [banner("chat_uol", "html"), banner("feed_card", "infeed")];
    const kept = filterByPlacements(rows, ["html"]).map((b) => b.nome_interno);
    expect(kept).toEqual(["chat_uol"]);
  });

  it("um marcador de capítulo com tag de in-feed sorteia o bloco in-feed", () => {
    const rows = [banner("chat_uol", "html"), banner("feed_card", "infeed")];
    const pool = filterByTags(filterByPlacements(rows, CHAPTER_AD_PLACEMENTS), ["feed_card"]);
    const chosen = drawBanner(pool, "free", "chatstory", null);
    expect(chosen?.nome_interno).toBe("feed_card");
    expect(chosen?.placement).toBe("infeed");
  });
});
