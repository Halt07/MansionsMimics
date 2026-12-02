import type { HuntReport as Report } from "@/data/huntReportData";

/**
 * The end-of-hunt report: a notice, verse or bit of gossip, pinned to a plank wall. At the Tear in
 * Time it's carved into a cracked stone tablet propped against a cave wall instead (sooty, if the
 * volcano erupted); at the Long After it's a museum placard on a gallery wall. Pulled out of the
 * Burning Gull's fire it's charred (sooty, edges burned), and if the fire burned the mimic up, the
 * page is still alight: flames flicker round its edges.
 */
export default function HuntReport({ report }: { report: Report }) {
  const isNotice = report.kind === "incident" || report.kind === "missing";
  const stone = report.material === "stone";
  const placard = report.material === "placard";
  const paper = !stone && !placard;
  return (
    <figure
      className={`report-wall${stone ? " report-wall--cave" : placard ? " report-wall--museum" : ""}`}
      data-aflame={report.aflame || undefined}
      aria-label={`${report.heading}: ${report.title}`}
    >
      <div className="report-shadow">
        <article
          className={`report-paper report-paper--${report.kind}${stone ? " report-paper--stone" : placard ? " report-paper--placard" : ""}`}
          data-scorched={report.scorched || undefined}
          data-charred={report.charred || undefined}
        >
          {/* Paper is nailed up; a stone slab just leans; a placard hangs in its frame */}
          {paper && <span className="report-nail report-nail--left" aria-hidden />}
          {paper && isNotice && <span className="report-nail report-nail--right" aria-hidden />}
          {stone && <span className="report-crack" aria-hidden />}

          <p className="report-heading">{report.heading}</p>
          <h3 className="report-title">{report.title}</h3>
          {report.subtitle && <p className="report-subtitle">{report.subtitle}</p>}
          {isNotice && <div className="report-rule" aria-hidden />}

          {report.fields.length > 0 && (
            <dl className="report-fields">
              {report.fields.map(f => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {report.quote && (
            <blockquote className="report-quote">
              “{report.quote.text}”
              <footer>— {stone ? `${report.quote.by} say` : placard ? `recorded from ${report.quote.by}` : `statement of ${report.quote.by}`}</footer>
            </blockquote>
          )}

          <div className={report.kind === "verse" ? "report-verse" : "report-body"}>
            {report.body.map((p, i) => <p key={i}>{p}</p>)}
          </div>

          {report.signoff && (
            <div className="report-signoff">
              <span>{report.signoff}</span>
              {isNotice && paper && (
                // The Guild's "G", or another device pressed into the wax (an emoji, tinted to match: see .report-seal--emblem)
                <span className={`report-seal${report.seal ? " report-seal--emblem" : ""}`} aria-hidden>{report.seal ?? "G"}</span>
              )}
            </div>
          )}

          {report.stamp && <span className="report-stamp">{report.stamp}</span>}
        </article>
        {/* Still burning: flames licking up the bottom and sides (outside the page, so its torn edge doesn't clip them) */}
        {report.aflame && <span className="report-blaze" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>}
      </div>
      <figcaption className="report-caption">{report.postedAt}</figcaption>
    </figure>
  );
}
