import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { BLOGS } from "./BLOGS";

export default function RelatedArticles({ currentSlug }) {
  const scrollRef = useRef(null);

  const current = BLOGS.find((b) => b.slug === currentSlug);
  const pool = BLOGS.filter((b) => b.slug !== currentSlug);
  const sameTag = current ? pool.filter((b) => b.tag === current.tag) : [];
  const rest = pool.filter((b) => !sameTag.includes(b));

  // ALL blogs, same-tag ones first — no slice/limit
  const related = [...sameTag, ...rest];

  const scroll = (dir) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  if (related.length === 0) return null;

  return (
    <section
      style={{
        maxWidth: 900,
        margin: "0 auto 96px",
        padding: "0 24px",
        background: "#ffffff",
      }}
    >
      <h2
        style={{
          fontSize: 26,
          fontWeight: 800,
          marginBottom: 8,
          color: "#1a1a2e",
        }}
      >
        More Articles from Byposs
      </h2>
      <p style={{ fontSize: 14, color: "rgba(0,0,0,0.45)", marginBottom: 20 }}>
        {related.length} articles
      </p>

      <div style={{ position: "relative" }}>
        <button
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          style={{
            position: "absolute",
            left: -18,
            top: "38%",
            zIndex: 2,
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: "1px solid rgba(0,0,0,0.1)",
            background: "#fff",
            boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#1a1a2e",
          }}
        >
          <LeftOutlined />
        </button>

        <div
          ref={scrollRef}
          className="related-articles-scroll"
          style={{
            display: "flex",
            gap: 20,
            overflowX: "auto",
            scrollSnapType: "x mandatory",
            paddingBottom: 4,
            scrollbarWidth: "none",
          }}
        >
          {related.map((blog) => (
            <Link
              key={blog.slug}
              to={`/blogs/${blog.slug}`}
              style={{
                flex: "0 0 300px",
                scrollSnapAlign: "start",
                textDecoration: "none",
                borderRadius: 14,
                overflow: "hidden",
                border: "1px solid rgba(0,0,0,0.08)",
                background: "#ffffff",
                boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: 170,
                  position: "relative",
                  overflow: "hidden",
                  background: "#f2f0fb",
                }}
              >
                {blog.img ? (
                  <img
                    src={blog.img}
                    alt=""
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: -1,
                  }}
                >
                  <span style={{ fontSize: 32, opacity: 0.3 }}>📄</span>
                </div>
              </div>

              <div style={{ padding: "14px 16px" }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#8c52ff",
                    textTransform: "uppercase",
                    letterSpacing: 0.4,
                  }}
                >
                  {blog.tag}
                </span>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    lineHeight: 1.4,
                    color: "#1a1a2e",
                    marginTop: 6,
                  }}
                >
                  {blog.title}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <button
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          style={{
            position: "absolute",
            right: -18,
            top: "38%",
            zIndex: 2,
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: "1px solid rgba(0,0,0,0.1)",
            background: "#fff",
            boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#1a1a2e",
          }}
        >
          <RightOutlined />
        </button>
      </div>

      <style>{`
        .related-articles-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}