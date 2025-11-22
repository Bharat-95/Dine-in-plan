// components/CustomGantt.jsx
"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import html2canvas from "html2canvas";
import "../public/styles/custom-gantt.css";

const isoToDate = (s) => new Date(s + "T00:00:00");
const dateToISO = (d) => d.toISOString().slice(0, 10);

export default function CustomGantt() {
  const [payload, setPayload] = useState(null);
  const [collapsed, setCollapsed] = useState({});
  const containerRef = useRef(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/tasks");
      const json = await res.json();
      if (json.error) {
        console.error(json);
        return;
      }
      setPayload(json);
    }
    load();
  }, []);

  const tasks = payload?.tasks || [];

  // Build hierarchy and row order
  const { rows, mapById, childrenById } = useMemo(() => {
    const map = {};
    const children = {};

    tasks.forEach((t) => {
      map[t.id] = t;
      if (t.parentId) {
        children[t.parentId] = children[t.parentId] || [];
        children[t.parentId].push(t.id);
      }
    });

    const out = [];
    const pushChildren = (pid) => {
      const childIds = (children[pid] || []).map((id) => map[id]).filter(Boolean);
      for (const c of childIds) {
        out.push(c);
        if ((c.type === "module" || c.type === "screen") && !collapsed[c.id]) {
          pushChildren(c.id);
        }
      }
    };

    tasks.forEach((t) => {
      if (!t.parentId) {
        out.push(t);
        if (!collapsed[t.id]) pushChildren(t.id);
      }
    });

    // Filter out stray header rows if any
    const visible = out.filter((t) => {
      const n = (t.name || "").trim().toLowerCase();
      return !["module", "screen", "features"].includes(n);
    });

    return { rows: visible, mapById: map, childrenById: children };
  }, [tasks, collapsed]);

  // Compute calendar range (min start to max end)
  const headers = useMemo(() => {
    if (!rows.length) return { weeks: [], days: [] };

    let minDate = null;
    let maxDate = null;

    rows.forEach((t) => {
      if (!t.startDate) return;
      const start = isoToDate(t.startDate);
      const dur = t.duration || 1;
      const end = new Date(start);
      end.setDate(end.getDate() + dur - 1);

      if (!minDate || start < minDate) minDate = start;
      if (!maxDate || end > maxDate) maxDate = end;
    });

    if (!minDate || !maxDate) return { weeks: [], days: [] };

    const allDays = [];
    const d = new Date(minDate);
    while (d <= maxDate) {
      allDays.push(dateToISO(d));
      d.setDate(d.getDate() + 1);
    }

    // group by calendar weeks (starting Sunday)
    const weeks = [];
    let current = null;
    allDays.forEach((iso) => {
      const dt = isoToDate(iso);
      if (dt.getDay() === 0 || !current) {
        current = { start: dt, days: [] };
        weeks.push(current);
      }
      current.days.push(iso);
    });

    return { weeks, days: allDays };
  }, [rows]);

  const dayWidth = 32;
  const timelineWidth = headers.days.length * dayWidth;
  const todayIso = dateToISO(new Date());

  const dayIndex = (iso) => headers.days.indexOf(iso);

  // Span for modules/screens (based on all child features)
  const spanByParent = useMemo(() => {
    if (!headers.days.length) return {};
    const span = {};

    const idxOf = (iso) => headers.days.indexOf(iso);

    tasks.forEach((t) => {
      if (t.type !== "feature" || !t.startDate) return;
      const sIdx = idxOf(t.startDate);
      const dur = t.duration || 1;
      const eIdx = sIdx + dur - 1;

      let parentId = t.parentId;
      while (parentId) {
        const cur = span[parentId] || { min: Infinity, max: -Infinity };
        span[parentId] = {
          min: Math.min(cur.min, sIdx),
          max: Math.max(cur.max, eIdx),
        };
        const parent = tasks.find((x) => x.id === parentId);
        parentId = parent?.parentId || null;
      }
    });

    return span;
  }, [tasks, headers.days]);

  // Progress derived from status if not provided
  const progressFor = (t) => {
    if (typeof t.progress === "number") return t.progress;
    const s = (t.status || "").toLowerCase();
    if (s.includes("completed")) return 100;
    if (s.includes("progress")) return 50;
    return 0;
  };

  const formatDateDisplay = (iso) => {
    if (!iso) return "";
    const d = isoToDate(iso);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    }); // 24-Nov-25
  };

  const durationLabel = (t) => {
    const d = t.duration || 1;
    return d === 1 ? "1 day" : `${d} days`;
  };

  const toggle = (id) => {
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));
  };

  const exportPNG = async () => {
    if (!containerRef.current) return;
    const canvas = await html2canvas(containerRef.current, { scale: 2 });
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "project-gantt.png";
    a.click();
    a.remove();
  };

  if (!payload) return <div className="cg-loading">Loading tasks…</div>;

  return (
    <div className="cg-root">
      {/* Simple toolbar with export like the demo has menu bar area */}
      <div className="cg-toolbar-lite">
        <div className="cg-toolbar-title">Project Plan — Mauritius Dine-In</div>
        <button className="cg-toolbar-btn" onClick={exportPNG}>
          Export PNG
        </button>
      </div>

      <div className="cg-body" ref={containerRef}>
        {/* Header row */}
        <div className="cg-header-row">
          <div className="cg-left-header-row">
            <div className="cg-col-id">ID</div>
            <div className="cg-col-task">Task</div>
            <div className="cg-col-start">Start</div>
            <div className="cg-col-duration">Dur.</div>
            <div className="cg-col-progress">Progr.</div>
          </div>

          <div className="cg-right-header" style={{ width: timelineWidth }}>
            <div className="cg-weeks">
              {headers.weeks.map((w, i) => (
                <div
                  key={i}
                  className="cg-week"
                  style={{ width: w.days.length * dayWidth }}
                >
                  {w.start.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              ))}
            </div>
            <div className="cg-days">
              {headers.days.map((d, i) => {
                const dt = isoToDate(d);
                return (
                  <div
                    key={i}
                    className={`cg-day ${d === todayIso ? "today" : ""}`}
                    style={{ width: dayWidth }}
                  >
                    {dt.getDate()}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="cg-rows">
          {rows.map((t, rowIndex) => {
            const isFeature = t.type === "feature";
            const isGroup = t.type === "module" || t.type === "screen";

            const progress = progressFor(t);

            const featureStartIso = t.startDate;
            const featureDuration = t.duration || 1;

            // Bar positioning
            let barLeft = 0;
            let barWidth = 0;
            let barColor = "#4b5563"; // default grey

            if (isFeature && featureStartIso) {
              const idx = dayIndex(featureStartIso);
              if (idx >= 0) {
                barLeft = idx * dayWidth;
                barWidth = featureDuration * dayWidth;
                barColor = "#3b82f6"; // blue for leaf tasks
              }
            } else if (isGroup && spanByParent[t.id]) {
              const { min, max } = spanByParent[t.id];
              if (min !== Infinity && max !== -Infinity) {
                barLeft = min * dayWidth;
                barWidth = (max - min + 1) * dayWidth;
                barColor = "#9ca3af"; // light grey for summary bars
              }
            }

            return (
              <div className="cg-row" key={t.id}>
                {/* LEFT GRID CELLS */}
                <div className="cg-left-row">
                  <div className="cg-col-id">{t.id}</div>

                  <div className="cg-col-task">
                    <div
                      className="cg-task-cell"
                      style={{
                        paddingLeft:
                          t.type === "feature"
                            ? 32
                            : t.type === "screen"
                            ? 20
                            : 8,
                      }}
                    >
                      {isGroup && (
                        <button
                          type="button"
                          className="cg-collapse"
                          onClick={() => toggle(t.id)}
                        >
                          {collapsed[t.id] ? "▸" : "▾"}
                        </button>
                      )}
                      <span
                        className={
                          t.type === "module"
                            ? "cg-text-module"
                            : t.type === "screen"
                            ? "cg-text-screen"
                            : "cg-text-feature"
                        }
                      >
                        {t.name}
                      </span>
                    </div>
                  </div>

                  <div className="cg-col-start">
                    {isFeature && featureStartIso
                      ? formatDateDisplay(featureStartIso)
                      : isGroup && spanByParent[t.id]
                      ? formatDateDisplay(
                          headers.days[spanByParent[t.id].min]
                        )
                      : ""}
                  </div>

                  <div className="cg-col-duration">
                    {isFeature && featureDuration
                      ? durationLabel(t)
                      : isGroup && spanByParent[t.id]
                      ? `${spanByParent[t.id].max -
                          spanByParent[t.id].min +
                          1} days`
                      : ""}
                  </div>

                  <div className="cg-col-progress">
                    {isFeature ? progress : ""}
                  </div>
                </div>

                {/* RIGHT GANTT CELLS */}
                <div
                  className="cg-right-row"
                  style={{ width: timelineWidth }}
                >
                  <div className="cg-grid-cells">
                    {headers.days.map((_, i) => (
                      <div
                        key={i}
                        className="cg-cell"
                        style={{ width: dayWidth }}
                      />
                    ))}
                  </div>

                  {barWidth > 0 && (
                    <div
                      className="cg-bar-wrap"
                      style={{ left: barLeft }}
                    >
                      <div
                        className={`cg-bar ${
                          isFeature ? "cg-bar-feature" : "cg-bar-summary"
                        }`}
                        style={{ width: barWidth, backgroundColor: barColor }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
