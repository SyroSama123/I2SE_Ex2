import { blockDirection, documentDirection, splitBidi } from "./bidi.js";

// Short terms like O(n log n) stay on one line; longer runs may still wrap.
const MAX_UNBROKEN_TERM = 28;

function BidiText({ as: Tag = "p", text, direction }) {
  const dir = blockDirection(text, direction);

  return (
    <Tag dir={dir}>
      {splitBidi(text, dir).map((part, index) =>
        part.dir ? (
          <bdi
            key={index}
            dir={part.dir}
            className={part.text.length <= MAX_UNBROKEN_TERM ? "bidi-term" : undefined}
          >
            {part.text}
          </bdi>
        ) : (
          part.text
        )
      )}
    </Tag>
  );
}

function allText(summary) {
  return [
    summary.overview,
    ...(summary.keyPoints ?? []),
    ...(summary.definitions ?? []).flatMap((item) => [item.term, item.definition]),
    ...(summary.sections ?? []).flatMap((item) => [item.title, item.summary]),
    ...(summary.studyPoints ?? []),
  ];
}

function PointList({ title, points, direction }) {
  if (!points?.length) return null;

  return (
    <div className="summary-section">
      <h4>{title}</h4>
      <ul>
        {points.map((point, index) => (
          <BidiText as="li" key={index} text={point} direction={direction} />
        ))}
      </ul>
    </div>
  );
}

export default function LectureSummary({ summary }) {
  const direction = documentDirection(allText(summary));

  return (
    <div className="recording-summary" dir={direction}>
      {summary.overview && (
        <div className="summary-section">
          <h4>Overview</h4>
          <BidiText text={summary.overview} direction={direction} />
        </div>
      )}

      <PointList title="Key points" points={summary.keyPoints} direction={direction} />

      {summary.definitions?.length > 0 && (
        <div className="summary-section">
          <h4>Definitions</h4>
          {summary.definitions.map((item, index) => (
            <div className="summary-definition" key={index}>
              {/* A term follows the summary's alignment even if it's in English. */}
              <b><bdi>{item.term}</bdi></b>
              <BidiText text={item.definition} direction={direction} />
            </div>
          ))}
        </div>
      )}

      {summary.sections?.length > 0 && (
        <div className="summary-section">
          <h4>Lecture sections</h4>
          <div className="summary-timeline">
            {summary.sections.map((section, index) => (
              <div className="summary-timeline-item" key={index}>
                <span className="timeline-time" dir="ltr">
                  {section.timestamp || "—"}
                </span>
                <div>
                  <BidiText as="b" text={section.title} direction={direction} />
                  <BidiText text={section.summary} direction={direction} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <PointList title="Study points" points={summary.studyPoints} direction={direction} />
    </div>
  );
}
