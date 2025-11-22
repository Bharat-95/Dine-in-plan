// components/SyncfusionGantt.jsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  GanttComponent,
  Inject,
  ColumnsDirective,
  ColumnDirective,
  Selection,
  DayMarkers,
  Toolbar,
  Edit,
  Sort,
  Filter,
  ColumnMenu,
} from "@syncfusion/ej2-react-gantt";

export default function SyncfusionGantt() {
  const [data, setData] = useState([]);
  const ganttRef = useRef(null);

  // 🔹 Load tasks from /api/tasks (Google Sheets)
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/tasks");
        const json = await res.json();

        if (json.error) {
          console.error("API error", json.error);
          return;
        }

        console.log("Loaded tasks from /api/tasks =>", json.tasks);

        const mapped = json.tasks.map((t) => {
          // Progress from percentDone or status text
          let progress = 0;
          if (typeof t.percentDone === "number") {
            progress = t.percentDone;
          } else if (t.status) {
            const s = String(t.status).toLowerCase();
            if (s.includes("completed")) progress = 100;
            else progress = 0;
          }

          return {
            TaskID: t.id,
            SheetRow: t.sheetRow ?? null,
            ModuleName: t.moduleName || "",
            ScreenName: t.screenName || "",
            TaskName: t.name,
            StartDate: t.startDate ? new Date(t.startDate) : new Date(),
            Duration: t.duration && t.duration > 0 ? t.duration : 1,
            Progress: progress,
            ParentID: t.parentId || null,   // 👈 Summary tasks work here
            Status: t.status || "",
            DeveloperComment: t.developerComment || "",
            ClientComment: t.clientComment || "",
          };
        });

        setData(mapped);
      } catch (err) {
        console.error("Fetch error", err);
      }
    }

    load();
  }, []);

  // 🔹 Toolbar click (PDF export)
  const toolbarClick = (args) => {
    if (args.item.id.includes("PdfExport") && ganttRef.current) {
      ganttRef.current.pdfExport();
    }
  };

  // 🔹 When a cell is edited & saved (Status / comments)
  const onActionComplete = async (args) => {
    if (args.requestType === "cellSave" || args.requestType === "save") {
      const rec = args.data;

      const sheetRow = rec.SheetRow;
      const status = rec.Status || "";
      const lower = status.toLowerCase();

      let newProgress = 0;
      if (lower.includes("completed")) {
        newProgress = 100;
      } else {
        newProgress = 0;
      }

      const devComment = rec.DeveloperComment || "";
      const clientComment = rec.ClientComment || "";

      // Update UI immediately
      setData((prev) =>
        prev.map((row) =>
          row.TaskID === rec.TaskID
            ? {
                ...row,
                Status: status,
                Progress: newProgress,
                DeveloperComment: devComment,
                ClientComment: clientComment,
              }
            : row
        )
      );

      if (!sheetRow) {
        console.warn("⚠️ No SheetRow → skipping backend update");
        return;
      }

      // Backend update
      try {
        const res = await fetch("/api/update-task", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheetRow,
            status,
            developerComment: devComment,
            clientComment: clientComment,
          }),
        });

        if (!res.ok) {
          console.error("Update-task failed", res.status, await res.json());
        }
      } catch (e) {
        console.error("Update API error", e);
      }
    }
  };

  const editSettings = {
    allowEditing: true,
    allowTaskbarEditing: false,
    allowAdding: false,
    allowDeleting: false,
    mode: "Auto",
  };

  return (
    <div style={{ padding: 12 }}>
      <GanttComponent
        id="gantt"
        ref={ganttRef}
        dataSource={data}
        taskFields={{
          id: "TaskID",
          name: "TaskName",
          startDate: "StartDate",
          duration: "Duration",
          progress: "Progress",
          parentID: "ParentID",   // 👈 This alone triggers summary tasks
        }}
        editSettings={editSettings}
        allowSelection={true}
        allowSorting={true}
        allowFiltering={true}
        showColumnMenu={true}
        gridLines="Both"
        rowHeight={48}
        treeColumnIndex={3}
        labelSettings={{ leftLabel: "TaskName" }}
        highlightWeekends={false}
        height="calc(100vh - 40px)"
        timelineSettings={{
          timelineUnitSize: 60,
          topTier: { unit: "Week", format: "MMM dd" },
          bottomTier: { unit: "Day", format: "dd" },
        }}
        toolbar={["Search", "ExpandAll", "CollapseAll", "PdfExport"]}
        toolbarClick={toolbarClick}
        allowPdfExport={true}
        taskbarHeight={20}
        actionComplete={onActionComplete}
        taskbarTemplate={(props) => {
          const status = (props.data?.Status || "").toLowerCase();
          let color = "#2563eb";

          if (status.includes("completed")) {
            color = "#16a34a";
          } else if (status.includes("not started")) {
            color = "#6b7280";
          }

          return (
            <div
              style={{
                width: props.taskbarStyle?.width,
                height: "100%",
                borderRadius: 4,
                backgroundColor: color,
              }}
            />
          );
        }}
      >
        <ColumnsDirective>
          <ColumnDirective
            field="TaskID"
            headerText="ID"
            width="60"
            isPrimaryKey={true}
            allowEditing={false}
          />

          <ColumnDirective
            field="SheetRow"
            headerText="Row"
            visible={false}
            allowEditing={false}
          />

          <ColumnDirective
            field="ModuleName"
            headerText="Module"
            width="180"
            clipMode="EllipsisWithTooltip"
            allowEditing={false}
          />

          <ColumnDirective
            field="ScreenName"
            headerText="Screen"
            width="200"
            clipMode="EllipsisWithTooltip"
            allowEditing={false}
          />

          <ColumnDirective
            field="TaskName"
            headerText="Task / Feature"
            width="400"
            clipMode="EllipsisWithTooltip"
            allowEditing={false}
          />

          <ColumnDirective
            field="StartDate"
            headerText="Start"
            width="140"
            format="dd-MMM-yy"
            allowEditing={false}
          />

          <ColumnDirective
            field="Duration"
            headerText="D."
            width="70"
            allowEditing={false}
          />

          <ColumnDirective
            field="Status"
            headerText="Status"
            width="150"
            allowEditing={true}
            editType="stringedit"
          />

          <ColumnDirective
            field="DeveloperComment"
            headerText="Developer Comment"
            width="260"
            clipMode="EllipsisWithTooltip"
            allowEditing={true}
            editType="stringedit"
          />

          <ColumnDirective
            field="ClientComment"
            headerText="Client Comment"
            width="260"
            clipMode="EllipsisWithTooltip"
            allowEditing={true}
            editType="stringedit"
          />
        </ColumnsDirective>

        <Inject
          services={[
            Selection,
            DayMarkers,
            Toolbar,
            Edit,
            Sort,
            Filter,
            ColumnMenu,
          ]}
        />
      </GanttComponent>
    </div>
  );
}
