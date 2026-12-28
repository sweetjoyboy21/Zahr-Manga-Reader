"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Comic,
  Chapter,
  Provider,
  getComics,
  searchComics,
  getComicDetail,
  getChapter,
  getImage,
  getChapters,
} from "@/lib/api";

type View = "home" | "detail" | "reader";

const providers: { id: Provider; name: string }[] = [
  { id: "komiku", name: "Komiku" },
  { id: "komikindo", name: "Komikindo" },
  { id: "doujindesu", name: "Doujindesu" },
];

export default function Home() {
  const [provider, setProvider] = useState<Provider>("komiku");
  const [view, setView] = useState<View>("home");
  const [category, setCategory] = useState<"latest" | "popular">("latest");
  const [comics, setComics] = useState<Comic[]>([]);
  const [selected, setSelected] = useState<Comic | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [readingMode, setReadingMode] = useState<"vertical" | "single">("vertical");

  const loadCatalog = useCallback(async (
    currentProvider: Provider,
    currentCategory: "latest" | "popular"
  ) => {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const result = await getComics(currentProvider, currentCategory);
      setComics(result);
      if (!result.length) {
        setNotice("Belum ada data yang dikembalikan API untuk kategori ini.");
      }
    } catch (err) {
      setComics([]);
      setError(err instanceof Error ? err.message : "Gagal mengambil katalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog(provider, category);
  }, [provider, category, loadCatalog]);

  useEffect(() => {
    try {
      setBookmarks(JSON.parse(localStorage.getItem("zahr-bookmarks") || "[]"));
      setHistory(JSON.parse(localStorage.getItem("zahr-history") || "[]"));
    } catch {
      setBookmarks([]);
      setHistory([]);
    }
  }, []);

  function saveBookmarks(next: string[]) {
    setBookmarks(next);
    localStorage.setItem("zahr-bookmarks", JSON.stringify(next));
  }

  function toggleBookmark(comic: Comic) {
    const key = `${provider}:${comic.slug}`;
    saveBookmarks(
      bookmarks.includes(key)
        ? bookmarks.filter((item) => item !== key)
        : [...bookmarks, key]
    );
  }

  async function openDetail(comic: Comic) {
    setSelected(comic);
    setView("detail");
    setLoading(true);
    setError("");
    try {
      const detail = await getComicDetail(provider, comic.slug);
      setSelected({ ...comic, ...detail });
      setChapters(getChapters(detail));
    } catch (err) {
      setChapters(getChapters(comic));
      setError(err instanceof Error ? err.message : "Gagal mengambil detail manga.");
    } finally {
      setLoading(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function openChapter(chapter: Chapter) {
    setActiveChapter(chapter);
    setPages([]);
    setView("reader");
    setLoading(true);
    setError("");
    try {
      const result = await getChapter(provider, chapter.slug);
      setPages(result.images);
      const key = `${provider}:${chapter.slug}`;
      const next = [key, ...history.filter((item) => item !== key)].slice(0, 50);
      setHistory(next);
      localStorage.setItem("zahr-history", JSON.stringify(next));
      if (!result.images.length) {
        setNotice("Chapter berhasil diminta, tetapi API belum mengembalikan URL gambar yang dikenali.");
      } else {
        setNotice("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuka chapter.");
    } finally {
      setLoading(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      loadCatalog(provider, category);
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    setView("home");
    try {
      const result = await searchComics(provider, query.trim());
      setComics(result);
      if (!result.length) setNotice("Manga tidak ditemukan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pencarian gagal.");
    } finally {
      setLoading(false);
    }
  }

  function backHome() {
    setView("home");
    setSelected(null);
    setActiveChapter(null);
    setPages([]);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const currentKey = selected ? `${provider}:${selected.slug}` : "";
  const isBookmarked = bookmarks.includes(currentKey);

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={backHome}>
          <span className="brand-mark">Z</span>
          <span>ZAHR<span className="brand-accent">MANGA</span></span>
        </button>
        <nav>
          <button onClick={backHome}>Beranda</button>
          <a href="#catalog" onClick={() => setView("home")}>Jelajahi</a>
          <a href="#footer">Tentang</a>
        </nav>
        <span className="top-tag">MANGA READER</span>
      </header>

      {view === "home" && (
        <>
          <section className="hero">
            <div className="hero-glow" />
            <div className="hero-content">
              <span className="eyebrow"><span className="live-dot" /> YOUR DAILY MANGA DESTINATION</span>
              <h1>Dunia manga,<br /><span>tanpa batas.</span></h1>
              <p>Temukan cerita favoritmu. Jelajahi manga terbaru dan baca chapter pilihanmu dalam satu tempat.</p>
              <form className="searchbar" onSubmit={handleSearch}>
                <span className="search-icon">⌕</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari judul manga..."
                  aria-label="Cari manga"
                />
                <button type="submit">Cari Manga</button>
              </form>
              <div className="hero-meta">
                <span>✦ Manga terbaru</span>
                <span>✦ Banyak provider</span>
                <span>✦ Reader responsif</span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-ring ring-one" />
              <div className="art-ring ring-two" />
              <div className="art-card art-card-back">漫画</div>
              <div className="art-card art-card-front"><span>ZAHR</span><strong>読</strong><small>READ YOUR STORY</small></div>
              <div className="art-star star-one">✳</div>
              <div className="art-star star-two">✦</div>
            </div>
          </section>

          <section className="catalog-section" id="catalog">
            <div className="section-heading">
              <div>
                <span className="eyebrow">DISCOVER YOUR NEXT STORY</span>
                <h2>Jelajahi <span>manga</span></h2>
              </div>
              <div className="provider-switch">
                {providers.map((item) => (
                  <button
                    key={item.id}
                    className={provider === item.id ? "active" : ""}
                    onClick={() => { setProvider(item.id); setQuery(""); }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="catalog-toolbar">
              <div className="tabs">
                <button className={category === "latest" ? "selected" : ""} onClick={() => setCategory("latest")}>Terbaru</button>
                <button className={category === "popular" ? "selected" : ""} onClick={() => setCategory("popular")}>Populer</button>
              </div>
              <span className="result-count">{comics.length} judul ditemukan</span>
            </div>

            {error && <div className="message error">{error}</div>}
            {notice && <div className="message">{notice}</div>}
            {loading && <div className="loading-state"><span className="spinner" /> Memuat manga...</div>}

            {!loading && comics.length > 0 && (
              <div className="comic-grid">
                {comics.map((comic, index) => (
                  <article className="comic-card" key={`${comic.slug}-${index}`}>
                    <button className="cover-button" onClick={() => openDetail(comic)} aria-label={`Buka ${comic.title}`}>
                      {getImage(comic) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={getImage(comic)} alt={comic.title} loading="lazy" />
                      ) : <div className="cover-placeholder">漫画</div>}
                      <span className="cover-overlay">LIHAT DETAIL ↗</span>
                    </button>
                    <div className="comic-info">
                      <button className="comic-title" onClick={() => openDetail(comic)}>{comic.title}</button>
                      <div className="comic-meta">
                        <span>{comic.type || "Manga"}</span>
                        <span>{comic.status || comic.latestChapter || "Lihat detail"}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {!loading && comics.length === 0 && !error && (
              <div className="empty-state"><span>◈</span><h3>Belum ada manga</h3><p>Coba provider atau kategori lainnya.</p></div>
            )}
          </section>
        </>
      )}

      {view === "detail" && selected && (
        <section className="detail-section">
          <button className="back-button" onClick={backHome}>← Kembali ke katalog</button>
          <div className="detail-layout">
            <div className="detail-cover">
              {getImage(selected) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={getImage(selected)} alt={selected.title} />
              ) : <div className="cover-placeholder">漫画</div>}
            </div>
            <div className="detail-content">
              <span className="eyebrow">MANGA INFORMATION · {provider.toUpperCase()}</span>
              <h1>{selected.title}</h1>
              <div className="detail-tags">
                {selected.type && <span>{selected.type}</span>}
                {selected.status && <span>{selected.status}</span>}
                {selected.rating && <span>★ {selected.rating}</span>}
              </div>
              <p className="synopsis">{selected.description || "Sinopsis belum tersedia dari provider."}</p>
              <div className="detail-actions">
                <button className="primary-button" onClick={() => chapters[0] && openChapter(chapters[0])} disabled={!chapters.length}>
                  ▶ Mulai Baca
                </button>
                <button className="secondary-button" onClick={() => toggleBookmark(selected)}>
                  {isBookmarked ? "♥ Tersimpan" : "♡ Bookmark"}
                </button>
              </div>
              <div className="chapter-heading">
                <h2>Daftar Chapter</h2>
                <span>{chapters.length} chapter</span>
              </div>
              {loading && <div className="loading-state"><span className="spinner" /> Memuat detail...</div>}
              {chapters.length > 0 ? (
                <div className="chapter-list">
                  {chapters.map((chapter, index) => (
                    <button key={`${chapter.slug}-${index}`} onClick={() => openChapter(chapter)}>
                      <span>{chapter.title}</span><span>→</span>
                    </button>
                  ))}
                </div>
              ) : !loading && (
                <div className="message">Daftar chapter belum tersedia pada respons API ini.</div>
              )}
              {error && <div className="message error">{error}</div>}
            </div>
          </div>
        </section>
      )}

      {view === "reader" && (
        <section className="reader-section">
          <div className="reader-toolbar">
            <button className="back-button" onClick={() => setView("detail")}>← Detail manga</button>
            <div className="reader-title">
              <strong>{selected?.title}</strong>
              <span>{activeChapter?.title}</span>
            </div>
            <select value={readingMode} onChange={(event) => setReadingMode(event.target.value as "vertical" | "single")} aria-label="Mode membaca">
              <option value="vertical">Scroll vertikal</option>
              <option value="single">Satu halaman</option>
            </select>
          </div>
          {error && <div className="message error">{error}</div>}
          {notice && <div className="message">{notice}</div>}
          {loading && <div className="loading-state"><span className="spinner" /> Memuat halaman chapter...</div>}
          {!loading && pages.length > 0 && (
            <div className={`reader-pages ${readingMode}`}>
              {pages.map((src, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${src}-${index}`} src={src} alt={`Halaman ${index + 1}`} loading={index > 2 ? "lazy" : "eager"} />
              ))}
            </div>
          )}
          {!loading && !pages.length && !error && (
            <div className="empty-state"><span>▤</span><h3>Halaman belum tersedia</h3><p>Periksa dukungan parser gambar dari provider API.</p></div>
          )}
          <div className="reader-bottom">
            <button className="secondary-button" onClick={() => {
              const index = chapters.findIndex((item) => item.slug === activeChapter?.slug);
              if (index > 0) openChapter(chapters[index - 1]);
            }}>← Chapter sebelumnya</button>
            <button className="primary-button" onClick={() => {
              const index = chapters.findIndex((item) => item.slug === activeChapter?.slug);
              if (index >= 0 && index < chapters.length - 1) openChapter(chapters[index + 1]);
            }}>Chapter berikutnya →</button>
          </div>
        </section>
      )}

      <footer id="footer">
        <div className="footer-brand"><span className="brand-mark">Z</span> ZAHR<span className="brand-accent">MANGA</span></div>
        <p>Tempat menemukan cerita dan petualangan manga favoritmu.</p>
        <span className="footer-copy">© {new Date().getFullYear()} Zahr Manga Reader. Powered by Zahr Comic API.</span>
      </footer>
    </main>
  );
}
